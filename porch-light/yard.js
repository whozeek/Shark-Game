// ---------- yard: ground, path, puddles, beds, bushes, fence, drips, splashes ----------
'use strict';
const GROUND_COL = [0.05, 0.068, 0.055];
const STONE_COL = [0.25, 0.25, 0.26];
let STONES = [], PUDDLES = [], BUSHES = [], SURF = null;
const SURF_RES = 0.05, SURF_X0 = -8, SURF_Z0 = -4, SURF_NX = 320, SURF_NZ = 340;

function blobPoly(cx, cz, rx, rz, seed, n = 14, rough = 0.25) {
  const r = rng(seed), pts = [];
  const ph = r() * TAU;
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU;
    const k = 1 + rough * (Math.sin(a * 2 + ph) * 0.5 + (r() - 0.5));
    pts.push([cx + Math.cos(a) * rx * k, cz + Math.sin(a) * rz * k]);
  }
  return pts;
}
function pathCenter(z) { return -1.5 + 0.35 * Math.sin((12.3 - z) * 0.33) * sstep(12.3, 9, z); }
function makeYard() {
  const r = rng(99);
  // flagstones
  for (let z = 12.15; z > -3; z -= 0.52 + r() * 0.08) {
    const cx = pathCenter(z);
    const two = r() < 0.75;
    const parts = two ? [[-0.25, 0.24], [0.26, 0.24]] : [[0, 0.46]];
    for (const [ox, rx] of parts) {
      STONES.push(blobPoly(cx + ox + (r() - 0.5) * 0.05, z - 0.22, rx * (0.92 + r() * 0.12), 0.22 + r() * 0.03, Math.floor(r() * 1e6), 10, 0.16));
    }
  }
  PUDDLES = [
    blobPoly(-0.1, 9.95, 1.25, 1.05, 31, 22, 0.22),
    blobPoly(-1.55, 11.3, 0.55, 0.4, 37, 16, 0.3),
    blobPoly(0.9, 9.4, 0.7, 0.35, 32, 16, 0.3),
    blobPoly(-1.8, 7.0, 0.55, 0.3, 33, 14, 0.3),
    blobPoly(-3.2, 9.9, 0.5, 0.28, 34, 14, 0.35),
    blobPoly(2.6, 11.2, 0.6, 0.3, 35, 14, 0.35),
    blobPoly(-0.9, 3.5, 0.6, 0.35, 36, 14, 0.3),
  ];
  // surface lookup: 0 grass, 1 stone, 2 puddle, 3 bed soil
  SURF = new Uint8Array(SURF_NX * SURF_NZ);
  const cv = mkCanvas(SURF_NX, SURF_NZ), g = cv.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, SURF_NX, SURF_NZ);
  const tp = (pts, col) => { g.fillStyle = col; g.beginPath(); pts.forEach((p, i) => { const X = (p[0] - SURF_X0) / SURF_RES, Z = (p[1] - SURF_Z0) / SURF_RES; i ? g.lineTo(X, Z) : g.moveTo(X, Z); }); g.closePath(); g.fill(); };
  for (const s of STONES) tp(s, 'rgb(1,0,0)');
  for (const p of PUDDLES) tp(p, 'rgb(2,0,0)');
  tp([[HSE.px0, 12.15], [HSE.stepX0 - 0.05, 12.15], [HSE.stepX0 - 0.05, 12.95], [HSE.px0, 12.95]], 'rgb(3,0,0)');
  tp([[HSE.stepX1 + 0.05, 12.15], [HSE.px1, 12.15], [HSE.px1, 12.95], [HSE.stepX1 + 0.05, 12.95]], 'rgb(3,0,0)');
  const d = g.getImageData(0, 0, SURF_NX, SURF_NZ).data;
  for (let i = 0; i < SURF_NX * SURF_NZ; i++) SURF[i] = d[i * 4];
  // bushes
  const bx = [[-5.25, 0.62], [-4.35, 0.75], [-3.35, 0.68], [-0.2, 0.55], [0.75, 0.5], [1.75, 0.48], [2.85, 0.6], [3.9, 0.7], [4.95, 0.66]];
  BUSHES = bx.map(([x, h], i) => ({ x, z: 12.55 + (r() - 0.5) * 0.12, h, spr: makeBush(1000 + i, h, i % 3 === 1) }));
}
function surfAt(x, z) {
  const i = Math.floor((x - SURF_X0) / SURF_RES), j = Math.floor((z - SURF_Z0) / SURF_RES);
  if (i < 0 || j < 0 || i >= SURF_NX || j >= SURF_NZ) return 0;
  return SURF[j * SURF_NX + i];
}
function groundPolyPath(ctx, pts2, y = 0) { return polyPath(ctx, pts2.map(p => [p[0], y, p[1]])); }

function drawGroundBase(ctx) {
  const hy = horizonY();
  const pts = [[-400, 0, CAM.z - 1], [400, 0, CAM.z - 1], [400, 0, 260], [-400, 0, 260]];
  if (!polyPath(ctx, pts)) return;
  const g = ctx.createLinearGradient(0, hy, 0, H);
  const fl = S.F;
  g.addColorStop(0, css(add3([0.07, 0.08, 0.095], mul3(FLASH_COL, fl * 0.2))));
  g.addColorStop(0.08, css(add3([0.04, 0.05, 0.052], mul3(FLASH_COL, fl * 0.12))));
  g.addColorStop(1, css(add3([0.03, 0.04, 0.036], mul3(FLASH_COL, fl * 0.1))));
  ctx.fillStyle = g; ctx.fill();
}
function drawYard(ctx, LT, REFL, reflOK) {
  const L = S.lamp;
  // grass texture: subtle noise strokes near camera
  // lamp pool on ground (through porch opening) with post shadow wedges
  const lt = LT.getContext('2d');
  lt.setTransform(1, 0, 0, 1, 0, 0); lt.clearRect(0, 0, LT.width, LT.height);
  lt.globalCompositeOperation = 'source-over';
  const h = L.y;
  lightPoolH(lt, L.x, 0, L.z, 11, r => L.I * h / Math.pow(h * h + r * r, 1.5) * 1.0, LAMP_COL, 40);
  // window light lobes through porch onto ground
  for (const wl of WIN_LIGHTS) lightPoolH(lt, wl[0] * 1.1, 0, 11.6, 2.6, r => wl[2] * 0.035 / (0.5 + r * r * 0.4), WIN_COL, 10);
  lt.globalCompositeOperation = 'destination-out';
  lt.fillStyle = 'rgba(0,0,0,1)';
  lt.filter = 'blur(6px)';
  // floor-edge shadow band (just in front of porch)
  const zEdge = HSE.front - (HSE.front - L.z) * 0 - (L.z - HSE.front) * HSE.floorY / (L.y - HSE.floorY);
  polyPath(lt, [[-30, 0, zEdge], [30, 0, zEdge], [30, 0, 14], [-30, 0, 14]]); lt.fill();
  // post shadows
  for (const px of POSTS) {
    const zp = HSE.front + 0.15, w = 0.08;
    const ext = (xx) => { const k = (L.z - (-8)) / (L.z - zp); return L.x + (xx - L.x) * k; };
    polyPath(lt, [[px - w, 0, zp], [px + w, 0, zp], [ext(px + w), 0, -8], [ext(px - w), 0, -8]]); lt.fill();
  }
  // man/chair shadow on ground is negligible; dog none
  lt.filter = 'none';
  lt.globalCompositeOperation = 'source-over';
  // ground pool onto grass (albedo low)
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = 0.1; ctx.drawImage(LT, 0, 0);
  ctx.restore();

  // flower beds soil
  for (const bed of [[HSE.px0, HSE.stepX0 - 0.05], [HSE.stepX1 + 0.05, HSE.px1]]) {
    groundPolyPath(ctx, [[bed[0], 12.15], [bed[1], 12.15], [bed[1], 12.95], [bed[0], 12.95]], 0.01);
    ctx.fillStyle = css(add3([0.028, 0.022, 0.02], mul3(FLASH_COL, S.F * 0.08))); ctx.fill();
  }
  // stones
  for (const s of STONES) {
    if (!groundPolyPath(ctx, s, 0.004)) continue;
    const c = s[0];
    ctx.fillStyle = css(add3(mul3(STONE_COL, 0.16), mul3(FLASH_COL, S.F * 0.12)));
    ctx.fill();
  }
  // lit stones & beds (light layer clipped to stones)
  ctx.save();
  ctx.beginPath();
  for (const s of STONES) {
    const pts = s.map(p => [p[0], 0.004, p[1]]);
    polyPath(ctx, pts, false);
  }
  ctx.clip();
  ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.3; ctx.drawImage(LT, 0, 0);
  ctx.globalAlpha = 1;
  // wet specular: mirrored lamp glow, vertically stretched
  wetSheen(ctx, 0.55);
  ctx.restore();

  // puddles
  for (const pd of PUDDLES) {
    const pts = pd.map(p => [p[0], 0.006, p[1]]);
    if (!polyPath(ctx, pts)) continue;
    ctx.save();
    ctx.clip();
    // base: sky reflection (dark)
    ctx.fillStyle = css(add3([0.03, 0.04, 0.055], mul3(FLASH_COL, S.F * 0.5)));
    ctx.fillRect(0, 0, W, H);
    if (reflOK && REFL) {
      // screen bbox of puddle
      let y0 = H, y1 = 0;
      for (const q of pd) { const pp = P(q[0], 0, q[1]); if (pp) { y0 = Math.min(y0, pp[1]); y1 = Math.max(y1, pp[1]); } }
      y0 = Math.max(0, Math.floor(y0) - 4); y1 = Math.min(H, Math.ceil(y1) + 4);
      ctx.globalAlpha = 0.9;
      const sh = 5;
      for (let y = y0; y < y1; y += sh) {
        const k = 0.6 + 1.4 * (y / H);
        const dx = k * 2.2 * (2.2 * Math.sin(y * 0.045 + S.t * 2.3) + 1.4 * Math.sin(y * 0.13 - S.t * 3.1) + 1.6 * n1(y * 0.03 + S.t * 1.5, 77));
        ctx.drawImage(REFL, 0, y, W, sh, dx, y, W, sh);
      }
      ctx.globalAlpha = 1;
      // muddy water tint, stronger near camera (less fresnel reflection)
      const gw = ctx.createLinearGradient(0, y0, 0, y1);
      gw.addColorStop(0, 'rgba(8,12,16,0.05)'); gw.addColorStop(1, 'rgba(8,12,16,0.35)');
      ctx.fillStyle = gw; ctx.fillRect(0, y0, W, y1 - y0);
    } else {
      wetSheen(ctx, 1.0);
      for (const wl of WIN_LIGHTS) {
        const pm = P(wl[0], -wl[1], HSE.wall); if (!pm) continue;
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(pm[0], pm[1]); ctx.scale(0.6, 1.6);
        const R = 0.9 * pm[2];
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, R);
        g.addColorStop(0, css(mul3(WIN_COL, 0.35 * wl[2]))); g.addColorStop(1, css(WIN_COL, 0));
        ctx.fillStyle = g; ctx.fillRect(-R, -R, 2 * R, 2 * R); ctx.restore();
      }
    }
    // edge darkening (mud rim)
    ctx.restore();
    if (polyPath(ctx, pts)) {
      const pp = P(pd[0][0], 0, pd[0][1]);
      ctx.strokeStyle = 'rgba(8,8,6,0.55)'; ctx.lineWidth = Math.max(1, 0.03 * (pp ? pp[2] : 10)); ctx.stroke();
    }
  }
}
function wetSheen(ctx, k) {
  const L = S.lamp;
  const pm = P(L.x, -L.y, L.z);
  if (!pm) return;
  // visibility: reflected ray must pass the porch opening -> approx by lampVis at reflection point
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.translate(pm[0], pm[1]); ctx.scale(0.42, 1.9);
  const R = 2.6 * pm[2];
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, R);
  g.addColorStop(0, css(mul3(LAMP_COL, 0.75 * k))); g.addColorStop(0.15, css(mul3(LAMP_COL, 0.35 * k)));
  g.addColorStop(0.5, css(mul3(LAMP_COL, 0.08 * k))); g.addColorStop(1, css(LAMP_COL, 0));
  ctx.fillStyle = g; ctx.fillRect(-R, -R, 2 * R, 2 * R);
  ctx.restore();
}

// ---------- bushes ----------
function makeBush(seed, hM, flowers) {
  const r = rng(seed), ppm = 260;
  const wM = hM * 2.0;
  const c = mkCanvas(wM * ppm, hM * 1.15 * ppm), g = c.getContext('2d');
  const rim = mkCanvas(c.width, c.height), gr = rim.getContext('2d');
  const ox = c.width / 2, oy = c.height;
  const blobs = [];
  // dark core mass
  g.fillStyle = css([0.018, 0.03, 0.024]);
  g.beginPath(); g.ellipse(ox, oy, wM * 0.44 * ppm, hM * 0.85 * ppm, 0, Math.PI, TAU); g.fill();
  for (let i = 0; i < 900; i++) {
    const a = r() * Math.PI, d = Math.pow(r(), 0.35);
    const bx = Math.cos(a) * d * wM * 0.47, by = Math.sin(a) * d * hM * 0.97 + 0.01;
    blobs.push([bx, by, (0.014 + r() * 0.026), r() * TAU, r()]);
  }
  blobs.sort((a, b) => a[1] - b[1]);
  for (const [bx, by, rad, ang, cv] of blobs) {
    const v = 0.5 + 0.5 * (by / hM);
    g.fillStyle = css(mul3(mix3([0.03, 0.055, 0.04], [0.05, 0.075, 0.045], cv), v));
    g.beginPath(); g.ellipse(ox + bx * ppm, oy - by * ppm, rad * ppm, rad * 0.5 * ppm, ang, 0, TAU); g.fill();
    if (cv > 0.45) {
      gr.fillStyle = `rgba(255,255,255,${(0.25 + 0.5 * (by / hM)).toFixed(2)})`;
      gr.beginPath(); gr.ellipse(ox + bx * ppm, oy - (by + rad * 0.2) * ppm, rad * 0.7 * ppm, rad * 0.25 * ppm, ang, 0, TAU); gr.fill();
    }
  }
  if (flowers) {
    for (let i = 0; i < 7; i++) {
      const bx = (r() - 0.5) * wM * 0.7, by = hM * (0.55 + r() * 0.4) * (1 - Math.abs(bx) / wM);
      const rad = 0.06 + r() * 0.035;
      for (let k = 0; k < 40; k++) {
        const a = r() * TAU, d = Math.sqrt(r()) * rad;
        g.fillStyle = css(mix3([0.06, 0.065, 0.09], [0.09, 0.085, 0.11], r()), 0.9);
        g.beginPath(); g.arc(ox + (bx + Math.cos(a) * d) * ppm, oy - (by + Math.sin(a) * d) * ppm, (0.006 + r() * 0.008) * ppm, 0, TAU); g.fill();
        gr.fillStyle = 'rgba(255,255,255,0.75)';
        if (Math.sin(a) > 0) { gr.beginPath(); gr.arc(ox + (bx + Math.cos(a) * d) * ppm, oy - (by + Math.sin(a) * d) * ppm, 0.012 * ppm, 0, TAU); gr.fill(); }
      }
    }
  }
  // restrict rim to bush mask
  gr.globalCompositeOperation = 'destination-in'; gr.drawImage(c, 0, 0);
  return { c, rim, ppm, ox, oy };
}
function drawBush(ctx, B) {
  const p = P(B.x, 0, B.z); if (!p) return;
  const sp = B.spr, s = p[2] / sp.ppm;
  if (p[0] + sp.ox * s < -20 || p[0] - sp.ox * s > W + 20) return;
  const sway = 0.02 * Math.sin(S.t * 1.7 + B.x * 3) * (0.5 + S.gust);
  ctx.save();
  ctx.setTransform(s, 0, -sway * s, CAM.mirror ? -s : s, p[0], p[1]);
  ctx.drawImage(sp.c, -sp.ox, -sp.oy);
  // lamp rim (top-lit) and flash
  const lit = lampIrr(B.x, B.h, B.z, 0, 1, -0.5) * lampVis(B.x, B.h + 0.05, B.z - 0.2) + 0.03;
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = clamp(lit * 0.55 + S.F * 0.25);
  ctx.drawImage(tintCanvasCached(sp, lit), -sp.ox, -sp.oy);
  ctx.restore();
}
function tintCanvasCached(sp, lit) {
  if (!sp.rimWarm) sp.rimWarm = tintCanvas(sp.rim, [1.0, 0.7, 0.42]);
  return sp.rimWarm;
}

// ---------- fence ----------
function drawFence(ctx) {
  const z = 0.5, hP = 0.95, pw = 0.085, gap = 0.055;
  const col = add3(mul3([0.75, 0.75, 0.72], 0.075), mul3(FLASH_COL, S.F * 0.55));
  const colDark = mul3(col, 0.7);
  const x0 = CAM.x - 40, x1 = CAM.x + 40;
  // rails
  for (const yr of [0.22, 0.72]) {
    const pts = [[x0, yr, z + 0.03], [-2.05, yr, z + 0.03], [-2.05, yr + 0.07, z + 0.03], [x0, yr + 0.07, z + 0.03]];
    fillPoly(ctx, pts, css(colDark));
    fillPoly(ctx, [[-0.95, yr, z + 0.03], [x1, yr, z + 0.03], [x1, yr + 0.07, z + 0.03], [-0.95, yr + 0.07, z + 0.03]], css(colDark));
  }
  ctx.fillStyle = css(col);
  ctx.beginPath();
  for (let x = Math.floor(x0 / (pw + gap)) * (pw + gap); x < x1; x += pw + gap) {
    if (x > -2.05 && x < -0.95) continue;
    const hh = hP + 0.03 * Math.sin(x * 7.1);
    polyPath(ctx, [[x, 0, z], [x + pw, 0, z], [x + pw, hh - 0.06, z], [x + pw / 2, hh, z], [x, hh - 0.06, z]], false);
  }
  ctx.fill();
  // posts
  for (const px of [-2.12, -0.88, -4.5, 1.5, 4.0, -7, 6.5, -9.5, 9]) {
    fillPoly(ctx, [[px - 0.06, 0, z - 0.02], [px + 0.06, 0, z - 0.02], [px + 0.06, hP + 0.1, z - 0.02], [px - 0.06, hP + 0.1, z - 0.02]], css(mul3(col, 1.05)));
  }
}

// ---------- roof-edge drips ----------
let DRIP_SRC = [];
function makeDrips() {
  const r = rng(555);
  for (let x = HSE.px0 - 0.1; x < HSE.px1 + 0.1; x += 0.045 + r() * 0.09) {
    const stream = r() < 0.16;
    DRIP_SRC.push({ x, period: stream ? 0.035 + r() * 0.03 : 0.12 + r() * 0.45, phase: r() * 10, stream, k: DRIP_SRC.length });
  }
}
const G = 9.8;
function dripTarget(x) { // y where drip lands
  if (x > HSE.stepX0 - 0.03 && x < HSE.stepX1 + 0.03) return HSE.floorY - 0.2067;
  return 0.35 + 0.25 * h1(Math.floor(x * 20)); // bush tops / soil
}
function forEachDrip(t, fn) {
  const y0 = HSE.roofFrontY - 0.01, z = HSE.front - 0.04;
  for (const s of DRIP_SRC) {
    const yt = dripTarget(s.x);
    const T = Math.sqrt(2 * (y0 - yt) / G);
    const kMax = Math.floor((t + s.phase) / s.period), kMin = Math.floor((t + s.phase - T - 0.5) / s.period);
    for (let k = kMin; k <= kMax; k++) {
      const tk = k * s.period - s.phase + (h2(s.k, k) - 0.5) * s.period * 0.5;
      const age = t - tk;
      fn(s, k, age, T, y0, yt, z);
    }
  }
}
function drawDrips(ctx, t) {
  const focusD = CAM.focus || 8, ap = CAM.aperture || 0.012;
  ctx.lineCap = 'round';
  forEachDrip(t, (s, k, age, T, y0, yt, z) => {
    if (age < 0) return;
    const x = s.x + (h2(s.k, k + 99) - 0.5) * 0.015;
    if (age < T) {
      const a0 = Math.max(0, age - SHUTTER);
      const yA = y0 - 0.5 * G * age * age, yB = y0 - 0.5 * G * a0 * a0;
      const c0 = toCam(x, yA, z); if (c0[2] < NEAR * 2) return;
      const pA = projC(c0), pB = projC(toCam(x, yB + 0.012, z));
      if (pA[0] < -100 || pA[0] > W + 100) return;
      const wpx = (s.stream ? 0.0035 : 0.0045) * pA[2];
      const lw = Math.max(wpx, 0.8);
      const col = dropLight(x, yA, z);
      const nrm = Math.max(col[0], col[1], col[2], 0.001);
      let alpha = Math.min(1, wpx / lw) * clamp(nrm * 1.1 + 0.05) * (s.stream ? 0.75 : 0.95) * (0.6 + 0.4 * h2(s.k, k + 5));
      ctx.strokeStyle = css(mul3(col, 1 / nrm), clamp(alpha));
      ctx.lineWidth = lw;
      ctx.beginPath(); ctx.moveTo(pA[0], pA[1]); ctx.lineTo(pB[0], pB[1]); ctx.stroke();
    } else if (age < T + 0.3) {
      // splash crown at landing
      splashCrown(ctx, x, yt, z - 0.02, age - T, s.k * 1000 + k, 1.0);
    }
  });
  // hanging beads at the edge
  for (const s of DRIP_SRC) {
    if (s.stream) continue;
    const ph = fract((t + s.phase) / s.period);
    const p = P(s.x, HSE.roofFrontY - 0.012 - ph * 0.006, HSE.front - 0.04); if (!p) continue;
    const rr = Math.max(0.9, 0.003 * p[2] * (0.5 + ph));
    const col = dropLight(s.x, HSE.roofFrontY - 0.02, HSE.front - 0.04);
    ctx.fillStyle = css(mul3(col, 1.6), clamp(0.8 * Math.min(1, 0.003 * p[2] / rr)));
    ctx.beginPath(); ctx.arc(p[0], p[1], rr, 0, TAU); ctx.fill();
  }
}
function splashCrown(ctx, x, y, z, age, seed, k) {
  const life = 0.28;
  if (age > life) return;
  const u = age / life;
  const n = 5;
  const p0 = P(x, y, z); if (!p0) return;
  if (p0[0] < -20 || p0[0] > W + 20 || p0[1] < -20 || p0[1] > H + 20) return;
  const col = dropLight(x, y + 0.05, z);
  const nrm = Math.max(col[0], col[1], col[2], 0.001);
  ctx.fillStyle = css(mul3(col, 1 / nrm), clamp((1 - u) * clamp(nrm * 1.5 + 0.1) * k));
  for (let i = 0; i < n; i++) {
    const a = h2(seed, i) * TAU, sp = 0.3 + 0.5 * h2(seed, i + 9), up = 0.6 + 0.9 * h2(seed, i + 19);
    const dx = Math.cos(a) * sp * age, dz = Math.sin(a) * sp * age * 0.6;
    const dy = up * age - 0.5 * G * age * age;
    if (dy < -0.01) continue;
    const p = P(x + dx, y + dy, z + dz); if (!p) continue;
    const rr = Math.max(0.6, 0.0022 * p[2]);
    ctx.beginPath(); ctx.arc(p[0], p[1], rr, 0, TAU); ctx.fill();
  }
}

// ---------- ground splashes & ripples (stateless grid) ----------
function drawGroundHits(ctx, t, onlyPuddles) {
  const cell = 0.3, rate = 2.2; // events per cell per second
  const zA = Math.max(CAM.z + 0.4, -3.5), zB = Math.min(CAM.z + 16, 12.3);
  const xA = CAM.x - 7, xB = CAM.x + 7;
  ctx.lineWidth = 1;
  for (let j = Math.floor(zA / cell); j <= Math.floor(zB / cell); j++) {
    const d = j * cell - CAM.z;
    for (let i = Math.floor(xA / cell); i <= Math.floor(xB / cell); i++) {
      const kNow = Math.floor(t * rate);
      for (let k = kNow - 2; k <= kNow; k++) {
        const tk = (k + h3(i, j, k)) / rate;
        const age = t - tk;
        if (age < 0 || age > 0.8) continue;
        const x = (i + h3(i, j, k + 7)) * cell, z = (j + h3(i, j, k + 13)) * cell;
        const sf = surfAt(x, z);
        if (onlyPuddles && sf !== 2) continue;
        if (sf === 2) {
          // ripple ring
          if (age > 0.75) continue;
          const p = P(x, 0.008, z); if (!p) continue;
          if (p[0] < -30 || p[0] > W + 30 || p[1] < -30 || p[1] > H + 30) continue;
          const u = age / 0.75;
          const elev = Math.max(0.05, (CAM.y) / Math.hypot(CAM.y, p[3]));
          const col = add3(mul3(dropLight(x, 0.6, z), 1.4), [0.2, 0.22, 0.26]);
          ctx.lineWidth = Math.max(0.8, 0.003 * p[2]);
          for (const [rk, ak, dl] of [[1, 0.5, 0], [0.62, 0.35, 0.08]]) {
            if (age < dl) continue;
            const r = (0.006 + 0.075 * Math.sqrt(age - dl)) * rk * p[2];
            ctx.strokeStyle = css(mul3(col, 1.5), ak * Math.pow(1 - u, 1.6));
            ctx.beginPath(); ctx.ellipse(p[0], p[1], r, r * elev, 0, 0, TAU); ctx.stroke();
          }
          if (age < 0.12) splashCrown(ctx, x, 0.01, z, age, i * 7919 + j * 104729 + k, 0.8);
        } else if (sf === 1 || sf === 3) {
          if (age < 0.28) splashCrown(ctx, x, 0.01, z, age, i * 7919 + j * 104729 + k, sf === 1 ? 0.8 : 0.4);
        } else {
          if (age < 0.2 && h3(i, j, k + 3) < 0.35) splashCrown(ctx, x, 0.05, z, age, i * 7919 + j * 104729 + k, 0.35);
        }
      }
    }
  }
  // splashes on step treads
  const tr = [[HSE.floorY - 0.2067, HSE.front - 0.28, HSE.front - 0.02], [HSE.floorY - 0.4133, HSE.front - 0.56, HSE.front - 0.28]];
  for (let q = 0; q < 2; q++) {
    for (let k = Math.floor(t * 14) - 4; k <= Math.floor(t * 14); k++) {
      const tk = (k + h3(q, 77, k)) / 14, age = t - tk;
      if (age < 0 || age > 0.28) continue;
      const x = lerp(HSE.stepX0, HSE.stepX1, h3(q, 78, k)), z = lerp(tr[q][1], tr[q][2], h3(q, 79, k));
      if (z > HSE.front - 0.3 && q === 0 && h3(q, 80, k) < 0.6) continue; // under roof edge less rain
      splashCrown(ctx, x, tr[q][0], z, age, q * 31337 + k, 0.9);
    }
  }
}
