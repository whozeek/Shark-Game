// ---------- house & porch ----------
'use strict';
const HSE = {
  wall: 16.0, front: 12.95, floorY: 0.62, ceilY: 3.0, roofFrontY: 3.26, roofBackY: 3.74,
  px0: -5.7, px1: 5.7, hx0: -6.2, hx1: 6.2, eaveY: 4.45, ridgeY: 7.8, ridgeZ: 20.8, eaveZ: 15.5, backZ: 25.6,
  stepX0: -2.3, stepX1: -0.7,
};
const POSTS = [-5.45, -2.45, -0.55, 2.6, 5.45];
const WIN_L = { x0: -4.65, x1: -3.35, y0: 1.25, y1: 2.65 };
const WIN_R = { x0: 3.45, x1: 4.75, y0: 1.25, y1: 2.65 };
const DOOR = { x0: -2.0, x1: -1.0, y0: 0.62, y1: 2.72 };
// [x, y, intensity] approximate light emitters on wall plane
const WIN_LIGHTS = [[-4.0, 1.95, 0.9], [4.1, 1.95, 1.0], [-1.5, 1.7, 0.75]];

const SIDING = [0.80, 0.77, 0.69];
const TRIM = [0.86, 0.85, 0.80];

function lampIrr(x, y, z, nx, ny, nz) {
  const L = S.lamp;
  const dx = L.x - x, dy = L.y - y, dz = L.z - z;
  const d2 = dx * dx + dy * dy + dz * dz, d = Math.sqrt(d2);
  const c = Math.max(0, (dx * nx + dy * ny + dz * nz) / d);
  return L.I * c / (d2 + 0.04);
}
function shade(albedo, irrLamp, flashK = 0.5, ambK = 1) {
  return add3(add3(tint3(albedo, mul3(AMB, ambK)), tint3(albedo, mul3(LAMP_COL, irrLamp))), tint3(albedo, mul3(FLASH_COL, S.F * flashK)));
}

// additive light pool on a horizontal plane (y), rings = projected circles
let POOLC = null;
function lightPoolH(ctx, cx, y, cz, rMax, irrFn, col, n = 36) {
  if (!POOLC) POOLC = mkCanvas(W, H);
  const pc = P(cx, y, cz);
  const tgt = ctx;
  ctx = POOLC.getContext('2d');
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'source-over'; ctx.clearRect(0, 0, W, H);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  let prev = 0;
  for (let k = n; k >= 1; k--) {
    const r = rMax * Math.pow(k / n, 1.6);
    const v = irrFn(r);
    const dv = v - prev; prev = v;
    if (dv <= 0.0005) continue;
    const pts = [];
    for (let j = 0; j < 40; j++) { const a = j / 40 * TAU; pts.push([cx + Math.cos(a) * r, y, cz + Math.sin(a) * r]); }
    if (polyPath(ctx, pts)) { ctx.fillStyle = css(mul3(col, dv)); ctx.fill(); }
  }
  ctx.restore();
  const sp = pc ? Math.min(40, Math.max(1, rMax / n * pc[2] * 0.9)) : 4;
  tgt.save(); tgt.setTransform(1, 0, 0, 1, 0, 0); tgt.globalCompositeOperation = 'lighter';
  tgt.filter = `blur(${sp.toFixed(1)}px)`; tgt.drawImage(POOLC, 0, 0); tgt.restore();
}
// radial light on a vertical plane facing camera (z const) -> exact radial gradient
function lightPoolV(ctx, cx, cy, z, rMax, irrFn, col, steps = 14) {
  const p = P(cx, cy, z); if (!p) return;
  const R = rMax * p[2];
  const g = ctx.createRadialGradient(p[0], p[1], 0, p[0], p[1], R);
  const base = irrFn(rMax);
  for (let i = 0; i <= steps; i++) {
    const u = i / steps, r = rMax * u * u;
    g.addColorStop(u * u, css(mul3(col, Math.max(0, irrFn(r) - base))));
  }
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g;
  ctx.fillRect(Math.max(-10, p[0] - R), Math.max(-10, p[1] - R), Math.min(W + 20, 2 * R), Math.min(H + 20, 2 * R)); ctx.restore();
}

// ---------- roof, chimney, dormer ----------
function drawMainRoof(ctx) {
  const x0 = HSE.hx0 - 0.45, x1 = HSE.hx1 + 0.45;
  const e = [HSE.eaveY, HSE.eaveZ], r = [HSE.ridgeY, HSE.ridgeZ];
  // gable end triangles visible slightly
  const base = add3([0.035, 0.04, 0.05], mul3(FLASH_COL, S.F * 0.2));
  // upper facade wall (between porch roof and eave)
  fillPoly(ctx, [[HSE.hx0, HSE.roofBackY - 0.1, HSE.wall], [HSE.hx1, HSE.roofBackY - 0.1, HSE.wall], [HSE.hx1, HSE.eaveY, HSE.wall], [HSE.hx0, HSE.eaveY, HSE.wall]], css(shade(SIDING, 0.02, 0.45)));
  // second-floor small windows on facade? (none; dormer instead)
  // roof plane
  fillPoly(ctx, [[x0, e[0], e[1]], [x1, e[0], e[1]], [x1, r[0], r[1]], [x0, r[0], r[1]]], css(base));
  // shingle courses
  ctx.save();
  if (polyPath(ctx, [[x0, e[0], e[1]], [x1, e[0], e[1]], [x1, r[0], r[1]], [x0, r[0], r[1]]])) ctx.clip();
  ctx.lineWidth = 1;
  const n = 26;
  for (let i = 1; i < n; i++) {
    const u = i / n;
    const y = lerp(e[0], r[0], u), z = lerp(e[1], r[1], u);
    ctx.strokeStyle = css(add3([0.02, 0.024, 0.03], mul3(FLASH_COL, S.F * 0.1)), 0.9);
    ctx.beginPath(); line3(ctx, [x0, y, z], [x1, y, z]); ctx.stroke();
  }
  // wet sheen near ridge from sky
  const pr = P(0, r[0], r[1]), pe = P(0, e[0], e[1]);
  if (pr && pe) {
    const g = ctx.createLinearGradient(0, pr[1], 0, pe[1]);
    g.addColorStop(0, css(add3([0.09, 0.1, 0.13], mul3(FLASH_COL, S.F * 0.5)), 0.5));
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, pr[1], W, pe[1] - pr[1]);
  }
  ctx.restore();
  // fascia line at eave
  ctx.strokeStyle = css(shade(TRIM, 0.01, 0.4)); ctx.lineWidth = Math.max(1, 0.12 * (P(0, e[0], e[1]) || [0, 0, 1])[2]);
  ctx.beginPath(); line3(ctx, [x0, e[0] - 0.05, e[1]], [x1, e[0] - 0.05, e[1]]); ctx.stroke();
}
function drawChimney(ctx) {
  const x0 = 3.7, x1 = 4.45, z0 = 19.2, yb = 5.2, yt = 8.7;
  fillPoly(ctx, [[x0, yb, z0], [x1, yb, z0], [x1, yt, z0], [x0, yt, z0]], css(add3([0.07, 0.04, 0.035], mul3(FLASH_COL, S.F * 0.25))));
  // bricks
  ctx.save();
  if (polyPath(ctx, [[x0, yb, z0], [x1, yb, z0], [x1, yt, z0], [x0, yt, z0]])) ctx.clip();
  ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 1;
  for (let y = yb; y < yt; y += 0.09) { ctx.beginPath(); line3(ctx, [x0, y, z0], [x1, y, z0]); ctx.stroke(); }
  ctx.restore();
  // cap
  fillPoly(ctx, [[x0 - 0.06, yt, z0 - 0.06], [x1 + 0.06, yt, z0 - 0.06], [x1 + 0.06, yt + 0.12, z0 - 0.06], [x0 - 0.06, yt + 0.12, z0 - 0.06]], css(add3([0.05, 0.05, 0.055], mul3(FLASH_COL, S.F * 0.3))));
}
function drawSmoke(ctx) {
  // chimney smoke puffs, stateless
  const t = S.t, base = [4.07, 8.85, 19.2];
  ctx.save();
  for (let k = Math.floor(t / 0.35) - 26; k <= Math.floor(t / 0.35); k++) {
    const t0 = k * 0.35 + h1(k * 7 + 1) * 0.3;
    const age = t - t0; if (age < 0 || age > 9) continue;
    const x = base[0] + age * 0.55 + S.windOff * 0.02 * 0 + 0.3 * n1(t0 * 2 + age * 0.4, 5) * age * 0.3 + age * age * 0.03;
    const y = base[1] + age * 0.55 - age * age * 0.015;
    const p = P(x, y, base[2]); if (!p) continue;
    const r = (0.25 + age * 0.35) * p[2];
    const a = 0.05 * Math.min(1, age * 2) * (1 - age / 9);
    const g = ctx.createRadialGradient(p[0], p[1], 0, p[0], p[1], r);
    const c = add3([0.14, 0.15, 0.17], mul3(FLASH_COL, S.F * 0.4));
    g.addColorStop(0, css(c, a)); g.addColorStop(1, css(c, 0));
    ctx.fillStyle = g; ctx.fillRect(p[0] - r, p[1] - r, 2 * r, 2 * r);
  }
  ctx.restore();
}
function drawDormer(ctx) {
  const x0 = -2.6, x1 = -0.4, z = 17.3;
  // dormer front wall: from roof intersection up to its eave
  const u = (z - HSE.eaveZ) / (HSE.ridgeZ - HSE.eaveZ), yr = lerp(HSE.eaveY, HSE.ridgeY, u);
  const ye = yr + 1.25, yp = ye + 0.75;
  fillPoly(ctx, [[x0, yr, z], [x1, yr, z], [x1, ye, z], [(x0 + x1) / 2, yp, z], [x0, ye, z]], css(shade(SIDING, 0.0, 0.5, 0.8)));
  // roof of dormer
  ctx.strokeStyle = css(add3([0.03, 0.035, 0.045], mul3(FLASH_COL, S.F * 0.2))); ctx.lineWidth = Math.max(1.5, 0.2 * (P(x0, ye, z) || [0, 0, 1])[2]);
  ctx.beginPath(); line3(ctx, [x0 - 0.2, ye - 0.1, z - 0.05], [(x0 + x1) / 2, yp + 0.05, z - 0.05]); line3(ctx, [(x0 + x1) / 2, yp + 0.05, z - 0.05], [x1 + 0.2, ye - 0.1, z - 0.05]); ctx.stroke();
  // lit window
  const wx0 = -1.95, wx1 = -1.05, wy0 = yr + 0.25, wy1 = yr + 1.1;
  const pa = P(wx0, wy1, z), pb = P(wx1, wy0, z);
  if (pa && pb) {
    const g = ctx.createLinearGradient(pa[0], pa[1], pb[0], pb[1]);
    g.addColorStop(0, css([0.95, 0.62, 0.3])); g.addColorStop(1, css([0.6, 0.3, 0.12]));
    ctx.fillStyle = g; ctx.fillRect(pa[0], pa[1], pb[0] - pa[0], pb[1] - pa[1]);
    // curtain & muntins
    ctx.fillStyle = 'rgba(60,30,15,0.35)'; ctx.fillRect(pa[0], pa[1], (pb[0] - pa[0]) * 0.22, pb[1] - pa[1]);
    ctx.fillRect(pb[0] - (pb[0] - pa[0]) * 0.22, pa[1], (pb[0] - pa[0]) * 0.22, pb[1] - pa[1]);
    ctx.strokeStyle = css(shade(TRIM, 0.05, 0.4)); ctx.lineWidth = Math.max(1, 0.05 * pa[2]);
    ctx.strokeRect(pa[0], pa[1], pb[0] - pa[0], pb[1] - pa[1]);
    ctx.beginPath(); ctx.moveTo((pa[0] + pb[0]) / 2, pa[1]); ctx.lineTo((pa[0] + pb[0]) / 2, pb[1]); ctx.moveTo(pa[0], (pa[1] + pb[1]) / 2); ctx.lineTo(pb[0], (pa[1] + pb[1]) / 2); ctx.stroke();
  }
}
function drawPorchRoofTop(ctx) {
  // only visible when camera above roof plane
  const yAtCam = lerp(HSE.roofFrontY, HSE.roofBackY, (CAM.z - HSE.front) / (HSE.wall - HSE.front));
  if (CAM.mirror || CAM.y < yAtCam) return;
  const x0 = HSE.px0 - 0.25, x1 = HSE.px1 + 0.25;
  const pts = [[x0, HSE.roofFrontY, HSE.front - 0.05], [x1, HSE.roofFrontY, HSE.front - 0.05], [x1, HSE.roofBackY, HSE.wall], [x0, HSE.roofBackY, HSE.wall]];
  fillPoly(ctx, pts, css(add3([0.045, 0.05, 0.062], mul3(FLASH_COL, S.F * 0.3))));
  ctx.save(); if (polyPath(ctx, pts)) ctx.clip();
  ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 1;
  for (let i = 1; i < 12; i++) { const u = i / 12; ctx.beginPath(); line3(ctx, [x0, lerp(HSE.roofFrontY, HSE.roofBackY, u), lerp(HSE.front, HSE.wall, u)], [x1, lerp(HSE.roofFrontY, HSE.roofBackY, u), lerp(HSE.front, HSE.wall, u)]); ctx.stroke(); }
  ctx.restore();
}

// ---------- porch ceiling ----------
const CEIL_COL = [0.56, 0.68, 0.70];
function drawCeiling(ctx) {
  if (CAM.y > HSE.ceilY && !CAM.mirror) return;
  const y = HSE.ceilY;
  const pts = [[HSE.px0, y, HSE.front + 0.1], [HSE.px1, y, HSE.front + 0.1], [HSE.px1, y, HSE.wall], [HSE.px0, y, HSE.wall]];
  fillPoly(ctx, pts, css(shade(CEIL_COL, 0, 0.25)));
  ctx.save(); polyPath(ctx, pts); ctx.clip();
  const L = S.lamp;
  const h = y - (L.y + 0.12);
  lightPoolH(ctx, L.x, y, L.z, 5.5, r => L.I * h / Math.pow(h * h + r * r, 1.5) * 0.6, tint3(CEIL_COL, LAMP_COL), 30);
  // window/door light bounce on ceiling near wall
  for (const wl of WIN_LIGHTS) lightPoolH(ctx, wl[0], y, HSE.wall - 0.1, 1.6, r => wl[2] * 0.08 / (0.4 + r * r), tint3(CEIL_COL, WIN_COL), 10);
  // boards
  ctx.lineWidth = 1;
  for (let z = HSE.front + 0.1; z < HSE.wall; z += 0.1) {
    ctx.strokeStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath(); line3(ctx, [HSE.px0, y, z], [HSE.px1, y, z]); ctx.stroke();
  }
  // joist shadow near wall
  const pw = P(0, y, HSE.wall);
  ctx.restore();
}

// ---------- back wall with windows & door ----------
function wallRect(x0, y0, x1, y1, z = HSE.wall) {
  const a = P(x0, y1, z), b = P(x1, y0, z);
  if (!a || !b) return null;
  return [a[0], a[1], b[0] - a[0], b[1] - a[1], a[2]];
}
function drawInterior(ctx, win, kind) {
  // clip to glass
  const r = wallRect(win.x0, win.y0, win.x1, win.y1); if (!r) return;
  ctx.save();
  ctx.beginPath(); ctx.rect(r[0], r[1], r[2], r[3]); ctx.clip();
  const t = S.t;
  const zi = HSE.wall + 3.2; // back interior wall
  const cxw = (win.x0 + win.x1) / 2;
  let flick = 1;
  if (kind === 'fire') flick = 0.82 + 0.1 * n1(t * 9, 3) + 0.08 * n1(t * 23, 4);
  // interior back wall
  const pc = P(cxw, 1.5, zi);
  const ig = ctx.createRadialGradient(pc[0], pc[1] + (kind === 'fire' ? 0.6 * pc[2] : 0), 0, pc[0], pc[1], 3.5 * pc[2]);
  const warm = kind === 'fire' ? [1.0, 0.52, 0.2] : [1.0, 0.68, 0.36];
  ig.addColorStop(0, css(mul3(warm, 0.95 * flick)));
  ig.addColorStop(0.45, css(mul3(warm, 0.55 * flick)));
  ig.addColorStop(1, css(mul3(warm, 0.2 * flick)));
  ctx.fillStyle = ig; ctx.fillRect(r[0], r[1], r[2], r[3]);
  if (kind === 'lamp') {
    // bookshelf silhouette with parallax
    const sh = [cxw + 0.55, zi - 0.2];
    fillPoly(ctx, [[sh[0] - 0.5, 0, sh[1]], [sh[0] + 0.6, 0, sh[1]], [sh[0] + 0.6, 2.1, sh[1]], [sh[0] - 0.5, 2.1, sh[1]]], 'rgba(40,20,10,0.55)');
    for (let i = 0; i < 5; i++) {
      const yy = 0.4 + i * 0.38;
      for (let b = 0; b < 9; b++) {
        const bx = sh[0] - 0.45 + b * 0.11 + h1(i * 31 + b) * 0.03, bh = 0.22 + h1(i * 7 + b * 3) * 0.1;
        fillPoly(ctx, [[bx, yy, sh[1] - 0.05], [bx + 0.08, yy, sh[1] - 0.05], [bx + 0.08, yy + bh, sh[1] - 0.05], [bx, yy + bh, sh[1] - 0.05]], css(mix3([0.35, 0.15, 0.08], [0.2, 0.18, 0.12], h1(b * 13 + i)), 0.6));
      }
    }
    // table lamp with shade
    const lx = cxw - 0.45, lz = zi - 1.3;
    fillPoly(ctx, [[lx - 0.35, 0.0, lz], [lx + 0.35, 0.0, lz], [lx + 0.35, 0.72, lz], [lx - 0.35, 0.72, lz]], 'rgba(50,25,12,0.8)');
    const pl = P(lx, 1.05, lz);
    if (pl) {
      const gg = ctx.createRadialGradient(pl[0], pl[1], 0, pl[0], pl[1], 1.4 * pl[2]);
      gg.addColorStop(0, 'rgba(255,230,180,0.9)'); gg.addColorStop(0.2, 'rgba(255,190,110,0.5)'); gg.addColorStop(1, 'rgba(255,150,70,0)');
      ctx.fillStyle = gg; ctx.fillRect(pl[0] - 1.4 * pl[2], pl[1] - 1.4 * pl[2], 2.8 * pl[2], 2.8 * pl[2]);
    }
    fillPoly(ctx, [[lx - 0.17, 0.92, lz], [lx + 0.17, 0.92, lz], [lx + 0.11, 1.18, lz], [lx - 0.11, 1.18, lz]], 'rgba(255,225,170,0.95)');
    fillPoly(ctx, [[lx - 0.02, 0.72, lz], [lx + 0.02, 0.72, lz], [lx + 0.02, 0.92, lz], [lx - 0.02, 0.92, lz]], 'rgba(40,20,10,0.9)');
    // armchair silhouette
    const ax = cxw - 0.1, az = zi - 2.0;
    ctx.fillStyle = 'rgba(45,20,10,0.75)';
    if (polyPath(ctx, [[ax - 0.45, 0, az], [ax + 0.45, 0, az], [ax + 0.45, 0.62, az], [ax + 0.35, 1.0, az], [ax - 0.35, 1.0, az], [ax - 0.45, 0.62, az]])) ctx.fill();
  } else {
    // fireplace glow from below-left, mantle and picture
    const fx = cxw - 0.3, fz = zi - 0.1;
    fillPoly(ctx, [[fx - 0.8, 1.15, fz], [fx + 0.8, 1.15, fz], [fx + 0.8, 1.25, fz], [fx - 0.8, 1.25, fz]], 'rgba(60,25,10,0.8)');
    fillPoly(ctx, [[fx - 0.35, 1.5, fz], [fx + 0.25, 1.5, fz], [fx + 0.25, 2.0, fz], [fx - 0.35, 2.0, fz]], 'rgba(70,35,15,0.7)');
    fillPoly(ctx, [[fx - 0.3, 1.55, fz - 0.01], [fx + 0.2, 1.55, fz - 0.01], [fx + 0.2, 1.95, fz - 0.01], [fx - 0.3, 1.95, fz - 0.01]], css(mul3([0.75, 0.5, 0.3], flick * 0.7)));
    const pf = P(fx, 0.5, fz);
    if (pf) {
      const gg = ctx.createRadialGradient(pf[0], pf[1], 0, pf[0], pf[1], 1.6 * pf[2]);
      gg.addColorStop(0, css([1, 0.6, 0.25], 0.8 * flick)); gg.addColorStop(1, css([1, 0.4, 0.1], 0));
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = gg; ctx.fillRect(pf[0] - 1.6 * pf[2], pf[1] - 1.6 * pf[2], 3.2 * pf[2], 3.2 * pf[2]);
      ctx.globalCompositeOperation = 'source-over';
    }
    // rocking chair silhouette inside
    ctx.fillStyle = 'rgba(40,18,8,0.7)';
    if (polyPath(ctx, [[fx + 0.5, 0, zi - 1.6], [fx + 1.0, 0, zi - 1.6], [fx + 1.05, 1.1, zi - 1.6], [fx + 0.9, 1.1, zi - 1.6], [fx + 0.85, 0.5, zi - 1.6], [fx + 0.5, 0.5, zi - 1.6]])) ctx.fill();
  }
  // sheer curtains (in the window plane, slightly behind glass)
  const cw = (win.x1 - win.x0) * 0.24;
  for (const side of [0, 1]) {
    const cx0 = side ? win.x1 - cw : win.x0, cx1 = cx0 + cw;
    const a = P(cx0, win.y1, HSE.wall + 0.05), b = P(cx1, win.y0, HSE.wall + 0.05);
    if (!a || !b) continue;
    const g = ctx.createLinearGradient(a[0], 0, b[0], 0);
    for (let i = 0; i <= 8; i++) g.addColorStop(i / 8, css(mul3([1.0, 0.82, 0.6], 0.7 * flick * (0.75 + 0.25 * Math.sin(i * 2.4 + side))), 0.42 + 0.12 * Math.sin(i * 1.7)));
    ctx.fillStyle = g; ctx.fillRect(a[0], a[1], b[0] - a[0], b[1] - a[1]);
  }
  // glass reflection of lamp (faint) + sky sheen
  const L = S.lamp;
  const rp = P(L.x + (cxw - L.x) * 0, L.y, HSE.wall + (HSE.wall - L.z));
  ctx.restore();
}
function drawWindowFrame(ctx, win) {
  const tw = 0.1;
  const z = HSE.wall - 0.02;
  const col = (x, y) => css(shade(TRIM, lampIrr(x, y, z, 0, 0, -1) * 0.9 + winSpill(x, y) * 0.3, 0.6));
  const cx = (win.x0 + win.x1) / 2, cy = (win.y0 + win.y1) / 2;
  // outer trim (4 boards) + sill
  const boards = [
    [win.x0 - tw, win.y0 - 0.05, win.x0, win.y1 + tw],
    [win.x1, win.y0 - 0.05, win.x1 + tw, win.y1 + tw],
    [win.x0 - tw - 0.03, win.y1, win.x1 + tw + 0.03, win.y1 + tw + 0.04],
    [win.x0 - tw - 0.06, win.y0 - 0.08, win.x1 + tw + 0.06, win.y0],
  ];
  for (const b of boards) fillPoly(ctx, [[b[0], b[1], z], [b[2], b[1], z], [b[2], b[3], z], [b[0], b[3], z]], col((b[0] + b[2]) / 2, (b[1] + b[3]) / 2));
  // sashes & muntins
  ctx.strokeStyle = col(cx, cy);
  const r = wallRect(win.x0, win.y0, win.x1, win.y1); if (!r) return;
  const s = r[4];
  ctx.lineWidth = Math.max(1, 0.045 * s);
  ctx.strokeRect(r[0], r[1], r[2], r[3]);
  ctx.lineWidth = Math.max(1, 0.055 * s);
  ctx.beginPath(); ctx.moveTo(r[0], r[1] + r[3] / 2); ctx.lineTo(r[0] + r[2], r[1] + r[3] / 2); ctx.stroke();
  ctx.lineWidth = Math.max(0.8, 0.022 * s);
  ctx.beginPath();
  for (const fx of [1 / 3, 2 / 3]) { ctx.moveTo(r[0] + r[2] * fx, r[1]); ctx.lineTo(r[0] + r[2] * fx, r[1] + r[3]); }
  for (const fy of [0.25, 0.75]) { ctx.moveTo(r[0], r[1] + r[3] * fy); ctx.lineTo(r[0] + r[2], r[1] + r[3] * fy); }
  ctx.stroke();
  // shutters
  for (const side of [-1, 1]) {
    const sx0 = side < 0 ? win.x0 - tw - 0.42 : win.x1 + tw + 0.02, sx1 = sx0 + 0.4;
    const pts = [[sx0, win.y0 - 0.02, z], [sx1, win.y0 - 0.02, z], [sx1, win.y1 + 0.08, z], [sx0, win.y1 + 0.08, z]];
    fillPoly(ctx, pts, css(shade([0.16, 0.24, 0.22], lampIrr((sx0 + sx1) / 2, cy, z, 0, 0, -1) * 0.9, 0.5)));
    ctx.save(); polyPath(ctx, pts); ctx.clip();
    ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = Math.max(0.8, 0.012 * s);
    ctx.beginPath();
    for (let y = win.y0 + 0.04; y < win.y1 + 0.06; y += 0.055) line3(ctx, [sx0, y, z], [sx1, y, z]);
    ctx.stroke();
    ctx.restore();
  }
}
function winSpill(x, y) {
  let v = 0;
  for (const wl of WIN_LIGHTS) { const dx = wl[0] - x, dy = wl[1] - y; v += wl[2] * 0.25 / (dx * dx + dy * dy + 0.35); }
  return v;
}
function drawDoor(ctx) {
  const d = DOOR;
  const r = wallRect(d.x0, d.y0, d.x1, d.y1); if (!r) return;
  // interior hallway
  ctx.save(); ctx.beginPath(); ctx.rect(r[0], r[1], r[2], r[3]); ctx.clip();
  const zi = HSE.wall + 4.5;
  const pc = P((d.x0 + d.x1) / 2, 2.3, zi);
  const g = ctx.createRadialGradient(pc[0], pc[1], 0, pc[0], pc[1], 4 * pc[2]);
  g.addColorStop(0, css([0.95, 0.72, 0.45])); g.addColorStop(0.3, css([0.62, 0.42, 0.25])); g.addColorStop(1, css([0.2, 0.12, 0.07]));
  ctx.fillStyle = g; ctx.fillRect(r[0], r[1], r[2], r[3]);
  // hallway floor and side wall
  fillPoly(ctx, [[d.x0 - 1, d.y0, HSE.wall], [d.x1 + 1, d.y0, HSE.wall], [d.x1 + 1, d.y0, zi], [d.x0 - 1, d.y0, zi]], 'rgba(70,35,15,0.85)');
  fillPoly(ctx, [[d.x0 - 0.1, d.y0, HSE.wall + 0.2], [d.x0 - 0.1, d.y0, zi], [d.x0 - 0.1, 3.0, zi], [d.x0 - 0.1, 3.0, HSE.wall + 0.2]], 'rgba(90,45,20,0.55)');
  // stair banister silhouette
  ctx.strokeStyle = 'rgba(35,15,6,0.85)'; ctx.lineWidth = Math.max(1, 0.04 * r[4]);
  ctx.beginPath();
  for (let i = 0; i < 6; i++) line3(ctx, [d.x1 - 0.1, d.y0 + 0.2 * i, zi - 2.6 + i * 0.25], [d.x1 - 0.1, d.y0 + 0.2 * i + 0.9, zi - 2.6 + i * 0.25]);
  line3(ctx, [d.x1 - 0.1, d.y0 + 0.9, zi - 2.6], [d.x1 - 0.1, d.y0 + 1.9, zi - 1.35]);
  ctx.stroke();
  // open interior door slab
  fillPoly(ctx, [[d.x0, d.y0, HSE.wall + 0.04], [d.x0, d.y0, HSE.wall + 0.9], [d.x0, d.y1, HSE.wall + 0.9], [d.x0, d.y1, HSE.wall + 0.04]], 'rgba(55,25,10,0.9)');
  ctx.restore();
  // screen door frame + mesh
  const z = HSE.wall - 0.03;
  const fc = css(shade([0.55, 0.42, 0.3], lampIrr((d.x0 + d.x1) / 2, 1.6, z, 0, 0, -1) * 0.9 + 0.15, 0.6));
  const s = r[4];
  ctx.fillStyle = 'rgba(20,22,26,0.28)'; ctx.fillRect(r[0], r[1], r[2], r[3]); // mesh dimming
  ctx.strokeStyle = fc; ctx.lineWidth = Math.max(1, 0.07 * s);
  ctx.strokeRect(r[0] + 0.035 * s, r[1] + 0.035 * s, r[2] - 0.07 * s, r[3] - 0.035 * s);
  ctx.lineWidth = Math.max(1, 0.06 * s);
  ctx.beginPath(); const my = P(0, 1.45, z)[1]; ctx.moveTo(r[0], my); ctx.lineTo(r[0] + r[2], my); ctx.stroke();
  // corner brace ornaments
  ctx.lineWidth = Math.max(0.8, 0.025 * s);
  ctx.beginPath(); ctx.moveTo(r[0] + 0.07 * s, r[1] + 0.25 * s); ctx.lineTo(r[0] + 0.25 * s, r[1] + 0.07 * s); ctx.moveTo(r[0] + r[2] - 0.07 * s, r[1] + 0.25 * s); ctx.lineTo(r[0] + r[2] - 0.25 * s, r[1] + 0.07 * s); ctx.stroke();
  // handle
  const ph = P(d.x0 + 0.1, 1.15, z);
  ctx.fillStyle = css([0.7, 0.55, 0.3]); ctx.beginPath(); ctx.arc(ph[0], ph[1], Math.max(1, 0.025 * s), 0, TAU); ctx.fill();
  // trim
  for (const b of [[d.x0 - 0.1, d.y0, d.x0, d.y1 + 0.1], [d.x1, d.y0, d.x1 + 0.1, d.y1 + 0.1], [d.x0 - 0.13, d.y1, d.x1 + 0.13, d.y1 + 0.14]])
    fillPoly(ctx, [[b[0], b[1], z + 0.01], [b[2], b[1], z + 0.01], [b[2], b[3], z + 0.01], [b[0], b[3], z + 0.01]], css(shade(TRIM, lampIrr((b[0] + b[2]) / 2, (b[1] + b[3]) / 2, z, 0, 0, -1) * 0.9 + 0.12, 0.6)));
}

function drawWall(ctx, LT, shadowFn) {
  const z = HSE.wall;
  const pts = [[HSE.px0, HSE.floorY, z], [HSE.px1, HSE.floorY, z], [HSE.px1, HSE.ceilY, z], [HSE.px0, HSE.ceilY, z]];
  fillPoly(ctx, pts, css(shade(SIDING, 0, 0.55)));
  // light layer: lamp + window spill, minus shadows, added
  const lt = LT.getContext('2d');
  lt.setTransform(1, 0, 0, 1, 0, 0); lt.globalCompositeOperation = 'source-over';
  lt.clearRect(0, 0, LT.width, LT.height);
  const L = S.lamp, h = z - L.z;
  lightPoolV(lt, L.x, L.y, z, 7, r => L.I * h / Math.pow(h * h + r * r, 1.5), tint3(SIDING, LAMP_COL));
  if (shadowFn) shadowFn(lt);
  ctx.save(); polyPath(ctx, pts); ctx.clip();
  ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(LT, 0, 0);
  ctx.globalCompositeOperation = 'source-over';
  // window spill on siding
  for (const wl of WIN_LIGHTS) lightPoolV(ctx, wl[0], wl[1], z, 2.2, r => wl[2] * 0.22 / (0.35 + r * r), tint3(SIDING, WIN_COL));
  // siding lines
  const pa = P(0, 0, z), s = pa[2];
  for (let y = HSE.floorY + 0.1; y < HSE.ceilY; y += 0.165) {
    const p = P(0, y, z);
    ctx.fillStyle = 'rgba(0,0,0,0.32)'; ctx.fillRect(0, p[1], W, Math.max(1, 0.014 * s));
    ctx.fillStyle = 'rgba(255,230,200,0.05)'; ctx.fillRect(0, p[1] - Math.max(1, 0.02 * s), W, Math.max(1, 0.012 * s));
  }
  // corner shading near ceiling and floor (ambient occlusion)
  const pc = P(0, HSE.ceilY, z), pf = P(0, HSE.floorY, z);
  let g = ctx.createLinearGradient(0, pc[1], 0, pc[1] + 0.35 * s);
  g.addColorStop(0, 'rgba(0,0,0,0.45)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, pc[1], W, 0.35 * s);
  g = ctx.createLinearGradient(0, pf[1], 0, pf[1] - 0.25 * s);
  g.addColorStop(0, 'rgba(0,0,0,0.4)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, pf[1] - 0.25 * s, W, 0.25 * s);
  ctx.restore();
  // windows & door
  drawInterior(ctx, WIN_L, 'fire');
  drawWindowFrame(ctx, WIN_L);
  drawInterior(ctx, WIN_R, 'lamp');
  drawWindowFrame(ctx, WIN_R);
  drawDoor(ctx);
  if (typeof wallShadowDark === 'function') {
    ctx.save();
    ctx.beginPath();
    polyPath(ctx, pts, false);
    for (const w of [WIN_L, WIN_R, DOOR]) { const r = wallRect(w.x0, w.y0, w.x1, w.y1); if (r) { ctx.rect(r[0] + r[2], r[1], -r[2], r[3]); } }
    ctx.clip('evenodd');
    wallShadowDark(ctx);
    ctx.restore();
  }
  // light fixture plate by door? mailbox? house number plaque
  const pn = P(-0.75, 2.2, z - 0.02);
  if (pn) {
    ctx.fillStyle = css(shade([0.3, 0.22, 0.15], lampIrr(-0.75, 2.2, z, 0, 0, -1) + 0.1, 0.5));
    ctx.fillRect(pn[0] - 0.09 * pn[2], pn[1] - 0.06 * pn[2], 0.18 * pn[2], 0.12 * pn[2]);
    ctx.fillStyle = css(shade([0.9, 0.75, 0.4], lampIrr(-0.75, 2.2, z, 0, 0, -1) + 0.2, 0.5));
    ctx.font = `${Math.max(4, 0.08 * pn[2])}px "Liberation Serif"`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('48', pn[0], pn[1] + 0.005 * pn[2]);
  }
}

// ---------- floor ----------
const FLOOR_COL = [0.46, 0.38, 0.30];
function floorPts() {
  return [[HSE.px0, HSE.floorY, HSE.front], [HSE.px1, HSE.floorY, HSE.front], [HSE.px1, HSE.floorY, HSE.wall], [HSE.px0, HSE.floorY, HSE.wall]];
}
function drawFloor(ctx) {
  const y = HSE.floorY;
  if (CAM.y < y && !CAM.mirror) return;
  const pts = floorPts();
  fillPoly(ctx, pts, css(shade(FLOOR_COL, 0, 0.35)));
  ctx.save(); polyPath(ctx, pts); ctx.clip();
  const L = S.lamp, h = L.y - 0.1 - y;
  lightPoolH(ctx, L.x, y, L.z, 6.5, r => L.I * h / Math.pow(h * h + r * r, 1.5), tint3(FLOOR_COL, LAMP_COL), 36);
  // door light spill rectangle-ish
  lightPoolH(ctx, (DOOR.x0 + DOOR.x1) / 2, y, HSE.wall - 0.4, 1.4, r => 0.32 / (1 + r * r * 3), tint3(FLOOR_COL, WIN_COL), 12);
  for (const w of [WIN_L, WIN_R]) lightPoolH(ctx, (w.x0 + w.x1) / 2, y, HSE.wall - 0.5, 1.3, r => 0.12 / (1 + r * r * 3), tint3(FLOOR_COL, WIN_COL), 10);
  // contact shadows under furniture
  if (typeof floorShadows === 'function') floorShadows(ctx);
  // board seams (boards run front->back)
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(0,0,0,0.38)';
  ctx.beginPath();
  for (let x = HSE.px0; x <= HSE.px1; x += 0.095) line3(ctx, [x, y, HSE.front], [x, y, HSE.wall]);
  ctx.stroke();
  // wet band near front edge: darker + glossy reflection of lamp
  const wet = [[HSE.px0, y, HSE.front], [HSE.px1, y, HSE.front], [HSE.px1, y, HSE.front + 0.75], [HSE.px0, y, HSE.front + 0.75]];
  const pA = P(0, y, HSE.front), pB = P(0, y, HSE.front + 0.75);
  if (pA && pB) {
    const g = ctx.createLinearGradient(0, pA[1], 0, pB[1]);
    g.addColorStop(0, 'rgba(0,0,0,0.35)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; polyPath(ctx, wet); ctx.fill();
  }
  // specular streak: mirrored lamp on wet boards
  const pm = P(L.x, 2 * y - L.y, L.z);
  if (pm) {
    ctx.globalCompositeOperation = 'lighter';
    const s = pm[2];
    ctx.save(); ctx.translate(pm[0], pm[1]); ctx.scale(0.55, 2.2);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 0.9 * s);
    g.addColorStop(0, css(mul3(LAMP_COL, 0.28))); g.addColorStop(1, css(mul3(LAMP_COL, 0)));
    ctx.fillStyle = g; ctx.fillRect(-0.9 * s, -0.9 * s, 1.8 * s, 1.8 * s);
    ctx.restore();
    ctx.globalCompositeOperation = 'source-over';
  }
  ctx.restore();
}

// ---------- front structure: posts, beam, fascia, rim, skirt, steps ----------
function drawPost(ctx, x) {
  const z = HSE.front + 0.15, w = 0.075;
  const lit = lampIrr(x, 1.8, z - 0.08, 0, 0, -1) * 0.25 + 0.02; // front face mostly away from lamp
  const sideLit = lampIrr(x, 1.8, z, Math.sign(S.lamp.x - x), 0, 0);
  const pts = [[x - w, HSE.floorY, z - w], [x + w, HSE.floorY, z - w], [x + w, HSE.ceilY, z - w], [x - w, HSE.ceilY, z - w]];
  fillPoly(ctx, pts, css(shade(TRIM, lit, 0.7)));
  // side face toward lamp gets a rim
  const sx = S.lamp.x > x ? x + w : x - w;
  const p0 = P(sx, HSE.floorY, z - w), p1 = P(sx, HSE.ceilY, z - w);
  if (p0 && p1) {
    ctx.strokeStyle = css(mul3(tint3(TRIM, LAMP_COL), clamp(sideLit * 0.9)), 0.9);
    ctx.lineWidth = Math.max(1, 0.012 * p0[2]);
    ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.stroke();
  }
  // base & capital blocks
  for (const [y0, y1, ww] of [[HSE.floorY, HSE.floorY + 0.22, 0.1], [HSE.ceilY - 0.2, HSE.ceilY - 0.12, 0.095]])
    fillPoly(ctx, [[x - ww, y0, z - ww], [x + ww, y0, z - ww], [x + ww, y1, z - ww], [x - ww, y1, z - ww]], css(shade(TRIM, lit * 0.9, 0.7)));
  // drip wetness at bottom
  const pb = P(x, HSE.floorY + 0.25, z - w);
  if (pb) {
    const g = ctx.createLinearGradient(0, pb[1], 0, P(x, HSE.floorY, z - w)[1]);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.3)');
    ctx.fillStyle = g; polyPath(ctx, pts); ctx.fill();
  }
}
function drawFrontBand(ctx) {
  // beam + fascia across the front, from below we also see beam underside
  const x0 = HSE.px0 - 0.15, x1 = HSE.px1 + 0.15;
  const z = HSE.front;
  const lit = 0.015;
  fillPoly(ctx, [[x0, HSE.ceilY - 0.2, z + 0.06], [x1, HSE.ceilY - 0.2, z + 0.06], [x1, HSE.ceilY - 0.2, z + 0.28], [x0, HSE.ceilY - 0.2, z + 0.28]], css(shade(mul3(TRIM, 0.8), Math.min(0.45, lampIrr(S.lamp.x, HSE.ceilY - 0.2, z + 0.2, 0, -1, 0) * 0.12), 0.4)));
  fillPoly(ctx, [[x0, HSE.ceilY - 0.2, z + 0.06], [x1, HSE.ceilY - 0.2, z + 0.06], [x1, HSE.roofFrontY, z + 0.06], [x0, HSE.roofFrontY, z + 0.06]], css(shade(TRIM, lit, 0.75)));
  // fascia shadow line
  ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 1.2;
  ctx.beginPath(); line3(ctx, [x0, HSE.ceilY + 0.02, z + 0.05], [x1, HSE.ceilY + 0.02, z + 0.05]); ctx.stroke();
  // shingle drip edge
  fillPoly(ctx, [[x0 - 0.05, HSE.roofFrontY - 0.02, z], [x1 + 0.05, HSE.roofFrontY - 0.02, z], [x1 + 0.05, HSE.roofFrontY + 0.05, z - 0.03], [x0 - 0.05, HSE.roofFrontY + 0.05, z - 0.03]], css(add3([0.03, 0.033, 0.04], mul3(FLASH_COL, S.F * 0.25))));
  // rim joist (floor edge)
  fillPoly(ctx, [[x0 + 0.1, HSE.floorY - 0.18, z], [x1 - 0.1, HSE.floorY - 0.18, z], [x1 - 0.1, HSE.floorY + 0.01, z], [x0 + 0.1, HSE.floorY + 0.01, z]], css(shade([0.5, 0.48, 0.44], 0.02, 0.6)));
  // lattice skirt
  const sk = [[x0 + 0.1, 0, z + 0.05], [x1 - 0.1, 0, z + 0.05], [x1 - 0.1, HSE.floorY - 0.18, z + 0.05], [x0 + 0.1, HSE.floorY - 0.18, z + 0.05]];
  fillPoly(ctx, sk, css([0.012, 0.014, 0.018]));
  ctx.save(); if (polyPath(ctx, sk)) ctx.clip();
  ctx.strokeStyle = css(shade([0.55, 0.53, 0.5], 0.01, 0.6)); const pp = P(0, 0.2, z); ctx.lineWidth = Math.max(0.8, 0.028 * (pp ? pp[2] : 10));
  ctx.beginPath();
  for (let x = x0 - 1; x < x1 + 1; x += 0.18) { line3(ctx, [x, 0, z + 0.05], [x + 0.6, 0.6, z + 0.05]); line3(ctx, [x + 0.6, 0, z + 0.05], [x, 0.6, z + 0.05]); }
  ctx.stroke();
  ctx.restore();
}
const STEP_COL = [0.42, 0.35, 0.28];
function drawSteps(ctx) {
  const x0 = HSE.stepX0, x1 = HSE.stepX1;
  const treads = [[HSE.floorY - 0.2067, HSE.front - 0.28, HSE.front], [HSE.floorY - 0.4133, HSE.front - 0.56, HSE.front - 0.28]];
  const risers = [[HSE.front, HSE.floorY - 0.2067, HSE.floorY], [HSE.front - 0.28, HSE.floorY - 0.4133, HSE.floorY - 0.2067], [HSE.front - 0.56, 0, HSE.floorY - 0.4133]];
  // stringers (sides)
  for (const sx of [x0 - 0.04, x1 + 0.04]) fillPoly(ctx, [[sx, 0, HSE.front - 0.62], [sx, 0, HSE.front], [sx, HSE.floorY, HSE.front], [sx, HSE.floorY - 0.05, HSE.front - 0.3]], css(shade(TRIM, 0.04, 0.6)));
  for (let i = 0; i < 3; i++) {
    const r = risers[i];
    fillPoly(ctx, [[x0, r[1], r[0]], [x1, r[1], r[0]], [x1, r[2], r[0]], [x0, r[2], r[0]]], css(shade(TRIM, 0.02, 0.6, 0.8)));
    if (i < 2) {
      const t = treads[i];
      const pts = [[x0 - 0.03, t[0], t[1] - 0.03], [x1 + 0.03, t[0], t[1] - 0.03], [x1 + 0.03, t[0], t[2]], [x0 - 0.03, t[0], t[2]]];
      const lit = lampIrr((x0 + x1) / 2, t[0], (t[1] + t[2]) / 2, 0, 1, 0) * lampVis((x0 + x1) / 2, t[0] + 0.02, (t[1] + t[2]) / 2);
      fillPoly(ctx, pts, css(shade(STEP_COL, lit, 0.45)));
      // nosing highlight (wet)
      ctx.strokeStyle = css(mul3(LAMP_COL, clamp(lit * 0.35 + 0.05)), 0.8); ctx.lineWidth = 1.2;
      ctx.beginPath(); line3(ctx, [x0 - 0.03, t[0] + 0.005, t[1] - 0.03], [x1 + 0.03, t[0] + 0.005, t[1] - 0.03]); ctx.stroke();
    }
  }
}
