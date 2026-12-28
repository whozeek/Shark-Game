// Photographed HDR skies. Three real rain-cloud skies (day, dusk, overcast night; CC0, from Poly Haven)
// are blended for the current hour into one panorama. The sky dome, windows, cars and puddles read it
// directly, and a prefiltered copy of the finished sky lights every material by its roughness.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import { U } from './shared.js';
import dayUrl from '../assets/sky-day.webp?no-inline';
import duskUrl from '../assets/sky-dusk.webp?no-inline';
import nightUrl from '../assets/sky-night.webp?no-inline';

const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export class SkyPano {
  constructor(renderer, sky, width = 2048) {
    this.renderer = renderer; this.sky = sky;
    this.ready = false; this.amount = 1; this.last = null; this.baked = ''; this.timer = 0;
    this.rt = new THREE.WebGLRenderTarget(width, width / 4, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, depthBuffer: false });
    this.mat = new THREE.ShaderMaterial({
      uniforms: { t0: { value: null }, t1: { value: null }, t2: { value: null }, uW: { value: new THREE.Vector3(0, 0, 1) } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: /* glsl */`
        uniform sampler2D t0, t1, t2; uniform vec3 uW; varying vec2 vUv;
        vec3 dec(sampler2D t){ return (exp2(texture2D(t, vUv).rgb * 8.3264) - 1.0) / 8.0; } // log-packed HDR
        void main(){ gl_FragColor = vec4(min(dec(t0) * uW.x + dec(t1) * uW.y + dec(t2) * uW.z, vec3(24.0)), 1.0); }`,
      depthTest: false, depthWrite: false,
    });
    this.quad = new FullScreenQuad(this.mat);
    this.pmrem = null; this.envRT = null;
    this.envScene = new THREE.Scene();
    this.envScene.add(new THREE.Mesh(sky.mesh.geometry, sky.mesh.material));
    this.envScene.children[0].frustumCulled = false;
    const L = new THREE.TextureLoader();
    this.loading = Promise.all([dayUrl, duskUrl, nightUrl].map((u) => L.loadAsync(u))).then((ts) => {
      ts.forEach((t, i) => { t.wrapS = THREE.RepeatWrapping; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; this.mat.uniforms['t' + i].value = t; });
      this.ready = true;
    }).catch(() => { /* the simulated clouds carry on alone */ });
  }
  /** Blend for the hour; `night` is the atmosphere's 0..1 night factor. */
  update(dt, night, windTurn) {
    U.uSkyRot.value = (U.uSkyRot.value + dt * windTurn) % 1;
    if (!this.ready) return;
    U.uSkyHdr.value = this.amount;
    const day = 1 - ss(0.08, 0.42, night), nt = ss(0.55, 0.92, night), dusk = Math.max(0, 1 - day - nt), k = 1 / (day + nt + dusk);
    const w = [day * k, dusk * k, nt * k];
    if (this.last && Math.abs(w[0] - this.last[0]) + Math.abs(w[2] - this.last[2]) < 0.03) return;
    this.last = w; this.mat.uniforms.uW.value.set(...w);
    const r = this.renderer, prev = r.getRenderTarget();
    r.setRenderTarget(this.rt); this.quad.render(r); r.setRenderTarget(prev);
    U.uSkyTex.value = this.rt.texture;
  }
  /** Re-light the scene from the sky, only when the sky has visibly changed. */
  bakeEnv(scene, dt, on, warmup = false) {
    if (!on) { if (scene.environment) { scene.environment = null; this.envRT?.dispose(); this.envRT = null; this.baked = ''; } return; }
    this.timer -= dt;
    if (this.timer > 0 && this.envRT) return;
    const u = this.sky.uniforms, q = (v) => Math.round(v * 24);
    const key = [u.uTop.value, u.uHor.value, u.uGlowCol.value].map((c) => [q(c.r), q(c.g), q(c.b)].join()).join('|') + q(u.uCover.value / 3) + q(U.uSkyHdr.value / 3) + (this.last || []).map((v) => Math.round(v * 8)).join();
    if (key === this.baked) return;
    this.baked = key; this.timer = warmup ? 0 : 2.5; // the warm-up bake only gets shaders ready; the first frame re-lights for real
    this.pmrem ||= new THREE.PMREMGenerator(this.renderer);
    const flash = U.uFlash.value; U.uFlash.value = 0; u.uEnv.value = 1;
    const next = this.pmrem.fromScene(this.envScene, 0, 0.1, 3000, { size: 128 });
    U.uFlash.value = flash; u.uEnv.value = 0;
    scene.environment = next.texture;
    this.envRT?.dispose(); this.envRT = next;
  }
}
