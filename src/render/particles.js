// Air particles: steam curling from street covers and vents, spray thrown up by tyres on wet roads,
// and fine drizzle that only shows where a lamp catches it.
import * as THREE from 'three';
import { U } from './shared.js';
import { LAYER_NO_REFLECT } from '../world/cityBase.js';

const POOLS = /* glsl */`
uniform vec4 uPoolA[40]; uniform vec3 uPoolC[40]; uniform float uPoolGain;
vec3 poolAt(vec3 p){ vec3 s = vec3(0.0); for (int i = 0; i < 16; i++) { vec4 a = uPoolA[i]; if (a.w <= 0.0) continue; vec2 d = p.xz - a.xy;
  float f = max(0.0, 1.0 - dot(d, d) / (a.z * a.z * 1.3)); s += uPoolC[i] * f * f * a.w; } return s * uPoolGain * smoothstep(9.0, 3.0, p.y); }
`;

export class AirFx {
  constructor(scene) { this.scene = scene; this.group = new THREE.Group(); scene.add(this.group); this.vents = []; this.fogCol = { value: new THREE.Color() }; }
  build(q) {
    for (const m of this.group.children.slice()) { this.group.remove(m); m.geometry.dispose(); m.material.dispose(); }
    const n = this.n = q.puffs ?? 0, d = q.drizzle ?? 0;
    this.puffs = null; this.motes = null;
    if (n) {
      const base = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry();
      g.index = base.index; g.setAttribute('position', base.attributes.position);
      this.aP = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage); // xyz, size
      this.aD = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage); // alpha, seed, spin
      g.setAttribute('aP', this.aP); g.setAttribute('aD', this.aD);
      this.list = Array.from({ length: n }, () => ({ life: 0, max: 1 })); this.next = 0;
      const mat = new THREE.ShaderMaterial({
        uniforms: { ...U, uFog: this.fogCol }, transparent: true, depthWrite: false,
        vertexShader: /* glsl */`${POOLS} attribute vec4 aP; attribute vec3 aD; varying vec2 vC; varying vec3 vL; varying float vA; varying float vS; varying float vY;
          void main(){ float s = sin(aD.z), c = cos(aD.z); vec2 q = position.xy; vC = q * 2.0; vec4 v = viewMatrix * vec4(aP.xyz, 1.0);
            v.xy += mat2(c, s, -s, c) * q * aP.w; vA = aD.x * smoothstep(0.6, 2.2, -v.z); vS = aD.y; vL = poolAt(aP.xyz); vY = aP.y + dot(vec2(s, c), q) * aP.w;
            gl_Position = projectionMatrix * v; }`,
        fragmentShader: /* glsl */`uniform vec3 uFog; uniform float uTime; varying vec2 vC; varying vec3 vL; varying float vA; varying float vS; varying float vY;
          float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
          float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.0), f.x), f.y); }
          void main(){ float r = length(vC); vec2 p = vC * 1.6 + vS * 37.0; float k = n(p + uTime * 0.25) * 0.6 + n(p * 2.3 - uTime * 0.2) * 0.4;
            float a = smoothstep(1.0, 0.1, r + (k - 0.5) * 0.9) * (0.35 + k * 0.8) * vA * smoothstep(0.0, 0.3, vY);
            gl_FragColor = vec4(uFog * 1.5 + 0.02 + vL * 0.55, a); }`,
      });
      this.puffs = new THREE.Mesh(g, mat); this.puffs.renderOrder = 8;
      this.group.add(this.puffs);
    }
    if (d) {
      const p = new Float32Array(d * 3); for (let i = 0; i < p.length; i++) p[i] = Math.random();
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
      const mat = new THREE.ShaderMaterial({
        uniforms: { ...U, uAmt: { value: 0 }, uPx: { value: 1 }, uOff: { value: new THREE.Vector3() } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        vertexShader: /* glsl */`${POOLS} uniform vec3 uOff; uniform float uAmt, uPx, uTime; varying vec3 vL;
          void main(){ vec3 box = vec3(26.0, 6.5, 26.0); vec3 w = position * box + uOff; w.x += sin(uTime * 0.7 + position.y * 40.0) * 0.25;
            vec3 rel = mod(w - cameraPosition + vec3(13.0, cameraPosition.y, 13.0), box) - vec3(13.0, cameraPosition.y, 13.0); vec3 p = cameraPosition + rel;
            vec4 v = viewMatrix * vec4(p, 1.0); float tw = 0.5 + 0.5 * sin(uTime * 5.0 + position.x * 300.0);
            vL = poolAt(p) * uAmt * tw * smoothstep(13.0, 8.0, length(rel.xz)) * smoothstep(0.7, 1.8, -v.z); vL /= 1.0 + dot(vL, vec3(0.4));
            gl_Position = projectionMatrix * v; gl_PointSize = clamp(uPx * 0.011 / max(-v.z, 0.1), 1.0, 5.0); }`,
        fragmentShader: 'varying vec3 vL; void main(){ float r = length(gl_PointCoord - 0.5); gl_FragColor = vec4(vL * smoothstep(0.5, 0.1, r) * 0.5, 1.0); }',
      });
      this.motes = new THREE.Points(g, mat); this.motes.renderOrder = 9; this.group.add(this.motes);
    }
    this.drops = null;
    if (q.drips) {
      const base = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(); g.index = base.index; g.setAttribute('position', base.attributes.position);
      this.aS = new THREE.InstancedBufferAttribute(new Float32Array(q.drips * 4).fill(-99), 4).setUsage(THREE.DynamicDrawUsage); // x, y, z, moment it let go
      g.setAttribute('aS', this.aS); this.dropAt = 0; this.dropDue = 0;
      const mat = new THREE.ShaderMaterial({ uniforms: { ...U, uFog: this.fogCol }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
        vertexShader: /* glsl */`${POOLS} uniform float uTime; attribute vec4 aS; varying vec2 vC; varying vec3 vL; varying float vK;
          void main(){ float t = uTime - aS.w, hang = 0.35, g0 = 0.16, fall = sqrt(max(aS.y - g0, 0.0) / 4.6), f = t - hang; vec2 q = position.xy; vC = q * 2.0; vec4 v; vK = 1.0;
            vec3 p = aS.xyz;
            if (t < 0.0 || f > fall + 0.22) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
            if (f < fall) { // swells on the edge, then falls faster and faster, stretched by its own speed
              f = max(f, 0.0); p.y -= 4.6 * f * f; float len = 0.018 + min(9.2 * f, 9.0) * 0.022; v = viewMatrix * vec4(p, 1.0);
              vec3 up = mat3(viewMatrix) * vec3(0.0, 1.0, 0.0); float s = smoothstep(0.0, hang, t); v.xyz += up * q.y * len + vec3(q.x * 0.011 * s * (1.0 + max(-v.z, 0.0) * 0.06), 0.0, 0.0);
            } else { float k = (f - fall) / 0.22; vK = -(1.0 - k); p.y = g0 + 0.012; p.xz += q * (0.03 + 0.15 * k); v = viewMatrix * vec4(p, 1.0); }
            vL = poolAt(vec3(p.x, min(p.y, 2.5), p.z)); gl_Position = projectionMatrix * v; }`,
        fragmentShader: /* glsl */`uniform vec3 uFog; varying vec2 vC; varying vec3 vL; varying float vK;
          void main(){ float a; if (vK > 0.0) a = smoothstep(1.0, 0.3, abs(vC.x)) * smoothstep(1.0, 0.6, abs(vC.y)) * 0.62; else { float r = length(vC); a = smoothstep(0.28, 0.0, abs(r - 0.7)) * -vK * 0.5; }
            gl_FragColor = vec4(uFog * 2.2 + 0.05 + vL * 0.8, a); }` });
      this.drops = new THREE.Mesh(g, mat); this.drops.renderOrder = 7; this.group.add(this.drops);
    }
    for (const m of this.group.children) { m.frustumCulled = false; m.layers.set(LAYER_NO_REFLECT); }
  }
  setCity(cb) { this.edges = cb.dripEdges || []; this.nearEdges = []; this.edgeT = 0; this.vents = cb.vents || []; if (this.list) for (const p of this.list) p.life = 0; }
  emit(x, y, z, vx, vy, vz, size, grow, alpha, max) {
    const p = this.list[this.next]; this.next = (this.next + 1) % this.n;
    if (p.life > 0 && p.life / p.max > 0.45) return; // the pool is full of younger puffs
    Object.assign(p, { x, y, z, vx, vy, vz, size, grow, alpha, max, life: max, seed: Math.random(), spin: Math.random() * 6.28, turn: (Math.random() - 0.5) * 0.5 });
  }
  update(dt, cam, s, atm, cars, { hidden, frozen, indoor, snow = 0 } = {}, pixels = 900) {
    this.group.visible = !hidden && indoor !== 'full' && s.particles > 0.01;
    if (!this.group.visible) return;
    const amt = s.particles, wd = s.windDir * Math.PI / 180, wx = Math.cos(wd) * s.wind * 1.6, wz = Math.sin(wd) * s.wind * 1.6;
    if (this.motes) {
      const u = this.motes.material.uniforms;
      u.uAmt.value = amt * Math.min(1, s.rainIntensity * 1.3 + s.mist * 0.35) * (0.2 + atm.night); u.uPx.value = pixels;
      u.uOff.value.x = (u.uOff.value.x + wx * dt) % 26; u.uOff.value.z = (u.uOff.value.z + wz * dt) % 26; u.uOff.value.y = (u.uOff.value.y - (snow ? 0.5 : 0.9) * dt) % 6.5;
    }
    if (this.drops) {
      const run = Math.min(1, s.rainIntensity * 1.6) * (1 - snow) * amt; this.drops.visible = run > 0.02;
      if (run > 0.02 && !frozen) {
        this.edgeT -= dt;
        if (this.edgeT <= 0) { this.edgeT = 0.6; this.nearEdges = this.edges.filter((e) => e.y < 13 && Math.hypot(Math.max(0, Math.abs(e.x - cam.x) - e.w * e.ux), Math.max(0, Math.abs(e.z - cam.z) - e.w * e.uz)) < 16); this.edgeLen = this.nearEdges.reduce((n, e) => n + e.w, 0); }
        const n = this.aS.count; this.dropDue = Math.min(12, this.dropDue + dt * run * Math.min(n / 1.6, this.edgeLen * 5));
        while (this.dropDue >= 1 && this.nearEdges.length) {
          this.dropDue -= 1;
          let k = Math.random() * this.edgeLen, e = this.nearEdges[0]; for (const o of this.nearEdges) { if ((k -= o.w) <= 0) { e = o; break; } }
          const u = Math.floor((Math.random() * 2 - 1) * e.w / 0.23) * 0.23 + Math.sin(e.x + e.z) * 0.1; // drops gather at the same few spots
          this.aS.setXYZW(this.dropAt, e.x + e.ux * u, e.y, e.z + e.uz * u, U.uTime.value + Math.random() * 0.1); this.dropAt = (this.dropAt + 1) % n; this.aS.needsUpdate = true;
        }
      }
    }
    if (!this.puffs || frozen) return;
    this.fogCol.value.copy(atm.fogCol);
    const wet = s.wetness * Math.min(1, s.rainIntensity * 2) * (1 - snow);
    const cold = s.season === 'winter' ? 1.3 : s.season === 'summer' ? 0.6 : 1;
    for (const v of this.vents) {
      const d = Math.hypot(v.x - cam.x, v.z - cam.z); if (d > 55) continue;
      v.t = (v.t ?? Math.random()) - dt * (v.rate ?? 1) * 5.5 * amt;
      if (v.t <= 0) { v.t = 1; this.emit(v.x + (Math.random() - 0.5) * 0.4, v.y + 0.1, v.z + (Math.random() - 0.5) * 0.4, wx * 0.35, 0.55 + Math.random() * 0.4, wz * 0.35, 0.55, 0.62, 0.3 * cold * (v.a ?? 1), 3.2 + Math.random() * 1.4); }
    }
    if (wet > 0.1) for (const c of cars) {
      if (c.speed < 3 || c.d > 40) continue;
      c.v.spray = (c.v.spray || 0) + dt * c.speed * 1.6 * amt;
      while (c.v.spray > 1) { c.v.spray -= 1; const sd = Math.random() < 0.5 ? 1 : -1, w = c.width * 0.42 * sd;
        this.emit(c.x - c.fx * c.len * 0.42 - c.fz * w, 0.22, c.z - c.fz * c.len * 0.42 + c.fx * w, c.fx * c.speed * 0.35 - c.fz * sd * 0.5, 0.55, c.fz * c.speed * 0.35 + c.fx * sd * 0.5, 0.35, 1.7, 0.24 * wet * Math.min(1, c.speed / 8), 0.85); }
    }
    const P = this.aP.array, D = this.aD.array;
    this.list.forEach((p, i) => {
      if (p.life <= 0) { D[i * 3] = 0; P[i * 4 + 3] = 0; return; }
      p.life -= dt; const k = 1 - Math.max(0, p.life) / p.max, dr = Math.exp(-dt * 0.9);
      p.vx = wx * 0.5 + (p.vx - wx * 0.5) * dr; p.vz = wz * 0.5 + (p.vz - wz * 0.5) * dr; p.vy *= Math.exp(-dt * 0.35);
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.size += p.grow * dt; p.spin += p.turn * dt;
      P[i * 4] = p.x; P[i * 4 + 1] = p.y; P[i * 4 + 2] = p.z; P[i * 4 + 3] = p.size;
      D[i * 3] = p.alpha * Math.min(1, k * 6) * (1 - k) * (1 - k * 0.3); D[i * 3 + 1] = p.seed; D[i * 3 + 2] = p.spin;
    });
    this.aP.needsUpdate = true; this.aD.needsUpdate = true;
  }
}
