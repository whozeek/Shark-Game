// ---------- environment: sky, clouds, lightning, hills, trees, ground, rain ----------
'use strict';
const AMB = [0.068, 0.088, 0.13];
const LAMP_COL = [1.0, 0.64, 0.32];
const FLASH_COL = [0.74, 0.84, 1.0];
const WIN_COL = [1.0, 0.58, 0.26];

// per-frame state
const S = { t: 0, F: 0, lamp: { x: 0.45, y: 2.36, z: 13.75, I: 2.2 }, wind: 0, windOff: 0, windV: 0, bolt: null, rainK: 1 };

// ---------------- lightning ----------------
// t: time of first stroke, sx: bolt screen x (relative 0..1), strength, bolt: draw bolt, thunder: delay
const LIGHTNING = [
  { t: 8.6, sx: 0.23, strength: 1.0, bolt: true, delay: 2.9, seed: 3 },
  { t: 18.4, sx: 0.78, strength: 0.5, bolt: false, delay: 3.6, seed: 5 },
  { t: 34.6, sx: 0.4, strength: 1.5, bolt: true, delay: 0.28, seed: 9 },
  { t: 42.9, sx: 0.6, strength: 0.35, bolt: false, delay: 4.2, seed: 11 },
  { t: 55.6, sx: 0.3, strength: 0.4, bolt: false, delay: 3.1, seed: 13 },
  { t: 66.2, sx: 0.7, strength: 0.9, bolt: true, delay: 2.4, seed: 17 },
];
function strokesOf(ev) {
  const r = rng(ev.seed * 977);
  const n = 3 + Math.floor(r() * 3);
  const out = [];
  let tt = 0;
  for (let i = 0; i < n; i++) {
    out.push({ dt: tt, a: (i === 0 ? 1 : 0.45 + r() * 0.55) * (i === n - 1 ? 0.7 : 1) });
    tt += 0.05 + r() * 0.13;
  }
  return out;
}
LIGHTNING.forEach(ev => ev.strokes = strokesOf(ev));
function flashAt(t) {
  let F = 0, boltA = 0, bolt = null;
  for (const ev of LIGHTNING) {
    const dt = t - ev.t;
    if (dt < -0.01 || dt > 3) continue;
    let f = 0;
    for (const s of ev.strokes) {
      const u = dt - s.dt;
      if (u >= 0) f += s.a * Math.exp(-u / 0.05);
    }
    f += 0.12 * Math.exp(-Math.max(0, dt) / 0.9) * (dt > 0 ? 1 : 0); // lingering cloud glow
    F += f * ev.strength;
    if (ev.bolt && f * ev.strength > boltA) { boltA = f * ev.strength; bolt = ev; }
  }
  return { F, bolt, boltA };
}

// ---------------- sky textures ----------------
let CLOUD_A, CLOUD_B, CLOUD_LIT;
function makeCloudTex(w, h, seed, scale, dark) {
  const c = mkCanvas(w, h), g = c.getContext('2d');
  const id = g.createImageData(w, h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      // tileable horizontally via blending
      const u = x / w, v = y / h;
      const a = fbm2(u * scale, v * scale * 0.45, seed, 6);
      const b = fbm2((u - 1) * scale, v * scale * 0.45, seed, 6);
      let d = lerp(a, b, u);
      d = clamp((d - 0.42) * 2.6);
      const k = (y * w + x) * 4;
      const shade = fbm2(u * scale * 2.3, v * scale, seed + 7, 4);
      const lum = dark ? 0.6 + 0.4 * shade : 0.55 + 0.6 * shade;
      id.data[k] = 255 * lum; id.data[k + 1] = 255 * lum; id.data[k + 2] = 255 * lum;
      id.data[k + 3] = 255 * d * (0.35 + 0.65 * sstep(0, 0.25, v));
    }
  }
  g.putImageData(id, 0, 0);
  return c;
}
function tintCanvas(src, col, alpha = 1) {
  const c = mkCanvas(src.width, src.height), g = c.getContext('2d');
  g.drawImage(src, 0, 0);
  g.globalCompositeOperation = 'multiply';
  g.fillStyle = css(col); g.fillRect(0, 0, c.width, c.height);
  g.globalCompositeOperation = 'destination-in';
  g.globalAlpha = alpha; g.drawImage(src, 0, 0);
  return c;
}

function drawSky(ctx) {
  const t = S.t, hy = horizonY();
  const F = S.F;
  if (CAM.mirror) { ctx.save(); ctx.translate(0, hy); ctx.scale(1, -1); ctx.translate(0, -hy); }
  const top = hy - CAM.f * 0.55;
  const g = ctx.createLinearGradient(0, top, 0, hy);
  const fl = (c, k) => add3(c, mul3(FLASH_COL, F * k));
  g.addColorStop(0, css(fl([0.028, 0.038, 0.062], 0.10)));
  g.addColorStop(0.55, css(fl([0.058, 0.072, 0.105], 0.16)));
  g.addColorStop(0.88, css(fl([0.1, 0.112, 0.145], 0.22)));
  g.addColorStop(1, css(fl([0.14, 0.142, 0.16], 0.26)));
  ctx.fillStyle = g;
  ctx.fillRect(-50, -50, W + 100, Math.max(0, hy + 60));
  // warm distant town glow near horizon right
  const tg = ctx.createRadialGradient(W * 0.86, hy + 10, 0, W * 0.86, hy + 10, CAM.f * 0.22);
  tg.addColorStop(0, 'rgba(120,70,40,0.22)'); tg.addColorStop(1, 'rgba(120,70,40,0)');
  ctx.fillStyle = tg; ctx.fillRect(0, hy - CAM.f * 0.25, W, CAM.f * 0.27);

  // clouds: two layers scrolling
  const drawLayer = (tex, speed, yTop, yBot, alpha, off) => {
    const tw = (yBot - yTop) * tex.width / tex.height * 1.4;
    let x0 = -fract((t * speed + off) / tw) * tw - (CAM.yaw * CAM.f) % tw;
    ctx.globalAlpha = alpha;
    for (let x = x0 - tw; x < W + tw; x += tw) ctx.drawImage(tex, x, yTop, tw, yBot - yTop);
    ctx.globalAlpha = 1;
  };
  drawLayer(CLOUD_A, 6, top - 40, hy + 5, 0.85, 0);
  drawLayer(CLOUD_B, 11, top + (hy - top) * 0.25, hy + 2, 0.7, 400);
  // lightning: clouds lit from within
  if (F > 0.01) {
    ctx.globalCompositeOperation = 'lighter';
    const bx = S.bolt ? S.bolt.sx * W : W * 0.5;
    const rg = ctx.createRadialGradient(bx, hy - (hy - top) * 0.55, 0, bx, hy - (hy - top) * 0.55, W * 0.9);
    rg.addColorStop(0, css(mul3(FLASH_COL, 0.55 * Math.min(F, 1.6))));
    rg.addColorStop(0.5, css(mul3(FLASH_COL, 0.18 * Math.min(F, 1.6))));
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg; ctx.fillRect(0, top - 60, W, hy - top + 80);
    ctx.globalAlpha = clamp(F * 0.8);
    drawLayer(CLOUD_LIT, 6, top - 40, hy + 5, clamp(F * 0.9), 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }
  if (S.bolt && S.boltA > 0.05) drawBolt(ctx, S.bolt, S.boltA, top, hy);
  if (CAM.mirror) ctx.restore();
}

const BOLT_CACHE = {};
function boltGeom(ev) {
  if (BOLT_CACHE[ev.seed]) return BOLT_CACHE[ev.seed];
  const r = rng(ev.seed * 131 + 7);
  const segs = [];
  function branch(x, y, ang, len, w, depth) {
    let px = x, py = y;
    const n = Math.floor(len / 0.012);
    for (let i = 0; i < n; i++) {
      ang += (r() - 0.5) * 0.9;
      ang = lerp(ang, Math.PI / 2, 0.12);
      const nx = px + Math.cos(ang) * 0.012, ny = py + Math.sin(ang) * 0.012;
      segs.push([px, py, nx, ny, w]);
      if (depth < 2 && r() < 0.06) branch(nx, ny, ang + (r() < 0.5 ? -1 : 1) * (0.5 + r() * 0.6), len * (0.2 + r() * 0.3), w * 0.45, depth + 1);
      px = nx; py = ny;
      if (py > 1.0) break;
    }
  }
  branch(0, 0, Math.PI / 2, 1.3, 1, 0);
  BOLT_CACHE[ev.seed] = segs;
  return segs;
}
function drawBolt(ctx, ev, a, top, hy) {
  const segs = boltGeom(ev);
  const x0 = ev.sx * W, y0 = top + (hy - top) * 0.35, sc = (hy - y0);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  for (const pass of [[14, 0.06], [5, 0.18], [1.6, 0.9]]) {
    ctx.strokeStyle = css(pass[0] > 2 ? [0.6, 0.72, 1.0] : [0.95, 0.97, 1.0], clamp(pass[1] * a));
    for (const s of segs) {
      ctx.lineWidth = Math.max(0.6, pass[0] * s[4]);
      ctx.beginPath(); ctx.moveTo(x0 + s[0] * sc, y0 + s[1] * sc); ctx.lineTo(x0 + s[2] * sc, y0 + s[3] * sc); ctx.stroke();
    }
  }
  ctx.restore();
}

// ---------------- hills ----------------
let HILLS = [];
function makeHills() {
  const layers = [
    { z: 900, base: -10, amp: 70, freq: 0.004, col: [0.06, 0.072, 0.098], fl: 0.34, seed: 1 },
    { z: 520, base: -6, amp: 40, freq: 0.007, col: [0.045, 0.054, 0.072], fl: 0.22, seed: 2 },
    { z: 260, base: -4, amp: 14, freq: 0.016, col: [0.03, 0.037, 0.05], fl: 0.12, seed: 3 },
  ];
  HILLS = layers.map(L => {
    const pts = [];
    const span = L.z * 1.6;
    for (let x = -span; x <= span; x += span / 160) {
      const y = L.base + L.amp * (0.6 * fbm1(x * L.freq, L.seed, 4) + 0.5) + 6 * fbm1(x * L.freq * 8, L.seed + 9, 2);
      pts.push([x, y]);
    }
    return Object.assign({ pts }, L);
  });
}
function drawHills(ctx) {
  for (const L of HILLS) {
    ctx.beginPath();
    let first = true;
    for (const [x, y] of L.pts) {
      const p = P(x, y, L.z); if (!p) continue;
      if (first) { ctx.moveTo(p[0], p[1]); first = false; } else ctx.lineTo(p[0], p[1]);
    }
    const pb = P(L.pts[L.pts.length - 1][0], -200, L.z), pa = P(L.pts[0][0], -200, L.z);
    ctx.lineTo(pb[0], pb[1]); ctx.lineTo(pa[0], pa[1]); ctx.closePath();
    ctx.fillStyle = css(add3(L.col, mul3(FLASH_COL, S.F * L.fl)));
    ctx.fill();
  }
}

// ---------------- trees ----------------
const TREE_PPM = 90; // sprite pixels per meter
function makeTree(seed, hM, opts = {}) {
  const r = rng(seed);
  const ppm = opts.ppm || TREE_PPM;
  const wM = hM * (opts.wide || 1.0);
  const c = mkCanvas(wM * ppm, hM * ppm * 1.02), g = c.getContext('2d');
  const ox = c.width / 2, oy = c.height;
  const trunkCol = opts.trunk || [0.018, 0.022, 0.028];
  const leafCols = opts.leaves || [[0.022, 0.032, 0.036], [0.03, 0.042, 0.045], [0.04, 0.054, 0.058]];
  const tips = [];
  g.lineCap = 'round';
  function br(x, y, ang, len, w, depth) {
    const x2 = x + Math.cos(ang) * len, y2 = y + Math.sin(ang) * len;
    // slight curve
    const mx = (x + x2) / 2 + (r() - 0.5) * len * 0.25, my = (y + y2) / 2 + (r() - 0.5) * len * 0.15;
    g.strokeStyle = css(trunkCol); g.lineWidth = w * ppm;
    g.beginPath(); g.moveTo(ox + x * ppm, oy - y * ppm); g.quadraticCurveTo(ox + mx * ppm, oy - my * ppm, ox + x2 * ppm, oy - y2 * ppm); g.stroke();
    if (depth <= 0 || len < 0.35) { tips.push([x2, y2, len]); return; }
    const nb = 2 + (r() < 0.45 ? 1 : 0);
    for (let i = 0; i < nb; i++) {
      const spread = (opts.spread || 0.55) * (0.6 + r() * 0.8);
      const a2 = ang + (i - (nb - 1) / 2) * spread + (r() - 0.5) * 0.3;
      br(x2, y2, lerp(a2, Math.PI / 2, 0.12), len * (0.68 + r() * 0.14), w * 0.62, depth - 1);
    }
  }
  br(0, 0, Math.PI / 2 + (r() - 0.5) * 0.1, hM * 0.32, hM * 0.035, opts.depth || 6);
  // leaf clusters
  const clusterR = opts.clusterR || 0.9;
  for (let pass = 0; pass < 3; pass++) {
    for (const [x, y, len] of tips) {
      const n = 7 + Math.floor(r() * 7);
      for (let i = 0; i < n; i++) {
        const a = r() * TAU, d = Math.sqrt(r()) * clusterR * (0.7 + len * 0.3);
        const bx = x + Math.cos(a) * d, by = y + Math.sin(a) * d * 0.8 + pass * 0.1;
        const rad = (0.18 + r() * 0.3) * clusterR;
        const col = leafCols[pass];
        g.fillStyle = css(col, pass === 2 ? 0.55 : 0.92);
        if (pass === 2 && by < y) continue; // highlights only on upper parts
        g.beginPath();
        // ragged blob
        const k = 9;
        for (let j = 0; j <= k; j++) {
          const aa = j / k * TAU, rr = rad * (0.7 + r() * 0.5);
          const px = ox + (bx + Math.cos(aa) * rr) * ppm, py = oy - (by + Math.sin(aa) * rr) * ppm;
          if (j === 0) g.moveTo(px, py); else g.lineTo(px, py);
        }
        g.fill();
      }
    }
  }
  return { c, ppm, ox, oy, hM };
}
function makePine(seed, hM, opts = {}) {
  const r = rng(seed);
  const ppm = opts.ppm || TREE_PPM;
  const c = mkCanvas(hM * 0.55 * ppm, hM * ppm * 1.02), g = c.getContext('2d');
  const ox = c.width / 2, oy = c.height;
  g.fillStyle = css([0.016, 0.02, 0.024]);
  g.fillRect(ox - 0.12 * ppm, oy - hM * 0.95 * ppm, 0.24 * ppm, hM * 0.95 * ppm);
  const n = Math.floor(hM * 70);
  for (let i = 0; i < n; i++) {
    const u = Math.pow(r(), 0.8);            // height fraction
    const y = hM * (0.1 + u * 0.88);
    const maxW = hM * 0.24 * Math.pow(1 - u, 0.95) + 0.1;
    const xx = (r() * 2 - 1) * maxW * Math.sqrt(r());
    const rad = (0.18 + r() * 0.3) * (0.5 + 0.5 * (1 - u));
    g.fillStyle = css(mix3([0.015, 0.024, 0.026], [0.03, 0.042, 0.04], r() * (0.4 + 0.6 * u)));
    g.beginPath();
    const k = 7;
    for (let j = 0; j <= k; j++) {
      const aa = j / k * TAU, rr = rad * (0.55 + r() * 0.6);
      const px = ox + (xx + Math.cos(aa) * rr * 1.3) * ppm, py = oy - (y + Math.sin(aa) * rr * 0.55 - Math.abs(Math.cos(aa)) * rr * 0.35) * ppm;
      j ? g.lineTo(px, py) : g.moveTo(px, py);
    }
    g.fill();
  }
  return { c, ppm, ox, oy, hM };
}
let TREES = [], OAK = null;
function makeTrees() {
  const list = [];
  const r = rng(4242);
  // backdrop row behind house
  const spots = [
    [-22, 34, 13, 'd'], [-16, 30, 15, 'd'], [-11.5, 22, 12, 'd'], [-8, 27, 14, 'd'], [-3.5, 30, 15, 'd'], [1.5, 33, 16, 'd'],
    [6, 28, 13, 'd'], [9.5, 23, 11, 'p'], [12.5, 26, 14, 'p'], [15, 31, 15, 'd'], [19, 29, 13, 'p'], [24, 36, 15, 'd'],
    [-27, 40, 14, 'p'], [-6, 42, 14, 'd'], [4, 44, 15, 'd'], [29, 42, 14, 'd'], [-33, 45, 13, 'd'], [34, 47, 16, 'p'],
    [-13, 48, 15, 'd'], [12, 50, 14, 'd'],
  ];
  for (const [x, z, h, k] of spots) {
    const tr = k === 'p' ? makePine(Math.floor(r() * 1e6), h) : makeTree(Math.floor(r() * 1e6), h, { wide: 0.95, clusterR: 1.1 });
    list.push({ x, z, tr, phase: r() * TAU, sw: 0.5 + r() * 0.5 });
  }
  list.sort((a, b) => b.z - a.z);
  TREES = list;
  OAK = { x: -6.6, z: 2.0, tr: makeTree(777, 14, { wide: 1.25, clusterR: 1.25, spread: 0.7, ppm: 70, depth: 7 }), phase: 1.3, sw: 1.0 };
}
function drawTree(ctx, T) {
  const tr = T.tr;
  const p = P(T.x, 0, T.z); if (!p) return;
  const s = p[2] / tr.ppm;
  if (p[0] + tr.ox * s < -50 || p[0] - tr.ox * s > W + 50) return;
  const sway = (0.012 * Math.sin(S.t * 0.8 + T.phase) + 0.02 * S.gust * T.sw) * (CAM.mirror ? -1 : 1);
  ctx.save();
  if (CAM.mirror) ctx.setTransform(s, 0, -sway * s, -s, p[0], p[1]);
  else ctx.setTransform(s, 0, -sway * s, s, p[0], p[1]);
  ctx.drawImage(tr.c, -tr.ox, -tr.oy);
  if (S.F > 0.02) { // flash makes leaves slightly visible
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = clamp(S.F * 0.07);
    ctx.filter = 'brightness(4)';
    ctx.drawImage(tr.c, -tr.ox, -tr.oy);
    ctx.filter = 'none';
  }
  ctx.restore();
}

// ---------------- wind ----------------
function windAt(t) {
  const gust = clamp(0.5 + 0.7 * fbm1(t * 0.18, 71, 3));
  return gust;
}

// ---------------- rain (stateless wrapped volumes) ----------------
const RAIN_VOLS = [
  { dmin: 0.3, dmax: 2.6, dens: 2.6, seed: 11 },
  { dmin: 2.0, dmax: 7.5, dens: 1.8, seed: 12 },
  { dmin: 6.5, dmax: 19, dens: 0.6, seed: 13 },
  { dmin: 17, dmax: 46, dens: 0.13, seed: 14 },
  { dmin: 42, dmax: 120, dens: 0.018, seed: 15 },
];
const YCAM_MAX = 4.2;
RAIN_VOLS.forEach(V => {
  V.hw = 0.56 * V.dmax + 1.2;
  V.ylo = -0.05; V.yhi = YCAM_MAX + 0.32 * V.dmax + 2.5;
  V.n = Math.floor(V.dens * 2 * V.hw * (V.dmax - V.dmin) * (V.yhi - V.ylo));
});
const RAIN_V = 8.5, SHUTTER = 1 / 48;
const rmod = (a, m) => ((a % m) + m) % m;
// compute drops; returns array of {x,y,z, d}
function collectRain(t) {
  const out = [];
  const wo = S.windOff;
  for (const V of RAIN_VOLS) {
    const zr = V.dmax - V.dmin, xr = 2 * V.hw, yr = V.yhi - V.ylo;
    const zBase = CAM.z + V.dmin, xBase = CAM.x - V.hw;
    const fade = Math.min(1.2, zr * 0.25);
    for (let i = 0; i < V.n; i++) {
      const hx = h3(i, V.seed, 1), hz = h3(i, V.seed, 2), hy = h3(i, V.seed, 3), hv = h3(i, V.seed, 4);
      const v = RAIN_V * (0.85 + 0.3 * hv);
      const z = zBase + rmod(hz * zr * 7.31 - zBase, zr);
      const d = z - CAM.z;
      let w = sstep(V.dmin, V.dmin + fade, d) * (1 - sstep(V.dmax - fade, V.dmax, d));
      if (w <= 0.01) continue;
      const y = V.ylo + rmod(hy * yr * 3.7 - v * t, yr);
      const x = xBase + rmod(hx * xr * 5.13 + wo * (0.9 + 0.2 * hv) - xBase, xr);
      out.push({ x, y, z, v, w, i, vs: V.seed });
    }
  }
  return out;
}
// lamp visibility from a point in front of the porch (roof/floor occlusion), soft
function lampVis(x, y, z) {
  const L = S.lamp;
  if (z > HSE.wall) return 0;
  if (z > HSE.front) { // under the porch
    return (x > HSE.px0 && x < HSE.px1 && y > HSE.floorY && y < HSE.ceilY) ? 1 : 0;
  }
  const dz = HSE.front - z;
  const yTop = HSE.roofFrontY - 0.05 + (HSE.roofFrontY - 0.05 - L.y) / (L.z - HSE.front) * dz;
  const yBot = HSE.floorY + (HSE.floorY - L.y) / (L.z - HSE.front) * dz;
  const soft = 0.12 + dz * 0.06;
  // lateral extent of porch opening
  const kx = (L.z - z) / (L.z - HSE.front);
  const xa = L.x + (HSE.px0 - L.x) * kx, xb = L.x + (HSE.px1 - L.x) * kx;
  return sstep(yBot - soft, yBot + soft, y) * (1 - sstep(yTop - soft, yTop + soft, y)) * sstep(xa - 0.3, xa + 0.3, x) * (1 - sstep(xb - 0.3, xb + 0.3, x));
}
function dropLight(x, y, z) {
  // returns [r,g,b] radiance of a raindrop seen from camera
  const L = S.lamp;
  let col = mul3(AMB, 2.2);
  const vis = lampVis(x, y, z);
  if (vis > 0) {
    const dx = L.x - x, dy = L.y - y, dz = L.z - z;
    const d2 = dx * dx + dy * dy + dz * dz, d = Math.sqrt(d2);
    // forward scattering: light behind drop relative to camera
    const vx = x - CAM.x, vy = y - CAM.y, vz = z - CAM.z, vl = Math.hypot(vx, vy, vz);
    const cosg = (dx * vx + dy * vy + dz * vz) / (d * vl);
    const fs = 0.22 + 7.0 * Math.pow(Math.max(0, cosg), 8) + 0.9 * Math.pow(Math.max(0, cosg), 2);
    col = add3(col, mul3(LAMP_COL, vis * L.I * fs / (d2 + 0.3) * 0.55));
  }
  // window glows (weak)
  if (z < HSE.wall && z > 6) {
    for (const wl of WIN_LIGHTS) {
      const dx = wl[0] - x, dy = wl[1] - y, dz = HSE.wall - z;
      const d2 = dx * dx + dy * dy + dz * dz;
      col = add3(col, mul3(WIN_COL, wl[2] * 0.25 / (d2 + 1)));
    }
  }
  if (S.F > 0) col = add3(col, mul3(FLASH_COL, S.F * 0.55));
  return col;
}
function drawRainDrops(ctx, drops, zmin, zmax) {
  ctx.lineCap = 'round';
  const dtS = SHUTTER;
  const focusD = CAM.focus || 8, ap = CAM.aperture || 0.012;
  const wv = S.windV;
  for (const D of drops) {
    if (D.z < zmin || D.z >= zmax) continue;
    // occluded inside porch volume / house
    if (D.z > HSE.front - 0.05 && D.z < HSE.wall + 0.3 && D.x > HSE.px0 - 0.3 && D.x < HSE.px1 + 0.3 && D.y < HSE.roofBackY + 0.2) continue;
    const c0 = toCam(D.x, D.y, D.z);
    if (c0[2] < NEAR * 2) continue;
    const p0 = projC(c0);
    if (p0[0] < -60 || p0[0] > W + 60 || p0[1] < -200 || p0[1] > H + 60) continue;
    const c1 = toCam(D.x - wv * dtS * 0.6, D.y + D.v * dtS, D.z);
    if (c1[2] < NEAR) continue;
    const p1 = projC(c1);
    const s = p0[2];
    const wpx = 0.0016 * s;
    const coc = ap * Math.abs(1 / c0[2] - 1 / focusD) * CAM.f;
    const lw = Math.max(wpx, Math.min(coc, 5), 0.7);
    let alpha = Math.min(1, wpx / lw) * Math.min(1, wpx * 1.6 + 0.12) * D.w;
    // streak length affects per-pixel brightness
    const col = dropLight(D.x, D.y, D.z);
    const lum = col[0] * 0.3 + col[1] * 0.55 + col[2] * 0.15;
    alpha *= Math.min(1, 0.35 + lum * 1.6) * S.rainK;
    if (alpha < 0.012) continue;
    const norm = Math.max(col[0], col[1], col[2], 0.001);
    const cc = mul3(col, Math.min(1.0 / norm, 2.2));
    ctx.strokeStyle = css(cc, clamp(alpha * Math.min(1, norm * 1.6 + 0.25)));
    ctx.lineWidth = lw;
    ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.stroke();
  }
}

// ---------------- rain sheets: dense screen-space streak layers ----------------
let RAIN_TEX = [], RS = null;
function makeRainTex(seed, w, h, n, lenMin, lenMax, width) {
  const c = mkCanvas(w, h), g = c.getContext('2d');
  const r = rng(seed);
  g.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const x = r() * w, y = r() * h, len = lerp(lenMin, lenMax, r()), a = 0.2 + 0.8 * r() * r();
    const grd = g.createLinearGradient(0, y, 0, y + len);
    g.strokeStyle = `rgba(255,255,255,${a.toFixed(3)})`; g.lineWidth = width * (0.6 + 0.8 * r());
    for (const dy of [0, -h, h]) { g.beginPath(); g.moveTo(x, y + dy); g.lineTo(x, y + dy + len); g.stroke(); }
  }
  return c;
}
function setupRainSheets() {
  RS = mkCanvas(W, H);
  RAIN_TEX = [
    { tex: makeRainTex(301, 512, 512, 900, 18, 34, 1.0), speed: 1700, scale: 1.0, alpha: 0.55 },
    { tex: makeRainTex(302, 512, 512, 260, 40, 70, 1.6), speed: 3300, scale: 1.6, alpha: 0.45 },
    { tex: makeRainTex(303, 512, 512, 50, 70, 120, 2.6), speed: 6200, scale: 2.4, alpha: 0.32 },
  ];
}
function drawRainSheets(ctx, k) {
  if (k <= 0.01) return;
  const g = RS.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.clearRect(0, 0, W, H);
  const shear = -0.07 - 0.04 * S.gust;
  for (const L of RAIN_TEX) {
    const tw = L.tex.width * L.scale, th = L.tex.height * L.scale;
    const oy = (S.t * L.speed) % th, ox = (S.t * L.speed * -shear) % tw;
    g.globalAlpha = L.alpha;
    g.setTransform(1, 0, shear, 1, 0, 0);
    for (let y = -th + oy; y < H + th; y += th)
      for (let x = -tw * 2 + ox; x < W + tw * 2; x += tw) g.drawImage(L.tex, x, y, tw, th);
  }
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1;
  // light it: ambient + lamp proximity + flash
  g.globalCompositeOperation = 'source-in';
  const Lm = S.lamp;
  const pl = P(Lm.x, Lm.y - 0.4, Lm.z - 1.0);
  const amb = add3(mul3([0.16, 0.19, 0.25], 0.5), mul3(FLASH_COL, Math.min(1.4, S.F) * 0.7));
  if (pl) {
    const R = 4.2 * pl[2];
    const grd = g.createRadialGradient(pl[0], pl[1], 0, pl[0], pl[1], R);
    const I = Lm.I / 2.2;
    grd.addColorStop(0, css(add3(amb, mul3(LAMP_COL, 0.75 * I))));
    grd.addColorStop(0.3, css(add3(amb, mul3(LAMP_COL, 0.28 * I))));
    grd.addColorStop(1, css(amb));
    g.fillStyle = grd;
  } else g.fillStyle = css(amb);
  g.fillRect(0, 0, W, H);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = clamp(k);
  ctx.drawImage(RS, 0, 0);
  ctx.restore();
}
