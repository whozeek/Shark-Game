// Draws the scene once, then uses its depth for three effects in one go:
//  - ambient occlusion: soft contact shade where surfaces meet
//  - volumetric light: exact glow of lamps, signs and headlights in the wet air, plus shafts broken by real shadows
//  - motion blur: a camera shutter for your own turning and walking, and for passing cars
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';

export const VOL_LIGHTS = 14, MOVERS = 6;
const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const DEPTH = /* glsl */`
uniform sampler2D tDepth; uniform vec2 uNF; uniform vec2 uTan; varying vec2 vUv;
float raZ(vec2 uv){ float d = textureLod(tDepth, uv, 0.0).r; return uNF.x * uNF.y / (uNF.y - d * (uNF.y - uNF.x)); }
vec3 raView(vec2 uv, float z){ return vec3((uv * 2.0 - 1.0) * uTan * z, -z); }
float raIgn(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
`;

export class ScenePass extends Pass {
  constructor(scene, camera, q) {
    super();
    this.scene = scene; this.camera = camera; this.q = q;
    this.fx = q.fx;
    this.needsSwap = this.fx;
    this.size = new THREE.Vector2(1, 1);
    this.prevVP = new THREE.Matrix4(); this.vp = new THREE.Matrix4(); this.prevPos = new THREE.Vector3(1e9, 0, 0);
    this.ao = 0.7; this.shafts = 0.6; this.blur = 0; this.dt = 1 / 60;
    if (!this.fx) return;
    const depth = new THREE.DepthTexture(1, 1, THREE.UnsignedIntType);
    this.rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: q.msaa || 0, depthTexture: depth });
    const half = () => new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false });
    this.a = half(); this.b = half();
    const common = { tDepth: { value: depth }, uNF: { value: new THREE.Vector2() }, uTan: { value: new THREE.Vector2() } };
    this.common = common;
    const lamps = q.lampShadows || 0;
    this.fxMat = new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false,
      defines: { AO_N: q.aoTaps, STEPS: q.volSteps, LIGHTS: VOL_LIGHTS, LAMPS: lamps },
      uniforms: {
        ...common, uCam: { value: new THREE.Matrix4() }, uPx: { value: 1 }, uAoOn: { value: 1 }, uVolK: { value: 0 }, uFrame: { value: 0 },
        uVL: { value: Array.from({ length: VOL_LIGHTS }, () => new THREE.Vector4()) }, uVC: { value: Array.from({ length: VOL_LIGHTS }, () => new THREE.Vector4()) },
        uLP: { value: [new THREE.Vector4(), new THREE.Vector4()] }, uLC: { value: [new THREE.Vector3(), new THREE.Vector3()] },
        uLM: { value: [new THREE.Matrix4(), new THREE.Matrix4()] }, tL0: { value: null }, tL1: { value: null },
        uSunC: { value: new THREE.Vector3() }, uSunM: { value: new THREE.Matrix4() }, tSun: { value: null }, uSunD: { value: new THREE.Vector3() },
      },
      vertexShader: VERT,
      fragmentShader: /* glsl */`
        ${DEPTH}
        uniform mat4 uCam; uniform float uPx, uAoOn, uVolK, uFrame; uniform vec4 uVL[LIGHTS], uVC[LIGHTS];
        #if LAMPS > 0
        uniform vec4 uLP[2]; uniform vec3 uLC[2]; uniform mat4 uLM[2]; uniform sampler2DShadow tL0, tL1;
        uniform vec3 uSunC, uSunD; uniform mat4 uSunM; uniform sampler2DShadow tSun;
        float lit(sampler2DShadow t, mat4 m, vec3 p){ vec4 c = m * vec4(p, 1.0); if (c.w <= 0.0) return 0.0; c.xyz /= c.w;
          if (c.x < 0.0 || c.x > 1.0 || c.y < 0.0 || c.y > 1.0 || c.z > 1.0) return 0.0; return texture(t, vec3(c.xy, c.z - 0.001)); }
        vec3 shaft(int i, vec3 ro, vec3 rd, float D, float j){
          vec4 L = i == 0 ? uLP[0] : uLP[1]; if (L.w <= 0.0) return vec3(0.0);
          vec3 q = ro - L.xyz; float R = 11.0, b = dot(rd, q), h = b * b - dot(q, q) + R * R; if (h <= 0.0) return vec3(0.0);
          h = sqrt(h); float t0 = max(-b - h, 0.0), t1 = min(-b + h, D); if (t1 <= t0) return vec3(0.0);
          float dt = (t1 - t0) / float(STEPS), s = 0.0;
          for (int k = 0; k < STEPS; k++) {
            vec3 p = ro + rd * (t0 + (float(k) + j) * dt); vec3 v = p - L.xyz; float d2 = dot(v, v);
            float cone = smoothstep(0.32, 0.75, -v.y / sqrt(d2 + 1e-4));
            if (cone > 0.0) s += cone * (i == 0 ? lit(tL0, uLM[0], p) : lit(tL1, uLM[1], p)) / (d2 + 1.2);
          }
          return (i == 0 ? uLC[0] : uLC[1]) * s * dt * L.w;
        }
        #endif
        void main(){
          float z = raZ(vUv); vec3 P = raView(vUv, z); float j = raIgn(gl_FragCoord.xy);
          float ao = 1.0;
          if (uAoOn > 0.0 && z > 1.3 && z < 60.0) {
            // normal from the closer neighbour on each axis, so edges stay crisp
            vec2 px = vec2(dFdx(vUv.x), dFdy(vUv.y));
            float zl = raZ(vUv - vec2(px.x, 0.0)), zr = raZ(vUv + vec2(px.x, 0.0)), zd = raZ(vUv - vec2(0.0, px.y)), zu = raZ(vUv + vec2(0.0, px.y));
            vec3 dx = abs(zl - z) < abs(zr - z) ? P - raView(vUv - vec2(px.x, 0.0), zl) : raView(vUv + vec2(px.x, 0.0), zr) - P;
            vec3 dy = abs(zd - z) < abs(zu - z) ? P - raView(vUv - vec2(0.0, px.y), zd) : raView(vUv + vec2(0.0, px.y), zu) - P;
            vec3 N = normalize(cross(dx, dy));
            float R = 0.85, occ = 0.0; vec2 rad = min(R / z * 0.5 / uTan, vec2(0.16)); float ph = j * 6.2831;
            for (int i = 0; i < AO_N; i++) {
              float a = float(i) * 2.39996 + ph, r = sqrt((float(i) + 0.5) / float(AO_N));
              vec2 uv = vUv + vec2(cos(a), sin(a)) * r * rad;
              vec3 v = raView(uv, raZ(uv)) - P; float d = length(v) + 1e-4;
              occ += max(dot(N, v) / d - 0.12 - 0.0015 * z / d, 0.0) * smoothstep(R * 1.6, R * 0.3, d);
            }
            ao = clamp(1.0 - occ / float(AO_N) * 2.3, 0.0, 1.0);
            ao = mix(ao, 1.0, smoothstep(26.0, 58.0, z));
          }
          vec3 vol = vec3(0.0);
          if (uVolK > 0.0) {
            vec3 ro = uCam[3].xyz, rd = mat3(uCam) * raView(vUv, 1.0); float len = length(rd); rd /= len; float D = min(z * len, 70.0);
            if (z < 1.2) D = 70.0; // the umbrella canopy is lit by the same air
            for (int i = 0; i < LIGHTS; i++) {
              if (uVL[i].w <= 0.0) continue;
              vec3 q = ro - uVL[i].xyz; float b = dot(rd, q), h = sqrt(max(dot(q, q) - b * b, 0.0) + 0.14);
              float s = (atan((D + b) / h) - atan(b / h)) / h; // exact single scattering of a point light along the view ray
              vec3 c = ro + rd * clamp(-b, 0.0, D) - uVL[i].xyz;
              s *= mix(1.0, smoothstep(-0.25, 0.6, -c.y / (length(c) + 0.1)) * 0.85 + 0.15, uVC[i].w);
              vol += uVC[i].rgb * s * uVL[i].w;
            }
            #if LAMPS > 0
            vol += shaft(0, ro, rd, D, j);
            #if LAMPS > 1
            vol += shaft(1, ro, rd, D, j);
            #endif
            if (uSunC.r > 0.0) {
              float e = min(D, 42.0), dt = e / float(STEPS), s = 0.0;
              for (int k = 0; k < STEPS; k++) s += lit(tSun, uSunM, ro + rd * (float(k) + j) * dt);
              vol += uSunC * s * dt * (0.25 + 1.6 * pow(max(dot(rd, uSunD), 0.0), 6.0));
            }
            #endif
            vol *= uVolK; vol /= 1.0 + 0.55 * max(vol.r, max(vol.g, vol.b));
          }
          if (!(dot(vol, vol) < 1e6)) vol = vec3(0.0); if (!(ao >= 0.0)) ao = 1.0;
          gl_FragColor = vec4(vol, ao);
        }`,
    });
    this.blurMat = new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false, uniforms: { ...common, tFx: { value: null }, uPix: { value: new THREE.Vector2() } }, vertexShader: VERT,
      fragmentShader: /* glsl */`${DEPTH}
        uniform sampler2D tFx; uniform vec2 uPix;
        void main(){
          float z = raZ(vUv); vec4 s = texture2D(tFx, vUv); float w = 1.0;
          for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { if (x == 0 && y == 0) continue;
            vec2 o = vUv + vec2(float(x), float(y)) * uPix * 1.5; float k = exp(-abs(raZ(o) - z) / (0.05 * z + 0.02) * 2.0);
            s += texture2D(tFx, o) * k; w += k; }
          gl_FragColor = s / w;
        }`,
    });
    this.outMat = new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false, defines: { MB: q.blurTaps, MOVERS },
      uniforms: {
        ...common, tScene: { value: this.rt.texture }, tFx: { value: null }, uFxPix: { value: new THREE.Vector2() }, uAo: { value: 0.7 }, uShut: { value: 0 },
        uCam: { value: new THREE.Matrix4() }, uPrev: { value: new THREE.Matrix4() }, uNow: { value: new THREE.Matrix4() },
        uMvP: { value: Array.from({ length: MOVERS }, () => new THREE.Vector4()) }, uMvV: { value: Array.from({ length: MOVERS }, () => new THREE.Vector4()) },
      },
      vertexShader: VERT,
      fragmentShader: /* glsl */`${DEPTH}
        uniform sampler2D tScene, tFx; uniform vec2 uFxPix; uniform float uAo, uShut; uniform mat4 uCam, uPrev, uNow; uniform vec4 uMvP[MOVERS], uMvV[MOVERS];
        void main(){
          float z = raZ(vUv); vec4 fx = vec4(0.0); float w = 0.0;
          for (int i = 0; i < 4; i++) { // depth-aware upsample keeps silhouettes clean
            vec2 o = vUv + (vec2(float(i & 1), float(i >> 1)) - 0.5) * uFxPix; float k = 1e-3 + exp(-abs(raZ(o) - z) / (0.04 * z + 0.02));
            fx += texture2D(tFx, o) * k; w += k; }
          fx /= w;
          vec3 c = textureLod(tScene, vUv, 0.0).rgb;
          if (uShut > 0.0 && z > 1.3) {
            vec3 wp = (uCam * vec4(raView(vUv, min(z, 900.0)), 1.0)).xyz, old = wp;
            for (int i = 0; i < MOVERS; i++) { // cars: rewind the ones this pixel belongs to
              if (uMvV[i].w <= 0.0) continue;
              vec2 r = wp.xz - uMvP[i].xy, f = uMvV[i].xy; float al = abs(dot(r, f)), ac = abs(dot(r, vec2(-f.y, f.x)));
              if (al < uMvP[i].z && ac < uMvP[i].w && wp.y > 0.12 && wp.y < 4.6) old.xz -= f * uMvV[i].z;
            }
            vec4 a = uNow * vec4(wp, 1.0), b = uPrev * vec4(old, 1.0);
            vec2 v = (a.xy / a.w - b.xy / b.w) * 0.5 * uShut; float l = length(v); v *= min(1.0, 0.035 / max(l, 1e-5));
            if (l > 0.0012) {
              float j = raIgn(gl_FragCoord.xy), n = 1.0;
              for (int i = 0; i < MB; i++) { vec2 o = vUv + v * ((float(i) + j) / float(MB) - 0.5); if (o.x < 0.0 || o.x > 1.0 || o.y < 0.0 || o.y > 1.0) continue;
                float k = step(1.3, raZ(o)); c += min(textureLod(tScene, o, 0.0).rgb, vec3(12.0)) * k; n += k; }
              c /= n;
            }
          }
          float l = max(c.r, max(c.g, c.b));
          if (!(l < 1e4)) { c = vec3(0.0); l = 0.0; } // one bad pixel must never spread through the glow
          c *= mix(1.0, fx.a, uAo * (1.0 - smoothstep(0.7, 2.2, l))); // glowing things don't get shaded
          gl_FragColor = vec4(c + fx.rgb, 1.0);
        }`,
    });
    this.quad = new FullScreenQuad(this.fxMat);
  }
  setSize(w, h) {
    this.size.set(w, h); if (!this.fx) return;
    const k = this.q.fxRes ?? 0.5, hw = Math.max(1, Math.floor(w * k)), hh = Math.max(1, Math.floor(h * k));
    this.rt.setSize(w, h); this.a.setSize(hw, hh); this.b.setSize(hw, hh);
    this.blurMat.uniforms.uPix.value.set(1 / hw, 1 / hh); this.outMat.uniforms.uFxPix.value.set(1 / hw, 1 / hh);
  }
  /** Feed this frame's lamps, headlights, shadow maps and moving cars. */
  setLights(rig, haze, movers) {
    if (!this.fx) return;
    const u = this.fxMat.uniforms;
    u.uVolK.value = this.shafts * (0.12 + haze) * 0.0042;
    rig.writeVolumes(u);
    const P = this.outMat.uniforms.uMvP.value, V = this.outMat.uniforms.uMvV.value;
    for (let i = 0; i < MOVERS; i++) {
      const m = movers[i]; if (!m) { V[i].w = 0; continue; }
      P[i].set(m.x, m.z, m.len / 2 + 0.15, m.width / 2 + 0.15); V[i].set(m.fx, m.fz, m.speed * this.dt, 1);
    }
  }
  render(renderer, writeBuffer, readBuffer) {
    if (!this.fx) { renderer.setRenderTarget(readBuffer); renderer.clear(); renderer.render(this.scene, this.camera); return; }
    const cam = this.camera, c = this.common;
    renderer.setRenderTarget(this.rt); renderer.clear(); renderer.render(this.scene, cam);
    c.uNF.value.set(cam.near, cam.far); const pi = cam.projectionMatrixInverse.elements; c.uTan.value.set(pi[0], pi[5]);
    const f = this.fxMat.uniforms; f.uCam.value.copy(cam.matrixWorld); f.uAoOn.value = this.ao;
    const pass = (mat, to) => { this.quad.material = mat; renderer.setRenderTarget(to); this.quad.render(renderer); };
    pass(this.fxMat, this.a);
    this.blurMat.uniforms.tFx.value = this.a.texture; pass(this.blurMat, this.b);
    this.vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    const o = this.outMat.uniforms, pos = new THREE.Vector3().setFromMatrixPosition(cam.matrixWorld);
    const jump = pos.distanceTo(this.prevPos) > 2.5; // a cut, not a movement
    o.tFx.value = this.b.texture; o.uAo.value = this.ao; o.uCam.value.copy(cam.matrixWorld); o.uNow.value.copy(this.vp); o.uPrev.value.copy(jump ? this.vp : this.prevVP);
    // a fixed shutter time, so the blur looks the same at any frame rate
    o.uShut.value = this.blur * Math.min(2, (1 / 45) / Math.max(this.dt, 1 / 240));
    pass(this.outMat, this.renderToScreen ? null : writeBuffer);
    this.prevVP.copy(this.vp); this.prevPos.copy(pos);
  }
  dispose() {
    if (!this.fx) return;
    this.rt.depthTexture.dispose(); this.rt.dispose(); this.a.dispose(); this.b.dispose(); this.fxMat.dispose(); this.blurMat.dispose(); this.outMat.dispose(); this.quad.dispose();
  }
}
