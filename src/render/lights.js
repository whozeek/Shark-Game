// Lighting rig: sky/ground ambient, sun or moon, a small pool of real point lights that follow the
// viewer to the nearest lamps and shopfronts, analytic light pools on wet ground, and soft
// volumetric cones beneath streetlights.
import * as THREE from 'three';
import { U, POOL_COUNT } from './shared.js';
import { isOpen } from '../world/kit.js';
import { LAYER_NO_REFLECT } from '../world/cityBase.js';
import { VOL_LIGHTS } from './scenePass.js';

export class LightRig {
  constructor(scene) {
    this.scene = scene;
    this.hemi = new THREE.HemisphereLight(0x8090b0, 0x302820, 0.5);
    this.dir = new THREE.DirectionalLight(0xaabbdd, 0.3);
    this.dir.position.set(-60, 120, -40);
    scene.add(this.hemi, this.dir, this.dir.target);
    this.points = [];
    this.city = null;
    this.timer = 0;
    this.scales = { street: 1, shop: 1, neon: 1, porch: 1, shelter: 1, headlight: 1 };
    this.night = 1;
    this.streetOn = 1;
    this.cones = null;
    this.spots = []; // lamps nearby that cast real soft shadows
    this.vol = Array.from({ length: VOL_LIGHTS }, () => ({ src: null, f: 0 }));
    this.shadowAmt = 1; this.volume = 0; this.heads = [];
    this.sunDir = new THREE.Vector3(0, 1, 0); this.tick = 0; this.sunAt = new THREE.Vector3(1e9, 0, 0); this.leafy = true;
  }
  /** Shadow-casting lamps and sun, sized by quality (none on battery saver). */
  setShadows(q) {
    for (const s of this.spots) { this.scene.remove(s.light, s.light.target); s.light.shadow.dispose(); s.light.dispose(); }
    this.spots = [];
    for (let i = 0; i < (q.lampShadows || 0); i++) {
      const l = new THREE.SpotLight(0xffffff, 0, 20, 1.13, 0.55, 2);
      l.castShadow = true; l.shadow.mapSize.set(q.shadowRes / 2, q.shadowRes / 2); l.shadow.camera.near = 0.35; l.shadow.bias = -0.0012; l.shadow.normalBias = 0.03; l.shadow.radius = 3.2;
      l.shadow.autoUpdate = false; l.position.set(0, -100, 0);
      this.scene.add(l, l.target); this.spots.push({ light: l, src: null, f: 0 });
    }
    const d = this.dir, on = !!q.lampShadows;
    if (d.shadow.map && d.shadow.mapSize.x !== q.shadowRes) { d.shadow.map.dispose(); d.shadow.map = null; }
    d.castShadow = on; d.shadow.mapSize.set(q.shadowRes || 512, q.shadowRes || 512); d.shadow.autoUpdate = false; d.shadow.needsUpdate = on;
    const c = d.shadow.camera; c.left = c.bottom = -48; c.right = c.top = 48; c.near = 1; c.far = 330; c.updateProjectionMatrix();
    d.shadow.bias = -0.0006; d.shadow.normalBias = 0.08; d.shadow.radius = 2.6;
    this.shadowEvery = q.shadowEvery || 1; this.sunAt.set(1e9, 0, 0);
  }
  updateShadows(dt, cam) {
    if (!this.spots.length) { U.uShIdx.value.set(-1, -1); return; }
    this.tick++;
    // sun or moon: the shadow box follows the walker in steps, so edges stay steady
    this.sunDir.copy(this.dir.position).normalize();
    const g = 4, ax = Math.round(cam.x / g) * g, az = Math.round(cam.z / g) * g, moved = ax !== this.sunAt.x || az !== this.sunAt.z;
    const strong = this.dir.intensity > 0.14;
    const due = strong ? this.tick % (this.shadowEvery + 1) === 0 : this.tick % 90 === 0;
    if (moved || due) { this.sunAt.set(ax, 0, az); this.dir.shadow.needsUpdate = true; }
    this.dir.target.position.copy(this.sunAt); this.dir.position.copy(this.sunAt).addScaledVector(this.sunDir, 170);
    this.dir.shadow.intensity = this.shadowAmt;
    // the nearest lamps overhead
    const cand = [];
    for (const L of this.city.lights) {
      if (L.y < 1.7 || !['street', 'porch', 'shelter'].includes(L.kind)) continue;
      const d = Math.hypot(L.x - cam.x, L.z - cam.z); if (d > 26) continue;
      const w = this.scaleOf(L) * L.intensity; if (w < 1) continue;
      cand.push([d - (this.spots.some((s) => s.src === L) ? 2.5 : 0) + (L.intensity < 10 ? 3 : 0), L]);
    }
    cand.sort((a, b) => a[0] - b[0]);
    const want = cand.slice(0, this.spots.length).map((c) => c[1]);
    this.spots.forEach((s, i) => {
      const keep = s.src && want.includes(s.src);
      s.f = Math.max(0, Math.min(1, s.f + (keep ? dt * 1.6 : -dt * 2.4)));
      if (!keep && s.f <= 0) { s.src = want.find((L) => !this.spots.some((o) => o.src === L)) || null;
        if (s.src) { const L = s.src; s.light.position.set(L.x, L.y, L.z); s.light.target.position.set(L.x, 0, L.z); s.light.color.copy(L.color); s.light.distance = L.distance; s.light.shadow.needsUpdate = true; } }
      s.light.shadow.intensity = s.f * this.shadowAmt;
      s.light.intensity = s.src ? s.src.intensity * this.scaleOf(s.src) * s.f * 0.8 : 0;
      if (s.src && this.shadowAmt > 0 && (this.tick + i) % this.shadowEvery === 0) s.light.shadow.needsUpdate = true;
    });
  }
  /** Hand lamps, signs, headlights and shadow maps to the light-shaft pass. */
  writeVolumes(u) {
    const V = u.uVL.value, C = u.uVC.value; let i = 0;
    for (const h of this.heads) { if (i >= 5) break; V[i].set(h.x, h.y, h.z, h.w); C[i].set(1, 0.9, 0.75, 0); i++; }
    for (const s of this.vol) {
      if (i >= VOL_LIGHTS) break;
      if (!s.src || s.f <= 0) continue;
      const L = s.src, sp = this.spots.find((o) => o.src === L), down = L.kind === 'street' && L.y > 3 ? 1 : 0;
      const k = L.intensity * this.scaleOf(L) * s.f * (isOpen(L.hours, this.hour ?? 20) ? 1 : 0.04) * (1 - (sp ? sp.f * 0.8 : 0)) * (L.kind === 'street' ? 1 : 0.55);
      V[i].set(L.x, L.y, L.z, k); C[i].set(L.color.r, L.color.g, L.color.b, down); i++;
    }
    for (; i < VOL_LIGHTS; i++) V[i].w = 0;
    this.spots.forEach((s, k) => {
      u.uLP.value[k].set(s.light.position.x, s.light.position.y, s.light.position.z, s.light.shadow.map ? s.light.intensity * 2.1 : 0);
      u.uLC.value[k].set(s.light.color.r, s.light.color.g, s.light.color.b);
      u.uLM.value[k].copy(s.light.shadow.matrix); u['tL' + k].value = s.light.shadow.map?.depthTexture || null;
    });
    const sun = this.spots.length && this.dir.shadow.map && this.dir.intensity > 0.2 ? this.dir.intensity * 1.6 : 0;
    u.uSunC.value.set(this.dir.color.r, this.dir.color.g, this.dir.color.b).multiplyScalar(sun);
    u.uSunD.value.copy(this.sunDir); u.uSunM.value.copy(this.dir.shadow.matrix); u.tSun.value = this.dir.shadow.map?.depthTexture || null;
  }
  setPointCount(n) {
    for (const p of this.points) this.scene.remove(p.light);
    this.points = [];
    for (let i = 0; i < n; i++) {
      const l = new THREE.PointLight(0xffffff, 0, 18, 2);
      l.position.set(0, -100, 0);
      this.scene.add(l);
      this.points.push({ light: l, src: null, f: 0 });
    }
  }
  setCity(cb) {
    this.city = cb;
    for (const p of this.points) { p.src = null; p.f = 0; p.light.intensity = 0; }
    for (const s of this.spots) { s.src = null; s.f = 0; s.light.intensity = 0; }
    for (const v of this.vol) { v.src = null; v.f = 0; }
    this.sunAt.set(1e9, 0, 0); this.timer = 0;
    if (this.cones) { this.scene.remove(this.cones); this.cones.geometry.dispose(); this.cones = null; }
    if (cb.cones.length) this.cones = buildCones(cb.cones);
    if (this.cones) { this.cones.layers.set(LAYER_NO_REFLECT); this.scene.add(this.cones); }
  }
  /** Per-source scale: street lamps each switch on at their own moment as dusk deepens. */
  scaleOf(L) {
    if (L.kind === 'street' || L.kind === 'porch') {
      if (L.th === undefined) { const h = Math.sin(L.x * 12.9898 + L.z * 78.233) * 43758.5453; L.th = 0.26 + (h - Math.floor(h)) * 0.32; }
      const k = Math.max(0, Math.min(1, (this.night - L.th) / 0.04));
      const sc = L.kind === 'street' ? this.scales.street : this.scales.street * 0.8;
      return sc * (0.12 + 0.88 * k);
    }
    return this.kindScale(L.kind);
  }
  kindScale(kind) {
    const s = this.scales;
    if (kind === 'street') return s.street * this.streetOn;
    if (kind === 'shop') return s.shop * (0.35 + 0.65 * this.night);
    if (kind === 'neon') return s.neon * (0.3 + 0.7 * this.night);
    if (kind === 'porch') return s.street * this.streetOn * 0.8;
    if (kind === 'shelter') return s.shop * (0.4 + 0.6 * this.night);
    return 1;
  }
  update(dt, camPos, dynamicPools = []) {
    const cb = this.city; if (!cb) return;
    this.updateShadows(dt, camPos);
    this.timer -= dt;
    if (this.timer <= 0) {
      this.timer = 0.3;
      // choose nearest light sources for real point lights (weighted by intensity)
      const want = this.points.length;
      if (want) {
        const scored = [];
        for (const L of cb.lights) {
          const d2 = (L.x - camPos.x) ** 2 + (L.z - camPos.z) ** 2;
          if (d2 > 70 * 70) continue;
          const w = this.scaleOf(L) * L.intensity * (isOpen(L.hours, this.hour ?? 20) ? 1 : 0.04);
          if (w < 0.05) continue;
          scored.push([d2 / (0.5 + Math.min(w, 30) / 30), L]);
        }
        scored.sort((a, b) => a[0] - b[0]);
        this.wanted = new Set(scored.slice(0, want).map((s) => s[1]));
        // free slots whose source isn't wanted
        const assigned = new Set(this.points.map((p) => p.src).filter(Boolean));
        for (const L of this.wanted) {
          if (assigned.has(L)) continue;
          const slot = this.points.find((p) => !p.src || (!this.wanted.has(p.src) && p.f <= 0.01));
          if (slot) { slot.src = L; slot.f = 0; assigned.add(L); slot.light.position.set(L.x, L.y, L.z); slot.light.color.copy(L.color); slot.light.distance = L.distance; }
        }
      }
      // lamps and signs that light the air
      if (this.volume > 0) {
        const near = [];
        for (const L of cb.lights) {
          const d = Math.hypot(L.x - camPos.x, L.z - camPos.z); if (d > 48) continue;
          const w = this.scaleOf(L) * L.intensity * (isOpen(L.hours, this.hour ?? 20) ? 1 : 0.04); if (w < 0.6) continue;
          near.push([d - Math.min(w, 26) * 0.35, L]);
        }
        near.sort((a, b) => a[0] - b[0]);
        const w = this.volWant = new Set(near.slice(0, VOL_LIGHTS).map((n) => n[1]));
        const has = new Set(this.vol.map((v) => v.src));
        for (const L of w) { if (has.has(L)) continue; const s = this.vol.find((v) => !v.src); if (!s) break; s.src = L; s.f = 0; }
      }
      // ground light pools: nearest analytic pools
      const pools = [];
      for (const P of cb.pools) {
        const d2 = (P.x - camPos.x) ** 2 + (P.z - camPos.z) ** 2;
        if (d2 > 110 * 110) continue;
        const s = this.scaleOf(P) * P.strength * (isOpen(P.hours, this.hour ?? 20) ? 1 : 0.05);
        if (s < 0.02) continue;
        pools.push([d2, P, s]);
      }
      pools.sort((a, b) => a[0] - b[0]);
      this.poolList = pools;
    }
    for (const v of this.vol) { if (!v.src) continue; v.f = Math.max(0, Math.min(1, v.f + (this.volWant?.has(v.src) ? dt : -dt) * 1.4)); if (v.f === 0 && !this.volWant?.has(v.src)) v.src = null; }
    // apply point light fades
    for (const p of this.points) {
      const want = p.src && this.wanted?.has(p.src);
      p.f = Math.max(0, Math.min(1, p.f + (want ? dt * 2.5 : -dt * 2.5)));
      if (!want && p.f === 0) p.src = null;
      p.light.intensity = p.src ? p.src.intensity * this.scaleOf(p.src) * p.f * (isOpen(p.src.hours, this.hour ?? 20) ? 1 : 0.04) : 0;
      const sp = p.src && this.spots.find((s) => s.src === p.src); if (sp) p.light.intensity *= 1 - 0.75 * sp.f; // the shadow lamp takes over most of it
    }
    // write pool uniforms: dynamic first (headlights), then static
    const A = U.uPoolA.value, C = U.uPoolC.value;
    let i = 0;
    for (const d of dynamicPools) { if (i >= 10) break; A[i].set(d.x, d.z, d.r, d.s * this.scales.headlight); C[i].set(d.color.r, d.color.g, d.color.b); i++; }
    const list = this.poolList || [], ids = [-1, -1];
    for (let k = 0; k < list.length && i < POOL_COUNT; k++, i++) {
      const [, P, s] = list[k];
      this.spots.forEach((sp, n) => { if (sp.src && Math.abs(sp.src.x - P.x) < 0.05 && Math.abs(sp.src.z - P.z) < 0.05 && ids[n] < 0) ids[n] = i; });
      A[i].set(P.x, P.z, P.r, s); C[i].set(P.color.r, P.color.g, P.color.b);
    }
    U.uShIdx.value.set(ids[0], ids[1]);
    for (; i < POOL_COUNT; i++) A[i].w = 0;
    if (this.cones) {
      const m = this.cones.material.uniforms;
      m.uStrength.value = this.scales.street * this.streetOn * (this.volume > 0 ? 0.4 : 1);
      m.uCam.value.copy(camPos);
    }
  }
  dispose() { this.setPointCount(0); if (this.cones) { this.scene.remove(this.cones); this.cones.geometry.dispose(); } }
}

export const ConeU = { uHaze: { value: 0.5 } };

function buildCones(cones) {
  const geos = [];
  for (const c of cones) {
    const g = new THREE.CylinderGeometry(0.15, c.r, c.h, 20, 1, true);
    g.translate(c.x, c.y - c.h / 2, c.z);
    const n = g.attributes.position.count;
    const col = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) { col[i * 4] = c.color.r; col[i * 4 + 1] = c.color.g; col[i * 4 + 2] = c.color.b; col[i * 4 + 3] = c.y; }
    g.setAttribute('cdata', new THREE.BufferAttribute(col, 4));
    geos.push(g.toNonIndexed());
  }
  let total = 0; for (const g of geos) total += g.attributes.position.count;
  const pos = new Float32Array(total * 3), cd = new Float32Array(total * 4), nrm = new Float32Array(total * 3);
  let o = 0;
  for (const g of geos) {
    pos.set(g.attributes.position.array, o * 3); cd.set(g.attributes.cdata.array, o * 4); nrm.set(g.attributes.normal.array, o * 3);
    o += g.attributes.position.count; g.dispose();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  geo.setAttribute('cdata', new THREE.BufferAttribute(cd, 4));
  geo.computeBoundingSphere();
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...U, ...ConeU, uStrength: { value: 1 }, uCam: { value: new THREE.Vector3() } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: /* glsl */`
      attribute vec4 cdata; varying vec3 vCol; varying float vT; varying vec3 vW; varying vec3 vN;
      void main(){ vCol = cdata.rgb; vT = clamp((cdata.a - position.y) / max(cdata.a, 0.1), 0.0, 1.0); vW = position; vN = normal;
        gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`
      uniform float uStrength, uHaze, uTime; uniform vec3 uCam;
      varying vec3 vCol; varying float vT; varying vec3 vW; varying vec3 vN;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main(){
        vec3 V = normalize(uCam - vW);
        float edge = abs(dot(normalize(vN), V));
        float a = pow(edge, 1.5) * (1.0 - vT) * (1.0 - vT * 0.3);
        float dist = length(uCam - vW);
        a *= smoothstep(1.5, 5.0, dist) * (1.0 - smoothstep(60.0, 110.0, dist));
        // falling sparkle of rain caught in the beam
        vec2 sp = vec2(atan(vW.z - uCam.z, vW.x - uCam.x) * 40.0, vW.y * 6.0 + uTime * 30.0);
        float sparkle = step(0.93, h(floor(sp))) * 0.8;
        gl_FragColor = vec4(vCol * a * (0.05 + uHaze * 0.12 + sparkle * 0.06) * uStrength, 1.0);
      }`,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 5;
  return mesh;
}
