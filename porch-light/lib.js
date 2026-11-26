// ---------- core utilities: hashing, noise, math, projection ----------
'use strict';
const W = 1920, H = 816, FPS = 24;

function hashi(n) {
  n = n | 0;
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
  n = n ^ (n >>> 16);
  return n >>> 0;
}
const h1 = (a) => hashi(a) / 4294967296;
const h2 = (a, b) => hashi((a | 0) ^ hashi((b | 0) + 0x9e3779b9)) / 4294967296;
const h3 = (a, b, c) => hashi((a | 0) ^ hashi((b | 0) ^ hashi((c | 0) + 0x632be5ab))) / 4294967296;

function rng(seed) { // mulberry32
  let s = seed >>> 0;
  return function () {
    s = (s + 0x6D2B79F5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
const smoother = (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
const sstep = (a, b, x) => smooth((x - a) / (b - a));
const easeInOutSine = (t) => 0.5 - 0.5 * Math.cos(Math.PI * clamp(t));
const easeOutCubic = (t) => 1 - Math.pow(1 - clamp(t), 3);
const easeInCubic = (t) => Math.pow(clamp(t), 3);
const fract = (x) => x - Math.floor(x);
const TAU = Math.PI * 2;

// 1D value noise in [-1,1]
function n1(x, seed = 0) {
  const i = Math.floor(x), f = x - i;
  const u = f * f * (3 - 2 * f);
  return lerp(h2(i, seed), h2(i + 1, seed), u) * 2 - 1;
}
function fbm1(x, seed = 0, oct = 3) {
  let a = 0, amp = 0.5, fr = 1, norm = 0;
  for (let i = 0; i < oct; i++) { a += amp * n1(x * fr, seed + i * 17); norm += amp; amp *= 0.5; fr *= 2.07; }
  return a / norm;
}
// 2D value noise
function n2(x, y, seed = 0) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const a = h3(ix, iy, seed), b = h3(ix + 1, iy, seed), c = h3(ix, iy + 1, seed), d = h3(ix + 1, iy + 1, seed);
  return lerp(lerp(a, b, ux), lerp(c, d, ux), uy);
}
function fbm2(x, y, seed = 0, oct = 5) {
  let a = 0, amp = 0.5, fr = 1, norm = 0;
  for (let i = 0; i < oct; i++) { a += amp * n2(x * fr, y * fr, seed + i * 31); norm += amp; amp *= 0.5; fr *= 2.03; }
  return a / norm;
}

// colors: arrays [r,g,b] in 0..1 (linear-ish, we treat as display)
function css(c, a = 1) {
  const r = Math.round(clamp(c[0]) * 255), g = Math.round(clamp(c[1]) * 255), b = Math.round(clamp(c[2]) * 255);
  return `rgba(${r},${g},${b},${clamp(a)})`;
}
const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const mul3 = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const add3 = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const tint3 = (a, b) => [a[0] * b[0], a[1] * b[1], a[2] * b[2]];

function mkCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h));
  return c;
}

// ---------- camera & projection ----------
let CAM = { x: 0, y: 1.6, z: 0, f: 2000, pitch: 0, yaw: 0, mirror: false };
const NEAR = 0.06;

// world -> camera space
function toCam(x, y, z) {
  const dx = x - CAM.x, dy = (CAM.mirror ? -y : y) - CAM.y, dz = z - CAM.z;
  const cyw = CAM._cy, syw = CAM._sy;
  const x1 = dx * cyw - dz * syw, z1 = dx * syw + dz * cyw;
  const cp = CAM._cp, sp = CAM._sp;
  const y2 = dy * cp + z1 * sp, z2 = -dy * sp + z1 * cp;
  return [x1, y2, z2];
}
function camPrep() {
  CAM._cy = Math.cos(CAM.yaw); CAM._sy = Math.sin(CAM.yaw);
  CAM._cp = Math.cos(CAM.pitch); CAM._sp = Math.sin(CAM.pitch);
}
function projC(c) { // camera space -> screen
  const s = CAM.f / c[2];
  return [W / 2 + c[0] * s, H / 2 - c[1] * s, s, c[2]];
}
function P(x, y, z) {
  const c = toCam(x, y, z);
  if (c[2] < NEAR) return null;
  return projC(c);
}
// polygon with near-plane clipping, pts: array of [x,y,z]
function polyPath(ctx, pts, begin = true) {
  const cs = pts.map(p => toCam(p[0], p[1], p[2]));
  const out = [];
  for (let i = 0; i < cs.length; i++) {
    const a = cs[i], b = cs[(i + 1) % cs.length];
    const ain = a[2] >= NEAR, bin = b[2] >= NEAR;
    if (ain) out.push(a);
    if (ain !== bin) {
      const t = (NEAR - a[2]) / (b[2] - a[2]);
      out.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t), NEAR]);
    }
  }
  if (begin) ctx.beginPath();
  if (out.length < 3) return false;
  for (let i = 0; i < out.length; i++) {
    const p = projC(out[i]);
    if (i === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]);
  }
  ctx.closePath();
  return true;
}
function fillPoly(ctx, pts, style) {
  if (polyPath(ctx, pts)) { ctx.fillStyle = style; ctx.fill(); }
}
// line in 3D with clipping
function line3(ctx, a, b) {
  let ca = toCam(a[0], a[1], a[2]), cb = toCam(b[0], b[1], b[2]);
  if (ca[2] < NEAR && cb[2] < NEAR) return false;
  if (ca[2] < NEAR) { const t = (NEAR - ca[2]) / (cb[2] - ca[2]); ca = [lerp(ca[0], cb[0], t), lerp(ca[1], cb[1], t), NEAR]; }
  if (cb[2] < NEAR) { const t = (NEAR - cb[2]) / (ca[2] - cb[2]); cb = [lerp(cb[0], ca[0], t), lerp(cb[1], ca[1], t), NEAR]; }
  const pa = projC(ca), pb = projC(cb);
  ctx.moveTo(pa[0], pa[1]); ctx.lineTo(pb[0], pb[1]);
  return true;
}
// set ctx transform so that local 2D coords (meters, y up) map onto a plane facing the camera at world point
function billboard(ctx, x, y, z, extraScale = 1) {
  const p = P(x, y, z);
  if (!p) return null;
  const s = p[2] * extraScale;
  ctx.setTransform(s, 0, 0, CAM.mirror ? s : -s, p[0], p[1]);
  return p;
}
function horizonY() { return H / 2 - CAM.f * Math.tan(CAM.pitch); }
