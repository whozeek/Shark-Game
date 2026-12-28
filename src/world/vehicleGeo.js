// Vehicle part geometries (local forward = +X, ground at y=0). Shared by moving traffic
// (instanced) and parked cars (merged into the static city batch).
import * as THREE from 'three';
import { mergeGeometries, mergeVertices, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

function roundAt(x, y, z, sx, sy, sz) { const g = new RoundedBoxGeometry(sx, sy, sz, 3, Math.min(0.16, sy * 0.45)); g.translate(x, y, z); return g.index ? g.toNonIndexed() : g; }
function boxAt(x, y, z, sx, sy, sz) { const g = new THREE.BoxGeometry(sx, sy, sz).toNonIndexed(); g.translate(x, y, z); return g; }

// ---------------------------------------------------------------- curved bodywork
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
/** Smooth curve through [x, value] points. */
function curve(pts) {
  return (x) => {
    if (x <= pts[0][0]) return pts[0][1]; const n = pts.length; if (x >= pts[n - 1][0]) return pts[n - 1][1];
    let i = 0; while (pts[i + 1][0] < x) i++;
    const p1 = pts[i], p2 = pts[i + 1], p0 = pts[i - 1] || p1, p3 = pts[i + 2] || p2, w = p2[0] - p1[0], t = (x - p1[0]) / w;
    const m1 = (p2[1] - p0[1]) / Math.max(1e-6, p2[0] - p0[0]) * w, m2 = (p3[1] - p1[1]) / Math.max(1e-6, p3[0] - p1[0]) * w, a = t * t, b = a * t;
    return p1[1] * (2 * b - 3 * a + 1) + m1 * (b - 2 * a + t) + p2[1] * (3 * a - 2 * b) + m2 * (b - a);
  };
}
/** Skin a grid of points; P(i, j) → [x, y, z]. */
function skin(ni, nj, P, flip = false) {
  const pos = [], idx = [];
  for (let i = 0; i <= ni; i++) for (let j = 0; j <= nj; j++) pos.push(...P(i / ni, j / nj, i, j));
  for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) { const a = i * (nj + 1) + j, b = a + nj + 1; if (flip) idx.push(a, a + 1, b, b, a + 1, b + 1); else idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g.toNonIndexed();
}
/** Thin strips laid on the skin: both faces drawn, whichever way they were wound. */
function sheet(ni, nj, P) { return mergeGeometries([skin(ni, nj, P), skin(ni, nj, P, true)]); }
/** A tyre, a dished alloy rim with spokes, and a hub, turning about the axle at (x, r, z). */
function wheel(x, z, r, w, spokes, seg = 20) {
  const s = Math.sign(z) || 1, q = r - 0.035;
  const tyre = new THREE.LatheGeometry([[r * 0.62, -w / 2 + 0.01], [q, -w / 2], [r - 0.008, -w / 2 + 0.03], [r, -w / 4], [r, w / 4], [r - 0.008, w / 2 - 0.03], [q, w / 2], [r * 0.62, w / 2 - 0.01]].map(([a, b]) => new THREE.Vector2(a, b)), seg);
  const back = new THREE.CylinderGeometry(r * 0.64, r * 0.64, 0.02, 12).translate(0, w / 2 - (r > 0.4 ? 0.06 : 0.09), 0);
  const rim = [new THREE.LatheGeometry([[r * 0.56, w / 2 - 0.075], [r * 0.6, w / 2 - 0.015], [r * 0.655, w / 2 - 0.004], [r * 0.665, w / 2 - 0.02]].map(([a, b]) => new THREE.Vector2(a, b)), seg), new THREE.CylinderGeometry(r * 0.13, r * 0.17, 0.05, 10).translate(0, w / 2 - 0.045, 0)];
  for (let k = 0; k < spokes; k++) rim.push(new THREE.BoxGeometry(r * 0.52, 0.022, r * (spokes > 6 ? 0.075 : 0.13)).rotateZ(0.05).translate(r * 0.34, w / 2 - 0.05, 0).rotateY(k * Math.PI * 2 / spokes));
  const place = (g) => { g = g.index ? g.toNonIndexed() : g; g.rotateX(Math.PI / 2 * s); g.translate(x, r, z); return pivot(g, [x, r, z], [0, 0, 1]); };
  return { rubber: [tyre, back].map(place), rim: rim.map(place) };
}
/** Mark which point and axis a moving piece turns about; the shader does the turning. */
function pivot(g, at, axis) {
  const n = g.attributes.position.count, a = new Float32Array(n * 3), b = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a.set(at, i * 3); b.set(axis, i * 3); }
  g.setAttribute('aPiv', new THREE.BufferAttribute(a, 3)); g.setAttribute('aAxis', new THREE.BufferAttribute(b, 3)); return g;
}
/** Two wiper arms resting along the foot of a windscreen that leans back by `rake`. */
function wipers(x, y, halfW, len, rake) {
  const n = [Math.cos(rake), Math.sin(rake), 0], out = [];
  for (const z of [halfW * 0.72, -halfW * 0.08]) {
    const g = mergeGeometries([new THREE.BoxGeometry(0.012, 0.012, len * 0.62).translate(0.012, 0, -len * 0.31), new THREE.BoxGeometry(0.026, 0.02, len * 0.72).translate(0.004, 0, -len * 0.64)].map((q) => q.toNonIndexed()));
    g.rotateZ(rake); g.translate(x + n[0] * 0.012, y + n[1] * 0.012, z); out.push(pivot(g, [x, y, z], n));
  }
  return mergeGeometries(out);
}

/** Cars and vans: a lofted lower body, a rounded glasshouse with pillars, shut lines, lamps, mirrors and wheels. */
function carParts(type, lod = 0) {
  const S = {
    sedan: { L: 4.6, W: 1.82, r: 0.33, roof: 1.43, wb: [1.42, -1.36], top: [[-2.3, 0.86], [-2.2, 0.965], [-1.6, 0.985], [-0.6, 0.95], [0.75, 0.93], [1.35, 0.87], [2.0, 0.76], [2.24, 0.66], [2.3, 0.56]], foot: [-1.72, 1.02], head: [-0.98, 0.18], inset: 0.17, spokes: 5 },
    suv: { L: 4.72, W: 1.92, r: 0.38, roof: 1.74, wb: [1.45, -1.4], top: [[-2.36, 0.95], [-2.28, 1.08], [-1.6, 1.1], [-0.6, 1.07], [0.85, 1.06], [1.45, 1.02], [2.05, 0.93], [2.29, 0.8], [2.36, 0.64]], foot: [-2.2, 1.12], head: [-1.88, 0.34], inset: 0.13, spokes: 6 },
    van: { L: 5.2, W: 1.98, r: 0.36, roof: 2.1, wb: [1.72, -1.6], top: [[-2.6, 1.0], [-2.52, 1.12], [-1.4, 1.14], [0.9, 1.14], [1.7, 1.1], [2.2, 0.98], [2.52, 0.82], [2.6, 0.62]], foot: [-2.54, 1.98], head: [-2.46, 1.12], inset: 0.06, spokes: 8 },
  }[type === 'taxi' ? 'sedan' : type];
  const { L, W, r, roof, wb, foot, head } = S, h = W / 2, top = curve(S.top);
  // half width along the car: gently bowed sides, tucked corners, a swell over each wheel
  const wide = (x) => h * (1 - 0.17 * Math.abs(x / (L / 2)) ** 7 - 0.045 * (x / (L / 2)) ** 2) + 0.012 * Math.max(...wb.map((w) => Math.exp(-(((x - w) / 0.42) ** 2))));
  const sill = (x) => 0.2 + 0.13 * smooth((Math.abs(x) - L * 0.36) / (L * 0.14));
  const shape = [[0.9, 0], [0.985, 0.1], [1.0, 0.3], [0.992, 0.5], [0.985, 0.6], [0.965, 0.72], [0.945, 0.84], [0.9, 0.94], [0.8, 0.985], [0.42, 1.02], [0, 1.03]]; // across, up
  const inWell = (x, y) => !lod && wb.some((w) => Math.hypot(x - w, y - r) < r + 0.012);
  const section = (x, j) => { const [a, u] = shape[j], y0 = sill(x); return [a * wide(x), y0 + (top(x) - y0) * u]; };
  const N = lod ? 18 : 40, nj = shape.length - 1, along = (t) => -L / 2 + L * (t < 0.5 ? 0.5 * (2 * t) ** 1.25 : 1 - 0.5 * (2 - 2 * t) ** 1.25);
  const nose = (x, y) => x + Math.sign(x) * 0.05 * smooth((Math.abs(x) - L * 0.46) / (L * 0.04)) * Math.sin(clamp((y - 0.25) / 0.6, 0, 1) * Math.PI); // bumpers bulge
  const half_ = (s) => skin(N, nj, (t, u, i, j) => { const x = along(t), [z, y] = section(x, j); return [nose(x, y), y, (z - (j < 7 && inWell(x, y) ? 0.2 : 0)) * s]; }, s < 0);
  const cap = (x, s) => skin(1, nj, (t, u, i, j) => { const [z, y] = section(x, j); return [nose(x, y), y, z * (1 - 2 * t)]; }, s < 0);
  const body = [half_(1), half_(-1), cap(L / 2, 1), cap(-L / 2, -1)];
  // glasshouse: rounded rectangles stacked from the belt line to the roof
  const beltY = (x) => top(clamp(x, -L / 2, L / 2)) - 0.03, bw = h * 0.9, tw = bw - S.inset;
  const ring = (u, a, grow = 0) => {
    const k = u, x0 = mix(foot[0], head[0], k), x1 = mix(foot[1], head[1], k ** 0.94), cx = (x0 + x1) / 2, hx = (x1 - x0) / 2 + grow, hz = mix(bw, tw, k ** 1.25) + grow, e = 2 / 7;
    const c = Math.cos(a), s = Math.sin(a), x = cx + hx * Math.sign(c) * Math.abs(c) ** e, z = hz * Math.sign(s) * Math.abs(s) ** e, b = beltY(x);
    return [x, b + (roof - b) * u, z];
  };
  const M = lod ? 16 : 32, ang = (t) => t * Math.PI * 2, shell = (u0, u1, rows, grow) => skin(rows, M, (t, v) => ring(mix(u0, u1, t), ang(v), grow));
  const glass = [shell(0, 0.9, 5, 0)];
  const crown = skin(4, M, (t, v) => { const q = ring(1, ang(v), 0.004), cx = (head[0] + head[1]) / 2, k = 1 - t; return [cx + (q[0] - cx) * k, roof + 0.045 * (1 - k * k), q[2] * k]; });
  body.push(shell(0.88, 1, 2, 0.004), crown);
  const pillar = (from, to, width) => sheet(6, 6, (t, v) => { const u = t * 0.93, a = from + (to - from) * t; return ring(u, a + (v - 0.5) * width, 0.007); });
  // corner posts follow the corners of the rounded glasshouse; the middle post stands between the doors
  for (const s of [1, -1]) {
    const strip = (x0, x1, w) => sheet(6, 1, (t, v) => { const u = t * 0.93, x = mix(x0, x1, t) + (v - 0.5) * w * s, q = ring(u, s * Math.PI / 2, 0.006), b = beltY(x); return [x, b + (roof - b) * u, q[2]]; });
    body.push(pillar(s * 0.72, s * 0.72, 0.62 * s), pillar(s * 2.44, s * 2.44, (type === 'suv' ? 0.45 : 0.75) * s));
    body.push(strip(mix(foot[0], foot[1], 0.47), mix(head[0], head[1], 0.45), 0.1));
    if (type === 'suv') body.push(strip(-1.42, -1.36, 0.16));
    if (type === 'van') body.push(sheet(4, 1, (t, v) => { const q = ring(t * 0.93, s * Math.PI / 2, 0.006); return [mix(mix(-2.4, -2.34, t), 0.55, s > 0 ? v : 1 - v), q[1], q[2]]; })); // panel sides
  }
  // shut lines, handles, arches
  const dark = [], trim = [], line = (x, j0, j1, lean = 0) => { for (const s of [1, -1]) dark.push(sheet(j1 - j0, 1, (t, v, i) => { const [z, y] = section(x, j0 + i); return [x + lean * t + (v - 0.5) * 0.011 * s, y, (z + 0.0025) * s]; })); };
  const doors = type === 'van' ? [1.28, 0.42, -0.9] : [mix(foot[1], wb[0], 0.18), mix(foot[0], foot[1], 0.47), wb[1] + r + 0.13];
  if (!lod) for (const x of doors) line(x, 1, 7);
  for (const s of [1, -1]) {
    for (const x of doors.slice(0, 2)) { const hx = x - (type === 'van' ? 0.62 : 0.78), [z] = section(hx, 6); trim.push(boxAt(hx, section(hx, 6)[1] - 0.02, (z + 0.012) * s, 0.17, 0.024, 0.022)); }
    for (const w of wb) { // a dark well behind each wheel with a rolled lip of paint round it
      const z = wide(w), y = r;
      for (const [g, d] of [[new THREE.RingGeometry(r - 0.01, r + 0.08, lod ? 10 : 24, 1, -0.2, Math.PI + 0.4), 0.005], [new THREE.CircleGeometry(r + 0.05, lod ? 8 : 18), -0.17]]) { if (s < 0) g.rotateY(Math.PI); g.translate(w, y, (z + d) * s); dark.push(g.toNonIndexed()); }
      if (!lod) { const lip = new THREE.TorusGeometry(r + 0.082, 0.017, 5, 22, Math.PI + 0.2); lip.rotateZ(-0.1); lip.scale(1, 1, 0.9); lip.translate(w, y, (z + 0.001) * s); body.push(lip.toNonIndexed()); }
    }
    // mirrors on short stalks
    const mx = foot[1] - (type === 'van' ? 0.24 : 0.34), my = beltY(mx) + 0.1, mg = new THREE.SphereGeometry(0.1, 9, 7); mg.scale(0.72, 0.68, 1.05); mg.translate(mx, my, (bw + 0.12) * s); body.push(mg.toNonIndexed());
    dark.push(boxAt(mx, my - 0.045, (bw + 0.02) * s, 0.05, 0.03, 0.12));
  }
  // lower trim, grille, plates
  const bar = (x, y, z, sx, sy, sz) => dark.push(boxAt(x, y, z, sx, sy, sz));
  const fx = nose(L / 2, 0.5), rx = -fx, w0 = wide(L / 2);
  bar(fx - 0.02, 0.36, 0, 0.09, 0.13, w0 * 1.5); bar(fx - 0.015, top(L / 2 - 0.05) - 0.1, 0, 0.07, 0.085, w0 * 1.02); bar(rx + 0.02, 0.35, 0, 0.09, 0.13, w0 * 1.7);
  for (const s of [1, -1]) bar(0, 0.235, (h * 0.945) * s, wb[0] - wb[1] - r * 2 - 0.2, 0.07, 0.03);
  trim.push(boxAt(fx + 0.012, top(L / 2 - 0.05) - 0.075, 0, 0.03, 0.012, w0 * 0.98), boxAt(rx - 0.035, 0.6, 0, 0.02, 0.11, 0.42), boxAt(fx + 0.035, 0.42, 0, 0.012, 0.1, 0.4));
  // lamps wrap the corners, sitting just proud of the curved skin
  const lamp = (xa, xb, j0, j1, s, end) => { const g = [skin(6, j1 - j0, (t, v, i, j) => { const x = mix(xa, xb, t), [z, y] = section(x, j0 + j); return [nose(x, y) + end * 0.006, y, (z + 0.006) * s]; }, s * (xb - xa) < 0)]; g.push(skin(3, j1 - j0, (t, v, i, j) => { const [z, y] = section(xb, j0 + j); return [nose(xb, y) + end * 0.008, y, (z + 0.004) * s * (1 - 0.46 * t)]; }, s * end < 0)); return g; };
  const lo = 4, hi = 7, front = [], rear = [];
  for (const s of [1, -1]) { front.push(...lamp(L / 2 - 0.26, L / 2, lo, hi, s, 1)); rear.push(...lamp(-L / 2 + 0.24, -L / 2, lo, hi, s, -1)); }
  const ws = wb.flatMap((x) => [1, -1].map((s) => wheel(x, s * (wide(x) - 0.085), r, 0.21, lod ? 5 : S.spokes, lod ? 9 : 20)));
  const rake = Math.atan2(foot[1] - head[1], roof - beltY(foot[1])); // how far the screen leans back
  const wx = foot[1] - 0.05;
  return {
    body: mergeGeometries(body.map(bare)), glass: mergeGeometries(glass.map(bare)), bumpers: mergeGeometries(dark.map(bare)), trim: mergeGeometries(trim.map(bare)),
    front: mergeGeometries(front.map(bare)), rear: mergeGeometries(rear.map(bare)), wheels: mergeGeometries(ws.flatMap((q) => q.rubber).map(spun)), rims: mergeGeometries(ws.flatMap((q) => q.rim).map(spun)),
    wipers: wipers(wx, beltY(wx) + 0.045, bw * 0.86, type === 'van' ? 0.7 : 0.6, rake),
    extra: type === 'taxi' ? bare(new RoundedBoxGeometry(0.22, 0.17, 0.62, 2, 0.05).translate((head[0] + head[1]) / 2, roof + 0.125, 0)) : null, length: L, width: W, height: roof,
  };
}
const strip = (g, keep) => { g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (!keep.includes(k)) g.deleteAttribute(k); return g; };
const bare = (g) => strip(g, ['position', 'normal']), spun = (g) => strip(g, ['position', 'normal', 'aPiv', 'aAxis']);

const cache = new Map();

/** Returns { body, glass, wheels, front, rear, extra, length, width, height } geometries for a vehicle type. */
export function vehicleParts(type, lod = 0) {
  const key = type + lod;
  if (cache.has(key)) return cache.get(key);
  let out;
  if (type === 'decker') {
    const L = 10.6, W = 2.55, H = 4.4;
    const body = mergeGeometries([
      roundAt(0, 0.98, 0, L, 1.36, W), roundAt(0, 2.45, 0, L, 0.36, W), roundAt(0, 4.22, 0, L - 0.1, 0.38, W - 0.02),
      boxAt(L / 2 - 0.1, 3.3, 0, 0.2, 0.25, W - 0.1), boxAt(-L / 2 + 0.1, 3.3, 0, 0.2, 1.6, W - 0.1),
    ]);
    const glass = mergeGeometries([boxAt(0, 1.95, 0, L - 0.4, 0.75, W - 0.04), boxAt(0, 3.4, 0, L - 0.5, 0.9, W - 0.04), boxAt(L / 2 - 0.05, 3.4, 0, 0.12, 0.9, W - 0.2), boxAt(L / 2 - 0.05, 1.9, 0, 0.12, 1.0, W - 0.2)]);
    const front = mergeGeometries([boxAt(L / 2 + 0.01, 0.75, 0.95, 0.04, 0.2, 0.35), boxAt(L / 2 + 0.01, 0.75, -0.95, 0.04, 0.2, 0.35)]);
    const rear = mergeGeometries([boxAt(-L / 2 - 0.01, 0.9, 1.0, 0.04, 0.35, 0.25), boxAt(-L / 2 - 0.01, 0.9, -1.0, 0.04, 0.35, 0.25)]);
    const extra = boxAt(L / 2 + 0.02, 2.75, 0, 0.04, 0.3, 1.8);
    out = { body, glass, front, rear, extra, length: L, width: W, height: H };
  } else if (type === 'bus') {
    const L = 11.5, W = 2.55, H = 3.1;
    const body = mergeGeometries([
      roundAt(0, 0.98, 0, L, 1.36, W),
      roundAt(0, 2.97, 0, L, 0.42, W - 0.02),
      ...[-4.2, -2.2, -0.2, 1.8, 3.8].flatMap((x) => [1, -1].map((s) => boxAt(x, 2.2, s * (W / 2 - 0.03), 0.1, 1.2, 0.04))),
      boxAt(L / 2 - 0.1, 2.0, 0, 0.2, 0.9, W * 0.3),
    ]);
    const glass = mergeGeometries([boxAt(-0.2, 2.15, 0, L - 0.6, 1.3, W - 0.04), boxAt(L / 2 - 0.05, 2.0, 0, 0.12, 1.5, W - 0.2)]);
    const front = mergeGeometries([boxAt(L / 2 + 0.01, 0.75, 0.95, 0.04, 0.2, 0.35), boxAt(L / 2 + 0.01, 0.75, -0.95, 0.04, 0.2, 0.35)]);
    const rear = mergeGeometries([boxAt(-L / 2 - 0.01, 0.9, 1.0, 0.04, 0.35, 0.25), boxAt(-L / 2 - 0.01, 0.9, -1.0, 0.04, 0.35, 0.25)]);
    const extra = boxAt(L / 2 + 0.02, 2.85, 0, 0.04, 0.25, 1.6); // route sign
    out = { body, glass, front, rear, extra, length: L, width: W, height: H };
  } else out = carParts(type, lod);
  // buses: bumpers, plates, turning wheels and tall wipers
  if (type === 'bus' || type === 'decker') {
    const L = out.length, W = out.width, wx = type === 'bus' ? [3.8, -3.4] : [3.6, -3.2];
    out.bumpers = mergeGeometries([
      boxAt(L / 2 + 0.03, 0.42, 0, 0.14, 0.24, W - 0.06), boxAt(-L / 2 - 0.03, 0.42, 0, 0.14, 0.24, W - 0.06), boxAt(0, 0.34, W / 2 + 0.004, L * 0.44, 0.06, 0.02), boxAt(0, 0.34, -W / 2 - 0.004, L * 0.44, 0.06, 0.02),
      ...wx.flatMap((x) => [1, -1].map((s) => { const g = new THREE.RingGeometry(0.46, 0.57, 26, 1, -0.1, Math.PI + 0.2); if (s < 0) g.rotateY(Math.PI); g.translate(x, 0.5, s * (W / 2 + 0.004)); return g.toNonIndexed(); })),
      ...[1, -1].map((s) => boxAt(L / 2 + 0.12, 2.2, s * (W / 2 + 0.08), 0.1, 0.4, 0.22)),
    ].map(bare));
    out.trim = mergeGeometries([boxAt(-L / 2 - 0.1, 0.62, 0, 0.02, 0.12, 0.42), boxAt(L / 2 + 0.105, 0.44, 0, 0.02, 0.11, 0.4)].map(bare));
    const ws = wx.flatMap((x) => [1, -1].map((s) => wheel(x, s * (W / 2 - 0.05), 0.48, 0.28, lod ? 5 : 10, lod ? 9 : 20)));
    out.wheels = mergeGeometries(ws.flatMap((q) => q.rubber).map(spun)); out.rims = mergeGeometries(ws.flatMap((q) => q.rim).map(spun));
    out.wipers = wipers(L / 2 + 0.02, 1.4, W / 2 * 0.86, 0.95, 0);
  }
  for (const k of ['body', 'glass', 'wheels', 'rims', 'wipers', 'front', 'rear', 'extra', 'trim', 'bumpers']) {
    if (out[k]) {
      let g = out[k].index ? out[k].toNonIndexed() : out[k];
      for (const name of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'aPiv', 'aAxis'].includes(name)) g.deleteAttribute(name);
      out[k] = toCreasedNormals(g, k === 'body' || k === 'glass' ? 0.6 : 0.75);
      out[k].deleteAttribute('uv'); out[k] = mergeVertices(out[k], 1e-4);
    }
  }
  cache.set(key, out);
  return out;
}

export const CAR_COLORS = [0x23272f, 0xdcdcd8, 0xa3222a, 0x34507a, 0x6c7178, 0x1f5a45, 0xc3c4c0, 0x5a4232, 0x7f90a8, 0x8f2a4a, 0xece6d4, 0x2c4a78, 0xb08a3a, 0x4a6a5a];
export const TAXI_YELLOW = 0xf2b51b;
