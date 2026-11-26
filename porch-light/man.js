// ---------- characters & porch props ----------
'use strict';
const MAN = { x: 1.55, z: 14.75 };
const DOG = { x: 0.62, z: 14.3 };
let GA, GM, GR, CH, MANMASK, PLAID, TWEED;

function setupCharacters() {
  GA = mkCanvas(W, H); GM = mkCanvas(W, H); GR = mkCanvas(W, H); CH = mkCanvas(W, H); MANMASK = mkCanvas(W, H);
  // buffalo plaid tile
  const t = mkCanvas(64, 64), g = t.getContext('2d');
  g.fillStyle = css([0.55, 0.1, 0.07]); g.fillRect(0, 0, 64, 64);
  g.fillStyle = css([0.12, 0.05, 0.05], 0.85); g.fillRect(0, 0, 32, 64);
  g.fillStyle = css([0.12, 0.05, 0.05], 0.85); g.fillRect(0, 0, 64, 32);
  g.fillStyle = css([0.03, 0.02, 0.02]); g.fillRect(0, 0, 32, 32);
  g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 1;
  for (let i = 0; i < 64; i += 3) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 64, 64); g.stroke(); }
  PLAID = t;
  const tw = mkCanvas(32, 32), gt = tw.getContext('2d');
  gt.fillStyle = css([0.24, 0.2, 0.16]); gt.fillRect(0, 0, 32, 32);
  const r = rng(5);
  for (let i = 0; i < 120; i++) { gt.fillStyle = css(mix3([0.15, 0.12, 0.1], [0.35, 0.3, 0.24], r()), 0.6); gt.fillRect(r() * 32, r() * 32, 1 + r() * 2, 1); }
  TWEED = tw;
}

// ---------- animation curves ----------
function bump(t, t0, d, ramp) { // 0..1 with smooth ramps
  return smoother((t - t0) / ramp) * (1 - smoother((t - (t0 + d - ramp)) / ramp));
}
function manAnim(t) {
  let sip = 0; for (const s of EVENTS.sips) sip = Math.max(sip, bump(t, s.t, s.d, 1.1));
  let look = 0; for (const s of EVENTS.lookUp) look = Math.max(look, bump(t, s.t + 0.25, s.d, 0.7));
  const breath = Math.sin(t * TAU / 4.6);
  const rockAmp = 0.035 * (1 - 0.65 * sip) * (1 - 0.5 * look);
  const rock = rockAmp * Math.sin(t * TAU / 3.9) + 0.004 * fbm1(t * 0.3, 44);
  // exhale
  let sigh = 0; for (const e of EVENTS.exhale) sigh = Math.max(sigh, bump(t, e.t, 1.8, 0.6));
  return { sip, look, breath, rock, sigh, t };
}

// ---------- screen transform helpers ----------
function localXform(wx, wy, wz) {
  const p = P(wx, wy, wz); if (!p) return null;
  const s = p[2];
  return { s, a: s, d: CAM.mirror ? s : -s, e: p[0], f: p[1] };
}
function setX(ctx, X) { ctx.setTransform(X.a, 0, 0, X.d, X.e, X.f); }

// ---------- generic lit group ----------
// draws albedo via fn(ctx) in local coords (transform set by caller fn), then applies lighting
function litGroup(dst, X, bbox, fn, Lp) {
  const a = GA.getContext('2d'), m = GM.getContext('2d'), r = GR.getContext('2d');
  const [bx, by, bw, bh] = bbox;
  for (const c of [a, m, r]) { c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.filter = 'none'; c.clearRect(bx, by, bw, bh); }
  a.save(); setX(a, X); fn(a); a.restore();
  a.setTransform(1, 0, 0, 1, 0, 0);
  m.drawImage(GA, bx, by, bw, bh, bx, by, bw, bh);
  // lighting multiply
  a.globalCompositeOperation = 'multiply';
  a.fillStyle = Lp.grad; a.fillRect(bx, by, bw, bh);
  a.globalCompositeOperation = 'destination-in';
  a.drawImage(GM, bx, by, bw, bh, bx, by, bw, bh);
  // rim toward lamp
  const rim = (dir, w, col, alpha, blur) => {
    r.globalCompositeOperation = 'source-over'; r.clearRect(bx, by, bw, bh);
    r.drawImage(GM, bx, by, bw, bh, bx, by, bw, bh);
    r.globalCompositeOperation = 'destination-out';
    r.drawImage(GM, bx, by, bw, bh, bx - dir[0] * w, by - dir[1] * w, bw, bh);
    r.globalCompositeOperation = 'source-in';
    r.fillStyle = col; r.fillRect(bx, by, bw, bh);
    a.globalCompositeOperation = 'lighter'; a.globalAlpha = alpha;
    a.drawImage(GR, bx, by, bw, bh, bx, by, bw, bh);
    a.globalAlpha = 1;
  };
  const shadowEdge = (dir, w, alpha) => {
    r.globalCompositeOperation = 'source-over'; r.clearRect(bx, by, bw, bh);
    r.drawImage(GM, bx, by, bw, bh, bx, by, bw, bh);
    r.globalCompositeOperation = 'destination-out';
    r.drawImage(GM, bx, by, bw, bh, bx + dir[0] * w, by + dir[1] * w, bw, bh);
    r.globalCompositeOperation = 'source-in';
    r.fillStyle = 'rgba(0,0,0,1)'; r.fillRect(bx, by, bw, bh);
    a.globalCompositeOperation = 'source-atop'; a.globalAlpha = alpha; a.filter = `blur(${Math.max(1, w * 0.6).toFixed(1)}px)`;
    a.drawImage(GR, bx, by, bw, bh, bx, by, bw, bh);
    a.filter = 'none'; a.globalAlpha = 1;
  };
  if (Lp.shadowW > 0.5) shadowEdge(Lp.dir, Lp.shadowW, 0.55);
  if (Lp.rimW > 0.3) { rim(Lp.dir, Lp.rimW, Lp.rimCol, Lp.rimA * 0.45); rim(Lp.dir, Lp.rimW * 0.45, Lp.rimCol, Lp.rimA * 0.55); }
  if (Lp.backW > 0.3) rim(Lp.backDir, Lp.backW, Lp.backCol, Lp.backA * 0.6);
  a.globalCompositeOperation = 'source-over';
  dst.save(); dst.setTransform(1, 0, 0, 1, 0, 0);
  dst.drawImage(GA, bx, by, bw, bh, bx, by, bw, bh);
  dst.restore();
}
// lighting params for an object at world point (wx, wy, wz)
function lightParams(wx, wy, wz, X, opts = {}) {
  const L = S.lamp;
  const pl = P(L.x, L.y, wz) || [X.e, X.f - 1000, X.s];
  const dz = Math.max(0.25, wz - L.z);
  const s = X.s;
  const R = 4.5 * s;
  const g = (GA.getContext('2d')).createRadialGradient(pl[0], pl[1], 0, pl[0], pl[1], R);
  const ambK = opts.amb || 1.0, lk = opts.lamp || 1.0;
  for (let i = 0; i <= 12; i++) {
    const u = i / 12, rr = 4.5 * u * u;
    let c = mul3(AMB, 1.6 * ambK);
    c = add3(c, mul3(LAMP_COL, lk * L.I * 0.75 / (dz * dz + rr * rr + 0.05)));
    c = add3(c, mul3(WIN_COL, 0.05));
    c = add3(c, mul3(FLASH_COL, S.F * 0.45));
    g.addColorStop(u * u, css(c));
  }
  const pc = P(wx, wy, wz);
  let dx = pl[0] - pc[0], dy = pl[1] - pc[1]; const dl = Math.hypot(dx, dy) || 1; dx /= dl; dy /= dl;
  const pw = P(4.1, 1.95, HSE.wall);
  let bx = pw ? pw[0] - pc[0] : 1, by = pw ? pw[1] - pc[1] : 0; const bl = Math.hypot(bx, by) || 1; bx /= bl; by /= bl;
  const near = clamp(L.I * 0.6 / (dz * dz + 0.6));
  return {
    grad: g, dir: [dx, dy], rimW: (opts.rim ?? 0.008) * s, rimCol: css(mul3(LAMP_COL, 1.0)), rimA: clamp(0.65 * near * (opts.rimK ?? 1) + S.F * 0.4),
    shadowW: (opts.shadow ?? 0.035) * s, backDir: [bx, by], backW: (opts.back ?? 0.005) * s, backCol: css(WIN_COL), backA: 0.18,
  };
}
function bboxAround(X, x0, y0, x1, y1) {
  // local rect -> screen bbox (clamped)
  const xs = [X.e + x0 * X.a, X.e + x1 * X.a], ys = [X.f + y0 * X.d, X.f + y1 * X.d];
  let bx = Math.floor(Math.min(...xs)) - 4, by = Math.floor(Math.min(...ys)) - 4;
  let bx2 = Math.ceil(Math.max(...xs)) + 4, by2 = Math.ceil(Math.max(...ys)) + 4;
  bx = Math.max(0, bx); by = Math.max(0, by); bx2 = Math.min(W, bx2); by2 = Math.min(H, by2);
  if (bx2 <= bx || by2 <= by) return null;
  return [bx, by, bx2 - bx, by2 - by];
}

// ---------- shape helpers (local coords, y up) ----------
function capsule(ctx, x0, y0, r0, x1, y1, r1) {
  const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1e-6;
  const nx = -dy / L, ny = dx / L;
  const a = Math.atan2(dy, dx);
  ctx.beginPath();
  ctx.moveTo(x0 + nx * r0, y0 + ny * r0);
  ctx.lineTo(x1 + nx * r1, y1 + ny * r1);
  ctx.arc(x1, y1, r1, a + Math.PI / 2, a - Math.PI / 2, true);
  ctx.lineTo(x0 - nx * r0, y0 - ny * r0);
  ctx.arc(x0, y0, r0, a - Math.PI / 2, a + Math.PI / 2, true);
  ctx.closePath();
}
function smoothShape(ctx, pts, closed = true) {
  // Catmull-Rom through points
  const n = pts.length;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  const N = closed ? n : n - 1;
  for (let i = 0; i < N; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    const q0 = closed || i > 0 ? p0 : p1, q3 = closed || i < n - 2 ? p3 : p2;
    ctx.bezierCurveTo(p1[0] + (p2[0] - q0[0]) / 6, p1[1] + (p2[1] - q0[1]) / 6, p2[0] - (q3[0] - p1[0]) / 6, p2[1] - (q3[1] - p1[1]) / 6, p2[0], p2[1]);
  }
  if (closed) ctx.closePath();
}
function rot(p, c, a) { const s = Math.sin(a), co = Math.cos(a); const x = p[0] - c[0], y = p[1] - c[1]; return [c[0] + x * co - y * s, c[1] + x * s + y * co]; }
function lerp2(a, b, t) { return [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]; }

// ---------- the man ----------
function manJoints(A) {
  const sip = A.sip, br = A.breath;
  const J = {};
  J.hip = [0.12, 0.53];
  J.shoulder = [0.16 + 0.003 * br - 0.01 * A.sigh, 0.985 + 0.007 * br - 0.012 * A.sigh];
  J.neck = [0.115, 1.035 + 0.005 * br];
  J.headC = [0.082, 1.19 + 0.005 * br];
  J.headA = 0.04 + A.look * 0.34 + sip * 0.14 - 0.03 * A.sigh; // + tilts back (face up)
  J.knee = [-0.3, 0.565]; J.ankle = [-0.37, 0.11];
  J.kneeF = [-0.27, 0.55]; J.ankleF = [-0.31, 0.11];
  J.elbow = lerp2([0.19, 0.705], [0.055, 0.845], sip);
  J.mug = lerp2([-0.055, 0.835], [-0.05, 1.112], sip);
  J.mugA = -sip * 0.75; // tilt toward face
  J.elbowF = lerp2([0.1, 0.72], [0.0, 0.84], sip);
  // head transform: rotate about neck pivot
  J.headPivot = [0.1, 1.08];
  return J;
}
function headPt(J, p) { // p relative to head center (unrotated), returns local
  const q = [J.headC[0] + p[0], J.headC[1] + p[1]];
  return rot(q, J.headPivot, -J.headA);
}
function mugTopLocal(J) {
  // top center of mug in local (unrotated) coords
  const h = 0.105;
  return [J.mug[0] + Math.sin(-J.mugA) * h * 0.5 * -1, J.mug[1] + Math.cos(J.mugA) * h * 0.5];
}

// chair (wood)
const WOOD = [0.32, 0.2, 0.12];
function drawChairBack(ctx, far) {
  ctx.fillStyle = css(far ? mul3(WOOD, 0.55) : WOOD);
  // back post
  capsule(ctx, 0.25, 0.08, 0.018, 0.4, 1.24, 0.016); ctx.fill();
  // top rail (curved), seen slightly
  ctx.beginPath(); ctx.moveTo(0.36, 1.16); ctx.quadraticCurveTo(0.4, 1.3, 0.44, 1.22); ctx.lineTo(0.42, 1.12); ctx.closePath(); ctx.fill();
  // spindles (edge-on) peeking
  for (const yy of [0.62, 0.88]) { capsule(ctx, 0.27, yy, 0.012, 0.36, yy + 0.02, 0.012); ctx.fill(); }
  if (far) { // far rocker
    ctx.beginPath(); ctx.moveTo(-0.44, 0.075); ctx.quadraticCurveTo(0.02, -0.05, 0.52, 0.1); ctx.lineTo(0.52, 0.13); ctx.quadraticCurveTo(0.02, -0.015, -0.44, 0.105); ctx.closePath(); ctx.fill();
    capsule(ctx, -0.2, 0.05, 0.017, -0.2, 0.64, 0.016); ctx.fill();
  }
}
function drawChairFront(ctx) {
  ctx.fillStyle = css(WOOD);
  // rocker
  ctx.beginPath(); ctx.moveTo(-0.46, 0.085); ctx.quadraticCurveTo(0.02, -0.05, 0.54, 0.11); ctx.lineTo(0.54, 0.145); ctx.quadraticCurveTo(0.02, -0.012, -0.46, 0.118); ctx.closePath(); ctx.fill();
  // front leg & rear leg
  capsule(ctx, -0.21, 0.06, 0.019, -0.215, 0.66, 0.017); ctx.fill();
  capsule(ctx, 0.24, 0.08, 0.019, 0.265, 0.47, 0.018); ctx.fill();
  // seat side rail
  ctx.beginPath(); ctx.moveTo(-0.27, 0.43); ctx.lineTo(0.29, 0.445); ctx.lineTo(0.29, 0.485); ctx.lineTo(-0.27, 0.475); ctx.closePath(); ctx.fill();
  // stretcher
  capsule(ctx, -0.21, 0.22, 0.01, 0.245, 0.235, 0.01); ctx.fill();
  // armrest
  ctx.beginPath(); ctx.moveTo(-0.3, 0.655); ctx.quadraticCurveTo(-0.31, 0.69, -0.26, 0.69); ctx.lineTo(0.33, 0.705); ctx.lineTo(0.33, 0.672); ctx.lineTo(-0.27, 0.652); ctx.closePath(); ctx.fill();
  // arm support spindle
  capsule(ctx, 0.08, 0.47, 0.01, 0.07, 0.67, 0.01); ctx.fill();
  // grain lines
  ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 0.003;
  ctx.beginPath(); ctx.moveTo(-0.25, 0.68); ctx.lineTo(0.3, 0.692); ctx.stroke();
}
function drawFarLeg(ctx, J) {
  const den = mul3([0.17, 0.21, 0.3], 0.6);
  ctx.fillStyle = css(den);
  capsule(ctx, J.hip[0], J.hip[1], 0.08, J.kneeF[0], J.kneeF[1], 0.062); ctx.fill();
  capsule(ctx, J.kneeF[0], J.kneeF[1], 0.058, J.ankleF[0], J.ankleF[1] + 0.06, 0.05); ctx.fill();
  ctx.fillStyle = css(mul3([0.28, 0.16, 0.09], 0.6));
  boot(ctx, J.ankleF);
}
function boot(ctx, an) {
  const x = an[0], y = an[1];
  ctx.beginPath();
  ctx.moveTo(x + 0.06, y + 0.09);
  ctx.lineTo(x + 0.065, 0.02);
  ctx.quadraticCurveTo(x + 0.06, 0.0, x + 0.03, 0.0);
  ctx.lineTo(x - 0.2, 0.0);
  ctx.quadraticCurveTo(x - 0.25, 0.0, x - 0.245, 0.04);
  ctx.quadraticCurveTo(x - 0.235, 0.075, x - 0.12, 0.085);
  ctx.lineTo(x - 0.05, 0.12);
  ctx.lineTo(x - 0.045, 0.16);
  ctx.lineTo(x + 0.055, 0.16);
  ctx.closePath(); ctx.fill();
}
function drawNearLeg(ctx, J) {
  const den = [0.17, 0.21, 0.3];
  ctx.fillStyle = css(den);
  // thigh
  ctx.beginPath();
  ctx.moveTo(J.hip[0] + 0.07, J.hip[1] - 0.08);
  ctx.quadraticCurveTo(-0.05, J.hip[1] - 0.075, J.knee[0] + 0.02, J.knee[1] - 0.06);
  ctx.quadraticCurveTo(J.knee[0] - 0.07, J.knee[1] - 0.03, J.knee[0] - 0.055, J.knee[1] + 0.035);
  ctx.quadraticCurveTo(J.knee[0] - 0.02, J.knee[1] + 0.07, J.knee[0] + 0.08, J.knee[1] + 0.06);
  ctx.quadraticCurveTo(0.0, J.hip[1] + 0.085, J.hip[0], J.hip[1] + 0.09);
  ctx.closePath(); ctx.fill();
  // shin
  ctx.beginPath();
  ctx.moveTo(J.knee[0] - 0.05, J.knee[1] + 0.0);
  ctx.quadraticCurveTo(J.ankle[0] - 0.07, (J.knee[1] + J.ankle[1]) / 2, J.ankle[0] - 0.05, J.ankle[1] + 0.07);
  ctx.lineTo(J.ankle[0] + 0.06, J.ankle[1] + 0.07);
  ctx.quadraticCurveTo(J.ankle[0] + 0.05, (J.knee[1] + J.ankle[1]) / 2, J.knee[0] + 0.07, J.knee[1] - 0.02);
  ctx.closePath(); ctx.fill();
  // denim seams & folds
  ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 0.004;
  ctx.beginPath(); ctx.moveTo(J.hip[0] - 0.02, J.hip[1] + 0.04); ctx.quadraticCurveTo(-0.1, J.knee[1] + 0.02, J.knee[0] + 0.02, J.knee[1] + 0.01); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.08)'; ctx.lineWidth = 0.006;
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(J.knee[0] + 0.02, J.knee[1] - 0.03 - i * 0.02); ctx.quadraticCurveTo(J.knee[0] + 0.06, J.knee[1] - 0.05 - i * 0.02, J.knee[0] + 0.1, J.knee[1] - 0.03 - i * 0.025); ctx.stroke(); }
  // cuff
  ctx.fillStyle = css(mul3(den, 0.8));
  ctx.fillRect(J.ankle[0] - 0.055, J.ankle[1] + 0.05, 0.115, 0.03);
  ctx.fillStyle = css([0.3, 0.17, 0.09]);
  boot(ctx, J.ankle);
  // boot sole & laces
  ctx.fillStyle = css([0.08, 0.05, 0.04]);
  ctx.fillRect(J.ankle[0] - 0.245, 0.0, 0.31, 0.016);
  ctx.strokeStyle = css([0.55, 0.4, 0.25]); ctx.lineWidth = 0.004;
  ctx.beginPath(); for (let i = 0; i < 3; i++) { ctx.moveTo(J.ankle[0] - 0.05 - i * 0.025, 0.115 - i * 0.012); ctx.lineTo(J.ankle[0] - 0.015 - i * 0.025, 0.125 - i * 0.012); } ctx.stroke();
}
function drawTorso(ctx, J, A) {
  const plaid = ctx.createPattern(PLAID, 'repeat');
  const m = new DOMMatrix([0.05 / 64, 0, 0, 0.05 / 64, 0, 0]).rotate(0, 0, -4);
  plaid.setTransform(m);
  ctx.fillStyle = plaid;
  const sh = J.shoulder, hp = J.hip;
  ctx.beginPath();
  ctx.moveTo(hp[0] + 0.12, hp[1] - 0.02);               // back bottom
  ctx.quadraticCurveTo(sh[0] + 0.13, (hp[1] + sh[1]) / 2, sh[0] + 0.1, sh[1] - 0.01); // back
  ctx.quadraticCurveTo(sh[0] + 0.07, sh[1] + 0.06, sh[0] - 0.02, sh[1] + 0.05); // shoulder top
  ctx.lineTo(J.neck[0] - 0.06, J.neck[1] - 0.005);           // collar
  ctx.quadraticCurveTo(sh[0] - 0.16, sh[1] - 0.02, sh[0] - 0.18, sh[1] - 0.12); // chest
  ctx.quadraticCurveTo(-0.075 - 0.01 * A.breath, 0.72, -0.05, hp[1] + 0.06);   // belly
  ctx.quadraticCurveTo(-0.02, hp[1] - 0.04, hp[0] + 0.04, hp[1] - 0.06);
  ctx.closePath(); ctx.fill();
  // undershirt at collar (henley)
  ctx.fillStyle = css([0.62, 0.58, 0.5]);
  ctx.beginPath(); ctx.moveTo(J.neck[0] - 0.07, J.neck[1] - 0.01); ctx.lineTo(J.neck[0] - 0.03, J.neck[1] - 0.06); ctx.lineTo(J.neck[0] + 0.0, J.neck[1] - 0.005); ctx.closePath(); ctx.fill();
  // collar flap
  ctx.fillStyle = plaid;
  ctx.beginPath(); ctx.moveTo(J.neck[0] - 0.075, J.neck[1]); ctx.lineTo(J.neck[0] - 0.05, J.neck[1] - 0.075); ctx.lineTo(J.neck[0] - 0.02, J.neck[1] - 0.02); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 0.004; ctx.stroke();
  // buttons placket line
  ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 0.004;
  ctx.beginPath(); ctx.moveTo(J.neck[0] - 0.06, J.neck[1] - 0.07); ctx.quadraticCurveTo(sh[0] - 0.16, sh[1] - 0.1, -0.045, hp[1] + 0.08); ctx.stroke();
  // pocket
  ctx.strokeStyle = 'rgba(0,0,0,0.3)';
  ctx.strokeRect(sh[0] - 0.14, sh[1] - 0.15, 0.06, 0.06);
  // belt line
  ctx.fillStyle = css([0.12, 0.07, 0.04]);
  ctx.beginPath(); ctx.moveTo(-0.045, hp[1] + 0.06); ctx.lineTo(hp[0] + 0.12, hp[1] + 0.02); ctx.lineTo(hp[0] + 0.12, hp[1] - 0.005); ctx.lineTo(-0.035, hp[1] + 0.03); ctx.closePath(); ctx.fill();
  // neck (skin)
  ctx.fillStyle = css([0.55, 0.41, 0.34]);
  capsule(ctx, J.neck[0] + 0.01, J.neck[1] - 0.02, 0.045, J.headPivot[0], J.headPivot[1] + 0.01, 0.045); ctx.fill();
}
function drawFarArm(ctx, J) {
  ctx.fillStyle = css(mul3([0.38, 0.08, 0.06], 0.55));
  capsule(ctx, J.shoulder[0] - 0.02, J.shoulder[1] - 0.03, 0.05, J.elbowF[0], J.elbowF[1], 0.042); ctx.fill();
  capsule(ctx, J.elbowF[0], J.elbowF[1], 0.04, J.mug[0] + 0.05, J.mug[1] - 0.01, 0.033); ctx.fill();
}
function drawHead(ctx, J, A) {
  const H_ = (x, y) => headPt(J, [x, y]);
  const skin = [0.6, 0.45, 0.38];
  // back hair (gray) under cap
  ctx.fillStyle = css([0.5, 0.49, 0.47]);
  smoothShape(ctx, [H_(0.0, 0.06), H_(0.1, 0.05), H_(0.122, -0.01), H_(0.105, -0.075), H_(0.06, -0.11), H_(0.02, -0.06), H_(0.01, 0.0)]); ctx.fill();
  // skull/face
  ctx.fillStyle = css(skin);
  const face = [
    H_(0.095, 0.05), H_(0.03, 0.105), H_(-0.055, 0.085), H_(-0.09, 0.04), H_(-0.096, 0.016),
    H_(-0.112, -0.005), H_(-0.132, -0.03), H_(-0.118, -0.046), H_(-0.1, -0.05), H_(-0.104, -0.07),
    H_(-0.098, -0.105), H_(-0.07, -0.135), H_(-0.02, -0.15), H_(0.04, -0.12), H_(0.085, -0.075), H_(0.105, -0.015),
  ];
  smoothShape(ctx, face); ctx.fill();
  // cheek blush / warmth
  const cc = H_(-0.06, -0.02);
  const rg = ctx.createRadialGradient(cc[0], cc[1], 0, cc[0], cc[1], 0.05);
  rg.addColorStop(0, css([0.75, 0.38, 0.3], 0.5)); rg.addColorStop(1, css([0.75, 0.38, 0.3], 0));
  ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(cc[0], cc[1], 0.05, 0, TAU); ctx.fill();
  // nose shading line
  ctx.strokeStyle = css(mul3(skin, 0.55), 0.7); ctx.lineWidth = 0.0035;
  ctx.beginPath(); const n0 = H_(-0.1, 0.0), n1p = H_(-0.112, -0.03), n2p = H_(-0.098, -0.043); ctx.moveTo(n0[0], n0[1]); ctx.quadraticCurveTo(n1p[0], n1p[1], n2p[0], n2p[1]); ctx.stroke();
  // nostril
  ctx.fillStyle = css(mul3(skin, 0.4)); const ns = H_(-0.108, -0.04); ctx.beginPath(); ctx.ellipse(ns[0], ns[1], 0.008, 0.004, -J.headA, 0, TAU); ctx.fill();
  // ear
  const ec = H_(0.035, -0.01);
  ctx.fillStyle = css(mul3(skin, 0.92)); ctx.beginPath(); ctx.ellipse(ec[0], ec[1], 0.022, 0.034, -J.headA - 0.15, 0, TAU); ctx.fill();
  ctx.strokeStyle = css(mul3(skin, 0.5), 0.8); ctx.lineWidth = 0.004;
  ctx.beginPath(); ctx.ellipse(ec[0] - 0.002, ec[1], 0.012, 0.022, -J.headA - 0.15, -1.2, 2.2); ctx.stroke();
  // hair over back/side of skull + sideburn
  ctx.fillStyle = css([0.52, 0.51, 0.49]);
  smoothShape(ctx, [H_(0.015, 0.07), H_(0.1, 0.058), H_(0.118, 0.0), H_(0.1, -0.07), H_(0.058, -0.1), H_(0.05, -0.04), H_(0.06, 0.02), H_(0.03, 0.035)]); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 0.002;
  for (let i = 0; i < 16; i++) { const a0 = H_(0.03 + i * 0.005, 0.05 - i * 0.004), a1 = H_(0.05 + i * 0.005, -0.03 - i * 0.004); ctx.beginPath(); ctx.moveTo(a0[0], a0[1]); ctx.lineTo(a1[0], a1[1]); ctx.stroke(); }
  // ear (over hair)
  ctx.fillStyle = css(mul3(skin, 0.9)); ctx.beginPath(); ctx.ellipse(ec[0], ec[1], 0.022, 0.034, -J.headA - 0.15, 0, TAU); ctx.fill();
  ctx.strokeStyle = css(mul3(skin, 0.45), 0.9); ctx.lineWidth = 0.004;
  ctx.beginPath(); ctx.ellipse(ec[0] - 0.002, ec[1], 0.012, 0.022, -J.headA - 0.15, -1.2, 2.2); ctx.stroke();
  ctx.strokeStyle = css(mul3(skin, 0.6), 0.6); ctx.lineWidth = 0.0025;
  ctx.beginPath(); ctx.ellipse(ec[0], ec[1], 0.022, 0.034, -J.headA - 0.15, 0, TAU); ctx.stroke();
  // eye (closed-ish, contented) + brow
  const eye = H_(-0.072, 0.004);
  const blink = (fract(A.t / 4.3) < 0.035) ? 1 : 0;
  ctx.strokeStyle = css([0.12, 0.07, 0.05]); ctx.lineWidth = 0.0045;
  ctx.beginPath(); const e0 = H_(-0.084, 0.006), e1 = H_(-0.064, 0.002); ctx.moveTo(e0[0], e0[1]); ctx.quadraticCurveTo(eye[0], eye[1] + 0.006 * (1 - blink) * (CAM.mirror ? -1 : 1) * 0 + 0.004, e1[0], e1[1]); ctx.stroke();
  if (!blink) {
    ctx.fillStyle = css([0.08, 0.05, 0.04]);
    ctx.beginPath(); ctx.ellipse(eye[0] - 0.004, eye[1] - 0.001, 0.0065, 0.0042, -J.headA, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,240,215,0.9)';
    const gl = H_(-0.078, 0.003); ctx.beginPath(); ctx.arc(gl[0], gl[1], 0.0017, 0, TAU); ctx.fill();
  }
  // crow's feet
  ctx.strokeStyle = css(mul3(skin, 0.6), 0.6); ctx.lineWidth = 0.0022;
  ctx.beginPath(); for (let i = -1; i <= 1; i++) { const a0 = H_(-0.058, 0.004 + i * 0.006), a1 = H_(-0.045, 0.006 + i * 0.011); ctx.moveTo(a0[0], a0[1]); ctx.lineTo(a1[0], a1[1]); } ctx.stroke();
  // brow (bushy gray)
  ctx.strokeStyle = css([0.62, 0.6, 0.56]); ctx.lineWidth = 0.009; ctx.lineCap = 'round';
  ctx.beginPath(); const b0 = H_(-0.093, 0.026), b1 = H_(-0.075, 0.034), b2 = H_(-0.05, 0.028); ctx.moveTo(b0[0], b0[1]); ctx.quadraticCurveTo(b1[0], b1[1], b2[0], b2[1]); ctx.stroke();
  // forehead wrinkles
  ctx.strokeStyle = css(mul3(skin, 0.65), 0.5); ctx.lineWidth = 0.0025;
  for (let i = 0; i < 2; i++) { ctx.beginPath(); const f0 = H_(-0.085, 0.05 + i * 0.012), f1 = H_(-0.06, 0.058 + i * 0.012); ctx.moveTo(f0[0], f0[1]); ctx.lineTo(f1[0], f1[1]); ctx.stroke(); }
  // beard
  const beard = [
    H_(0.03, 0.005), H_(0.005, -0.03), H_(-0.04, -0.035), H_(-0.08, -0.048), H_(-0.106, -0.05), H_(-0.122, -0.06),
    H_(-0.112, -0.078), H_(-0.108, -0.11), H_(-0.098, -0.15), H_(-0.07, -0.18), H_(-0.03, -0.175), H_(0.02, -0.14), H_(0.045, -0.09), H_(0.045, -0.035),
  ];
  ctx.fillStyle = css([0.6, 0.58, 0.54]);
  smoothShape(ctx, beard); ctx.fill();
  // mouth gap under mustache
  ctx.strokeStyle = css([0.2, 0.12, 0.1], 0.8); ctx.lineWidth = 0.004;
  ctx.beginPath(); const m0 = H_(-0.104, -0.068), m1 = H_(-0.08, -0.066); ctx.moveTo(m0[0], m0[1]); ctx.lineTo(m1[0], m1[1]); ctx.stroke();
  // beard strands
  const rr = rng(77);
  ctx.lineWidth = 0.0022;
  for (let i = 0; i < 90; i++) {
    const u = rr(), v = rr();
    const p0 = H_(lerp(-0.11, 0.03, u), lerp(-0.17, -0.04, v) + u * 0.03);
    const len = 0.012 + rr() * 0.016;
    const ang = -Math.PI / 2 - 0.4 + rr() * 0.8 - J.headA;
    ctx.strokeStyle = rr() < 0.5 ? 'rgba(255,255,255,0.28)' : 'rgba(40,35,30,0.3)';
    ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p0[0] + Math.cos(ang) * len * 0.5, p0[1] + Math.sin(ang) * len); ctx.stroke();
  }
  // flat cap
  const tw = ctx.createPattern(TWEED, 'repeat'); tw.setTransform(new DOMMatrix([0.03 / 32, 0, 0, 0.03 / 32, 0, 0]));
  ctx.fillStyle = tw;
  smoothShape(ctx, [H_(-0.09, 0.062), H_(-0.03, 0.125), H_(0.06, 0.13), H_(0.12, 0.075), H_(0.118, 0.03), H_(0.06, 0.05), H_(-0.02, 0.065)]); ctx.fill();
  // brim
  ctx.beginPath(); const c0 = H_(-0.07, 0.07), c1 = H_(-0.15, 0.06), c2 = H_(-0.152, 0.048), c3 = H_(-0.06, 0.052);
  ctx.moveTo(c0[0], c0[1]); ctx.quadraticCurveTo(-0 + (c0[0] + c1[0]) / 2, (c0[1] + c1[1]) / 2 + 0.008, c1[0], c1[1]); ctx.lineTo(c2[0], c2[1]); ctx.lineTo(c3[0], c3[1]); ctx.closePath();
  ctx.fillStyle = css([0.17, 0.14, 0.11]); ctx.fill();
  // cap seam
  ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 0.003;
  ctx.beginPath(); const s0 = H_(-0.08, 0.068), s1 = H_(0.0, 0.11), s2 = H_(0.11, 0.06); ctx.moveTo(s0[0], s0[1]); ctx.quadraticCurveTo(s1[0], s1[1], s2[0], s2[1]); ctx.stroke();
}
function drawNearArmAndMug(ctx, J, A) {
  const plaid = ctx.createPattern(PLAID, 'repeat');
  plaid.setTransform(new DOMMatrix([0.05 / 64, 0, 0, 0.05 / 64, 0, 0]).rotate(0, 0, 30));
  // mug first (hands wrap around)
  drawMug(ctx, J);
  ctx.fillStyle = plaid;
  const sh = [J.shoulder[0] + 0.02, J.shoulder[1] - 0.02];
  // upper arm
  capsule(ctx, sh[0], sh[1], 0.058, J.elbow[0], J.elbow[1], 0.048); ctx.fill();
  // forearm (rolled sleeve to near wrist)
  const wr = [J.mug[0] + 0.055, J.mug[1] - 0.015];
  const sl = lerp2(J.elbow, wr, 0.62);
  capsule(ctx, J.elbow[0], J.elbow[1], 0.046, sl[0], sl[1], 0.04); ctx.fill();
  // sleeve cuff fold
  ctx.fillStyle = css([0.4, 0.08, 0.06]);
  capsule(ctx, sl[0] + 0.008, sl[1] - 0.004, 0.041, sl[0] - 0.01, sl[1] + 0.004, 0.041); ctx.fill();
  // forearm skin
  ctx.fillStyle = css([0.58, 0.43, 0.35]);
  capsule(ctx, sl[0], sl[1], 0.032, wr[0], wr[1], 0.028); ctx.fill();
  // hand wrapped around mug: back of hand + fingers
  const mx = J.mug[0], my = J.mug[1], ma = J.mugA;
  ctx.save(); ctx.translate(mx, my); ctx.rotate(ma);
  ctx.fillStyle = css([0.6, 0.45, 0.37]);
  ctx.beginPath(); ctx.ellipse(0.03, -0.005, 0.042, 0.032, 0.2, 0, TAU); ctx.fill();
  // thumb over the rim
  capsule(ctx, 0.03, 0.03, 0.012, -0.012, 0.052, 0.0105); ctx.fill();
  for (let i = 0; i < 4; i++) {
    capsule(ctx, 0.015, 0.018 - i * 0.017, 0.011, -0.045, 0.012 - i * 0.016, 0.0095); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(60,25,15,0.5)'; ctx.lineWidth = 0.0025;
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(0.0, 0.01 - i * 0.017); ctx.lineTo(-0.045, 0.004 - i * 0.016); ctx.stroke(); }
  // knuckle highlight
  ctx.fillStyle = 'rgba(255,220,190,0.12)'; ctx.beginPath(); ctx.ellipse(0.03, 0.01, 0.025, 0.01, 0.2, 0, TAU); ctx.fill();
  ctx.restore();
}
function drawMug(ctx, J) {
  ctx.save(); ctx.translate(J.mug[0], J.mug[1]); ctx.rotate(J.mugA);
  const w = 0.088, h = 0.105;
  // handle (toward man, +x)
  ctx.strokeStyle = css([0.13, 0.24, 0.42]); ctx.lineWidth = 0.012;
  ctx.beginPath(); ctx.ellipse(w / 2 + 0.012, 0.0, 0.022, 0.03, 0, -Math.PI / 2, Math.PI / 2); ctx.stroke();
  // body
  const g = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
  g.addColorStop(0, css([0.2, 0.34, 0.58])); g.addColorStop(0.35, css([0.14, 0.26, 0.47])); g.addColorStop(1, css([0.07, 0.12, 0.24]));
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(-w / 2, h / 2); ctx.lineTo(w / 2, h / 2); ctx.lineTo(w / 2, -h / 2 + 0.008); ctx.quadraticCurveTo(w / 2, -h / 2, w / 2 - 0.008, -h / 2); ctx.lineTo(-w / 2 + 0.008, -h / 2); ctx.quadraticCurveTo(-w / 2, -h / 2, -w / 2, -h / 2 + 0.008); ctx.closePath(); ctx.fill();
  // speckles
  const r = rng(3);
  ctx.fillStyle = 'rgba(235,240,250,0.75)';
  for (let i = 0; i < 40; i++) { ctx.beginPath(); ctx.arc(-w / 2 + r() * w, -h / 2 + r() * h, 0.0012 + r() * 0.0012, 0, TAU); ctx.fill(); }
  // rim
  ctx.fillStyle = css([0.06, 0.08, 0.14]); ctx.fillRect(-w / 2 - 0.002, h / 2 - 0.006, w + 0.004, 0.008);
  // specular streak
  ctx.fillStyle = 'rgba(255,235,200,0.35)'; ctx.fillRect(-w / 2 + 0.012, -h / 2 + 0.012, 0.007, h - 0.03);
  ctx.restore();
}

// ---------- dog ----------
function dogAnim(t) {
  let lift = 0; for (const e of EVENTS.dogLift) lift = Math.max(lift, bump(t, e.t, e.d, 0.45));
  const ear = 0.5 + 0.5 * Math.sin(t * 0.7) > 0.97 ? 1 : 0;
  const tail = Math.max(0, Math.sin(t * 2.7)) * (fract(t / 9) < 0.3 ? 1 : 0);
  const breath = Math.sin(t * TAU / 2.8);
  return { lift, ear, tail, breath };
}
function drawDog(ctx, A) {
  const fur = [0.62, 0.5, 0.36], furD = [0.45, 0.33, 0.21];
  const br = A.breath * 0.006;
  // tail
  ctx.strokeStyle = css(furD); ctx.lineWidth = 0.05; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0.42, 0.08); ctx.quadraticCurveTo(0.58, 0.03 + A.tail * 0.05, 0.7, 0.03 + A.tail * 0.08); ctx.stroke();
  // back leg (folded)
  ctx.fillStyle = css(furD);
  ctx.beginPath(); ctx.ellipse(0.32, 0.1, 0.13, 0.09, -0.2, 0, TAU); ctx.fill();
  // body
  ctx.fillStyle = css(fur);
  ctx.beginPath();
  ctx.moveTo(-0.2, 0.05);
  ctx.quadraticCurveTo(-0.26, 0.2 + br, -0.12, 0.28 + br);
  ctx.quadraticCurveTo(0.15, 0.31 + br, 0.38, 0.24 + br);
  ctx.quadraticCurveTo(0.5, 0.18, 0.46, 0.06);
  ctx.quadraticCurveTo(0.2, -0.005, -0.2, 0.05);
  ctx.closePath(); ctx.fill();
  // belly fur fringe
  ctx.strokeStyle = css([0.72, 0.52, 0.28], 0.5); ctx.lineWidth = 0.008;
  for (let i = 0; i < 12; i++) { const x = -0.15 + i * 0.05; ctx.beginPath(); ctx.moveTo(x, 0.06); ctx.lineTo(x + 0.01, 0.025); ctx.stroke(); }
  // front legs extended
  ctx.fillStyle = css(fur);
  capsule(ctx, -0.16, 0.06, 0.045, -0.52, 0.03, 0.032); ctx.fill();
  ctx.fillStyle = css(mul3(fur, 0.85));
  capsule(ctx, -0.13, 0.05, 0.04, -0.47, 0.025, 0.03); ctx.fill();
  // paws
  ctx.fillStyle = css([0.66, 0.54, 0.4]);
  ctx.beginPath(); ctx.ellipse(-0.55, 0.028, 0.045, 0.028, 0, 0, TAU); ctx.fill();
  // head (rises on a stretching neck when startled)
  const lift = A.lift;
  const hc = [lerp(-0.33, -0.31, lift), lerp(0.14, 0.31, lift)];
  const ha = lift * 0.22;
  ctx.fillStyle = css(fur);
  // neck from chest to head
  ctx.beginPath();
  ctx.moveTo(-0.1, 0.27 + br); ctx.quadraticCurveTo(hc[0] + 0.12, hc[1] + 0.12, hc[0] + 0.03, hc[1] + 0.07);
  ctx.lineTo(hc[0] - 0.02, hc[1] - 0.06); ctx.quadraticCurveTo(-0.2, 0.06, -0.12, 0.05); ctx.closePath(); ctx.fill();
  ctx.save();
  ctx.translate(hc[0], hc[1]); ctx.rotate(-ha); ctx.translate(0.33, -0.14);
  // skull
  ctx.beginPath(); ctx.ellipse(-0.33, 0.14, 0.1, 0.085, 0.15, 0, TAU); ctx.fill();
  // snout
  ctx.beginPath(); ctx.moveTo(-0.38, 0.17); ctx.quadraticCurveTo(-0.5, 0.15, -0.52, 0.09); ctx.quadraticCurveTo(-0.5, 0.06, -0.4, 0.07); ctx.closePath(); ctx.fill();
  // nose
  ctx.fillStyle = css([0.06, 0.04, 0.03]); ctx.beginPath(); ctx.ellipse(-0.515, 0.1, 0.018, 0.014, 0, 0, TAU); ctx.fill();
  // eye
  ctx.fillStyle = css([0.05, 0.03, 0.02]); ctx.beginPath();
  if (lift > 0.3) ctx.ellipse(-0.39, 0.165, 0.011, 0.01, 0, 0, TAU); else ctx.ellipse(-0.39, 0.162, 0.012, 0.003, 0.1, 0, TAU);
  ctx.fill();
  if (lift > 0.3) { ctx.fillStyle = 'rgba(255,230,190,0.8)'; ctx.beginPath(); ctx.arc(-0.393, 0.167, 0.0025, 0, TAU); ctx.fill(); }
  // ear
  ctx.fillStyle = css(furD);
  const earA = A.ear * 0.25 + lift * 0.35;
  ctx.save(); ctx.translate(-0.29, 0.2); ctx.rotate(earA);
  ctx.beginPath(); ctx.moveTo(0.0, 0.0); ctx.quadraticCurveTo(0.06, -0.02, 0.05, -0.12); ctx.quadraticCurveTo(0.0, -0.13, -0.03, -0.06); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.restore();
  // fur strokes
  ctx.strokeStyle = css([0.75, 0.55, 0.3], 0.25); ctx.lineWidth = 0.006;
  for (let i = 0; i < 20; i++) { const x = -0.1 + i * 0.024; ctx.beginPath(); ctx.moveTo(x, 0.26 + br - Math.abs(x - 0.1) * 0.15); ctx.lineTo(x + 0.02, 0.24 + br - Math.abs(x - 0.1) * 0.15); ctx.stroke(); }
}

// ---------- lantern ----------
function drawLantern(ctx) {
  const L = S.lamp;
  const top = [0.45, HSE.ceilY, L.z];
  // chain
  const pt = P(top[0], top[1], top[2]), pl = P(L.x, L.y + 0.16, L.z);
  if (!pt || !pl) return;
  ctx.strokeStyle = css(add3([0.05, 0.045, 0.04], mul3(LAMP_COL, 0.15))); ctx.lineWidth = Math.max(1, 0.008 * pl[2]);
  const n = 14;
  for (let i = 0; i < n; i++) {
    const u0 = i / n, u1 = (i + 0.8) / n;
    const x0 = lerp(pt[0], pl[0], u0), y0 = lerp(pt[1], pl[1], u0), x1 = lerp(pt[0], pl[0], u1), y1 = lerp(pt[1], pl[1], u1);
    ctx.beginPath();
    if (i % 2) { ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); }
    else ctx.ellipse((x0 + x1) / 2, (y0 + y1) / 2, Math.max(0.6, 0.006 * pl[2]), Math.abs(y1 - y0) / 2 + 0.5, Math.atan2(x1 - x0, y1 - y0) * -1, 0, TAU);
    ctx.stroke();
  }
  // lantern body in local coords with swing rotation
  const X = localXform(L.x, L.y, L.z); if (!X) return;
  ctx.save(); setX(ctx, X); ctx.rotate(-(L.phi || 0) * (CAM.mirror ? -1 : 1));
  const metal = css(add3([0.04, 0.035, 0.03], mul3(LAMP_COL, 0.12)));
  // glow inside glass
  const gg = ctx.createRadialGradient(0, 0, 0, 0, 0, 0.11);
  gg.addColorStop(0, css([1, 0.98, 0.9])); gg.addColorStop(0.25, css([1, 0.85, 0.55])); gg.addColorStop(1, css([0.95, 0.55, 0.22]));
  ctx.fillStyle = gg;
  ctx.beginPath(); ctx.moveTo(-0.07, -0.1); ctx.lineTo(0.07, -0.1); ctx.lineTo(0.085, 0.09); ctx.lineTo(-0.085, 0.09); ctx.closePath(); ctx.fill();
  // bulb filament core
  ctx.fillStyle = 'rgba(255,255,250,1)'; ctx.beginPath(); ctx.ellipse(0, -0.005, 0.025, 0.04, 0, 0, TAU); ctx.fill();
  // frame
  ctx.fillStyle = metal;
  ctx.beginPath(); ctx.moveTo(-0.1, 0.09); ctx.lineTo(0.1, 0.09); ctx.lineTo(0.03, 0.15); ctx.lineTo(-0.03, 0.15); ctx.closePath(); ctx.fill();
  ctx.fillRect(-0.02, 0.15, 0.04, 0.02);
  ctx.fillRect(-0.09, -0.125, 0.18, 0.025);
  ctx.fillRect(-0.05, -0.15, 0.1, 0.025);
  ctx.lineWidth = 0.012; ctx.strokeStyle = metal;
  ctx.beginPath(); ctx.moveTo(-0.075, -0.1); ctx.lineTo(-0.088, 0.09); ctx.moveTo(0.075, -0.1); ctx.lineTo(0.088, 0.09); ctx.moveTo(0, -0.1); ctx.lineTo(0, 0.09); ctx.stroke();
  // ring
  ctx.lineWidth = 0.008; ctx.beginPath(); ctx.arc(0, 0.18, 0.015, 0, TAU); ctx.stroke();
  ctx.restore();
  // halo
  const p = P(L.x, L.y, L.z);
  const R = 0.9 * p[2];
  const hg = ctx.createRadialGradient(p[0], p[1], 0, p[0], p[1], R);
  const I = L.I / 2.2;
  hg.addColorStop(0, css(mul3([1, 0.75, 0.45], 0.55 * I))); hg.addColorStop(0.2, css(mul3([1, 0.6, 0.3], 0.18 * I))); hg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = hg; ctx.fillRect(p[0] - R, p[1] - R, 2 * R, 2 * R); ctx.restore();
}

// ---------- chimes & ferns ----------
function drawChimes(ctx) {
  const x0 = -3.35, z = 13.4, y0 = HSE.ceilY;
  const sw = 0.12 * fbm1(S.t * 0.9, 31) * (0.5 + S.gust);
  const ps = P(x0, y0, z); if (!ps) return;
  ctx.save();
  const s = ps[2];
  ctx.strokeStyle = css(add3([0.05, 0.05, 0.05], mul3(LAMP_COL, 0.05))); ctx.lineWidth = Math.max(0.6, 0.003 * s);
  const hub = [x0 + Math.sin(sw) * 0.25, y0 - 0.25];
  const ph = P(hub[0], hub[1], z);
  ctx.beginPath(); ctx.moveTo(ps[0], ps[1]); ctx.lineTo(ph[0], ph[1]); ctx.stroke();
  for (let i = 0; i < 5; i++) {
    const ox = (i - 2) * 0.035;
    const a = sw * 1.4 + 0.12 * fbm1(S.t * 1.7 + i * 3, 40 + i);
    const len = 0.22 + i * 0.05 - Math.abs(i - 2) * 0.04;
    const top = [hub[0] + ox, hub[1] - 0.03], bot = [top[0] + Math.sin(a) * len, top[1] - Math.cos(a) * len];
    const pa = P(top[0], top[1], z), pb = P(bot[0], bot[1], z);
    const lit = lampIrr(top[0], top[1], z, 0.5, 0, -0.5);
    ctx.strokeStyle = css(add3([0.12, 0.12, 0.13], mul3(LAMP_COL, lit * 0.6 + 0.05)));
    ctx.lineWidth = Math.max(0.8, 0.014 * s);
    ctx.beginPath(); ctx.moveTo(pa[0], pa[1]); ctx.lineTo(pb[0], pb[1]); ctx.stroke();
    ctx.strokeStyle = css(mul3([1, 0.85, 0.6], clamp(lit * 0.9 + 0.08)), 0.9); ctx.lineWidth = Math.max(0.5, 0.004 * s);
    ctx.beginPath(); ctx.moveTo(pa[0] - 0.004 * s, pa[1]); ctx.lineTo(pb[0] - 0.004 * s, pb[1]); ctx.stroke();
  }
  ctx.restore();
}
function drawFern(ctx, x, z) {
  const y0 = HSE.ceilY - 0.45;
  const pc = P(x, y0, z); if (!pc) return;
  const s = pc[2];
  // hanger lines
  const ph = P(x, HSE.ceilY, z);
  ctx.strokeStyle = 'rgba(20,18,16,0.8)'; ctx.lineWidth = Math.max(0.5, 0.004 * s);
  ctx.beginPath(); ctx.moveTo(ph[0], ph[1]); ctx.lineTo(pc[0] - 0.12 * s, pc[1]); ctx.moveTo(ph[0], ph[1]); ctx.lineTo(pc[0] + 0.12 * s, pc[1]); ctx.stroke();
  // basket
  const lit = lampIrr(x, y0, z, 0, 0.3, -1) * 0.7 + 0.03;
  ctx.fillStyle = css(shade([0.35, 0.24, 0.14], lit, 0.4));
  ctx.beginPath(); ctx.ellipse(pc[0], pc[1] + 0.05 * s, 0.14 * s, 0.1 * s, 0, 0, Math.PI); ctx.fill();
  // fronds
  const r = rng(Math.floor(x * 100) + 7);
  ctx.lineCap = 'round';
  for (let i = 0; i < 26; i++) {
    const a = -Math.PI / 2 + (r() - 0.5) * 3.0;
    const len = (0.25 + r() * 0.35) * s;
    const sw = Math.sin(S.t * 1.3 + i) * 0.04 * (0.5 + S.gust);
    const x0 = pc[0] + (r() - 0.5) * 0.15 * s, y0s = pc[1] - 0.01 * s;
    const ex = x0 + Math.cos(a + sw) * len * 0.8, ey = y0s - Math.sin(a) * len * 0.3 + len * 0.55;
    const col = shade(mix3([0.06, 0.15, 0.06], [0.1, 0.22, 0.08], r()), lit * 1.3, 0.4);
    ctx.strokeStyle = css(col); ctx.lineWidth = Math.max(0.7, 0.012 * s);
    ctx.beginPath(); ctx.moveTo(x0, y0s); ctx.quadraticCurveTo(x0 + (ex - x0) * 0.6, y0s - 0.15 * s, ex, ey); ctx.stroke();
    // leaflets
    ctx.lineWidth = Math.max(0.5, 0.006 * s);
    for (let k = 1; k < 7; k++) {
      const u = k / 7;
      const qx = lerp(x0, ex, u), qy = lerp(y0s - 0.1 * s * (1 - u) * u * 4, ey, u);
      ctx.beginPath(); ctx.moveTo(qx, qy); ctx.lineTo(qx - 0.03 * s * (1 - u), qy + 0.02 * s); ctx.moveTo(qx, qy); ctx.lineTo(qx + 0.03 * s * (1 - u), qy + 0.02 * s); ctx.stroke();
    }
  }
}

// ---------- side table with coffee pot ----------
function drawTable(ctx) {
  const x = 2.32, z = 15.0, y = HSE.floorY;
  const X = localXform(x, y, z); if (!X) return;
  const lit = lampIrr(x, y + 0.6, z, -0.6, 0.5, -0.6) * 0.8;
  ctx.save(); setX(ctx, X);
  ctx.fillStyle = css(shade([0.3, 0.19, 0.11], lit, 0.5));
  ctx.fillRect(-0.24, 0.52, 0.48, 0.035);
  for (const lx of [-0.2, 0.17]) ctx.fillRect(lx, 0, 0.035, 0.52);
  ctx.fillRect(-0.2, 0.2, 0.4, 0.02);
  // enamel coffee pot
  ctx.fillStyle = css(shade([0.14, 0.26, 0.46], lit * 1.1, 0.5));
  ctx.beginPath(); ctx.moveTo(-0.08, 0.555); ctx.lineTo(0.06, 0.555); ctx.lineTo(0.045, 0.74); ctx.lineTo(-0.065, 0.74); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.ellipse(-0.01, 0.75, 0.04, 0.02, 0, 0, TAU); ctx.fill();
  ctx.lineWidth = 0.012; ctx.strokeStyle = ctx.fillStyle;
  ctx.beginPath(); ctx.moveTo(-0.07, 0.62); ctx.lineTo(-0.13, 0.7); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(0.075, 0.66, 0.03, 0.05, 0, -Math.PI / 2, Math.PI / 2); ctx.stroke();
  ctx.fillStyle = 'rgba(255,230,190,0.25)'; ctx.fillRect(-0.06, 0.57, 0.012, 0.15);
  // book
  ctx.fillStyle = css(shade([0.35, 0.12, 0.08], lit, 0.5)); ctx.fillRect(0.08, 0.555, 0.15, 0.035);
  ctx.fillStyle = css(shade([0.8, 0.75, 0.62], lit, 0.5)); ctx.fillRect(0.085, 0.562, 0.14, 0.02);
  ctx.restore();
}

// ---------- steam & breath ----------
function drawSteam(ctx, t) {
  const A = manAnim(t);
  const rate = 16, life = 3.2;
  for (let k = Math.floor((t - life) * rate); k <= Math.floor(t * rate); k++) {
    const t0 = (k + h1(k * 3 + 1) * 0.8) / rate;
    const age = t - t0; if (age < 0 || age > life) continue;
    const A0 = manAnim(t0);
    if (A0.sip > 0.6) continue; // steam blocked when at mouth
    const J0 = manJoints(A0);
    const top = mugTopLocal(J0);
    const rk = A0.rock;
    // local -> world (approx ignore rocking rotation)
    let wx = MAN.x + top[0] - rk * 0.9, wy = HSE.floorY + top[1], wz = MAN.z - 0.02;
    const swirl = 0.025 * Math.sin(age * 2.2 + k * 1.7) * age + 0.04 * n1(t0 * 0.7 + age * 0.5, 9) * age;
    wx += swirl - age * 0.02 * (0.5 + S.gust);
    wy += age * 0.075 - age * age * 0.004;
    const p = P(wx, wy, wz); if (!p) continue;
    const r = (0.008 + age * 0.022) * p[2];
    const a = 0.13 * Math.min(1, age * 3) * Math.pow(1 - age / life, 1.4) * (1 - A.sip * 0.6);
    const lit = clamp(lampIrr(wx, wy, wz, 0, 0, 0) * 0.0 + 1);
    const c = add3(mul3([1.0, 0.86, 0.7], 0.75), mul3(FLASH_COL, S.F * 0.4));
    const g = ctx.createRadialGradient(p[0], p[1], 0, p[0], p[1], r);
    g.addColorStop(0, css(c, a)); g.addColorStop(1, css(c, 0));
    ctx.fillStyle = g; ctx.fillRect(p[0] - r, p[1] - r, 2 * r, 2 * r);
  }
  // breath vapor on exhale
  for (const e of EVENTS.exhale) {
    const age = t - e.t; if (age < 0 || age > 3) continue;
    for (let k = 0; k < 14; k++) {
      const a0 = age - k * 0.04; if (a0 < 0) continue;
      const J = manJoints(manAnim(e.t));
      const mouth = headPt(J, [-0.12, -0.065]);
      const wx = MAN.x + mouth[0] - a0 * 0.16 - 0.02 * k * 0, wy = HSE.floorY + mouth[1] + a0 * 0.04 + 0.01 * Math.sin(k), wz = MAN.z - 0.03;
      const p = P(wx, wy, wz); if (!p) continue;
      const r = (0.01 + a0 * 0.07) * p[2];
      const al = 0.05 * Math.pow(1 - a0 / 3, 2) * Math.min(1, a0 * 6);
      const g = ctx.createRadialGradient(p[0], p[1], 0, p[0], p[1], r);
      g.addColorStop(0, css([0.95, 0.85, 0.72], al)); g.addColorStop(1, css([0.95, 0.85, 0.72], 0));
      ctx.fillStyle = g; ctx.fillRect(p[0] - r, p[1] - r, 2 * r, 2 * r);
    }
  }
}

// ---------- render man into CH, mask into MANMASK ----------
let MAN_X = null, MAN_BBOX = null, DOG_X = null;
function prepareMan(t) {
  const A = manAnim(t), J = manJoints(A);
  const R = 1.0, th = A.rock;
  const X0 = localXform(MAN.x - R * th, HSE.floorY, MAN.z);
  MAN_X = null; if (!X0) return;
  // rocking: rotate about (0,R) in local
  const c = Math.cos(th), s = Math.sin(th);
  // local' = Rot(th) about (0,R): x' = x c - (y-R) s ; y' = x s + (y-R) c + R
  const X = { s: X0.s, a: X0.a, d: X0.d, e: X0.e, f: X0.f };
  // compose into a full matrix for setTransform
  const M = new DOMMatrix([X0.a, 0, 0, X0.d, X0.e, X0.f]).translate(0, R).rotate(th * 180 / Math.PI).translate(0, -R);
  const XM = { s: X0.s, M };
  const bbox = bboxAround(X0, -0.75, -0.05, 0.62, 1.48);
  MAN_BBOX = bbox; MAN_X = XM;
  const ch = CH.getContext('2d');
  ch.setTransform(1, 0, 0, 1, 0, 0); ch.globalCompositeOperation = 'source-over'; ch.clearRect(0, 0, W, H);
  if (!bbox) return;
  const LXp = lightParams(MAN.x, HSE.floorY + 1.0, MAN.z, X0, {});
  const LXfar = lightParams(MAN.x, HSE.floorY + 0.8, MAN.z + 0.2, X0, { amb: 0.8, lamp: 0.55, rim: 0.004 });
  const Xs = { a: 1, d: 1, e: 0, f: 0 };
  const run = (fn, L) => litGroup(ch, Xs, bbox, c2 => { c2.setTransform(M); fn(c2); }, L);
  run(c2 => drawChairBack(c2, true), LXfar);
  run(c2 => { drawFarLeg(c2, J); drawFarArm(c2, J); }, LXfar);
  run(c2 => drawChairBack(c2, false), Object.assign({}, LXfar, { rimA: LXfar.rimA * 0.6 }));
  run(c2 => drawTorso(c2, J, A), LXp);
  run(c2 => drawNearLeg(c2, J), LXp);
  run(c2 => drawChairFront(c2), LXp);
  run(c2 => drawHead(c2, J, A), Object.assign({}, LXp, { rimW: LXp.rimW * 0.8, shadowW: LXp.shadowW * 0.6 }));
  run(c2 => drawNearArmAndMug(c2, J, A), LXp);
  // mask for shadows
  const mm = MANMASK.getContext('2d');
  mm.setTransform(1, 0, 0, 1, 0, 0); mm.clearRect(0, 0, W, H);
  mm.drawImage(CH, 0, 0);
}
let DOG_CANVAS = null;
function prepareDog(t, ctx) {
  const A = dogAnim(t);
  const X = localXform(DOG.x, HSE.floorY, DOG.z); if (!X) return;
  const bbox = bboxAround(X, -0.65, -0.03, 0.75, 0.45); if (!bbox) return;
  const LXd = lightParams(DOG.x, HSE.floorY + 0.2, DOG.z, X, { rim: 0.01, shadow: 0.03 });
  litGroup(ctx, X, bbox, c2 => drawDog(c2, A), LXd);
}
// affine from 3 source screen pts to 3 dest screen pts
function affineFrom3(s, d) {
  const [x0, y0] = s[0], [x1, y1] = s[1], [x2, y2] = s[2];
  const det = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0);
  if (Math.abs(det) < 1e-9) return null;
  const solve = (u0, u1, u2) => {
    const a = ((u1 - u0) * (y2 - y0) - (u2 - u0) * (y1 - y0)) / det;
    const b = ((x1 - x0) * (u2 - u0) - (x2 - x0) * (u1 - u0)) / det;
    return [a, b, u0 - a * x0 - b * y0];
  };
  const X = solve(d[0][0], d[1][0], d[2][0]), Y = solve(d[0][1], d[1][1], d[2][1]);
  return [X[0], Y[0], X[1], Y[1], X[2], Y[2]];
}
function shadowXform(plane) {
  // map man's plane (z = MAN.z) screen -> shadow on plane ('wall' z=16 or 'floor' y=floorY)
  const L = S.lamp;
  const src = [], dst = [];
  for (const [lx, ly] of [[-0.5, 0.2], [0.4, 0.2], [0.0, 1.3]]) {
    const w = [MAN.x + lx, HSE.floorY + ly, MAN.z];
    const ps = P(w[0], w[1], w[2]);
    let k;
    if (plane === 'wall') k = (HSE.wall - L.z) / (w[2] - L.z);
    else { if (w[1] >= L.y - 0.05) return null; k = (L.y - HSE.floorY) / (L.y - w[1]); }
    const sh = [L.x + (w[0] - L.x) * k, L.y + (w[1] - L.y) * k, L.z + (w[2] - L.z) * k];
    const pd = P(sh[0], sh[1], sh[2]);
    if (!ps || !pd) return null;
    src.push([ps[0], ps[1]]); dst.push([pd[0], pd[1]]);
  }
  return affineFrom3(src, dst);
}
function wallShadows(lt) {
  if (!MAN_X) return;
  const M = shadowXform('wall'); if (!M) return;
  lt.save();
  lt.globalCompositeOperation = 'destination-out';
  lt.setTransform(M[0], M[1], M[2], M[3], M[4], M[5]);
  const sc = Math.hypot(M[0], M[1]);
  lt.filter = `blur(${Math.max(2, 10 * sc * MAN_X.s / 500).toFixed(1)}px)`;
  lt.globalAlpha = 0.85;
  lt.drawImage(MANMASK, 0, 0);
  lt.restore();
}
function wallShadowDark(ctx) {
  if (!MAN_X) return;
  const M = shadowXform('wall'); if (!M) return;
  const sc = Math.hypot(M[0], M[1]);
  ctx.save();
  ctx.setTransform(M[0], M[1], M[2], M[3], M[4], M[5]);
  ctx.filter = `blur(${Math.max(3, 9 / sc).toFixed(1)}px) brightness(0)`;
  ctx.globalAlpha = 0.5 * clamp(S.lamp.I / 2.2);
  ctx.drawImage(MANMASK, 0, 0);
  ctx.restore();
}
function floorShadows(ctx) {
  // contact shadows: under chair, under dog, under table
  const blob = (x, z, rx, rz, a) => {
    const pts = []; for (let i = 0; i < 24; i++) { const an = i / 24 * TAU; pts.push([x + Math.cos(an) * rx, HSE.floorY + 0.002, z + Math.sin(an) * rz]); }
    ctx.save(); const p = P(x, HSE.floorY, z); ctx.filter = `blur(${Math.max(2, 0.06 * (p ? p[2] : 50)).toFixed(1)}px)`;
    if (polyPath(ctx, pts)) { ctx.fillStyle = `rgba(0,0,0,${a})`; ctx.fill(); }
    ctx.restore();
  };
  blob(MAN.x + 0.25, MAN.z + 0.15, 0.55, 0.35, 0.55);
  blob(DOG.x + 0.1, DOG.z, 0.6, 0.25, 0.5);
  blob(2.32, 15.05, 0.3, 0.22, 0.45);
  // projected man shadow onto floor (lamp from front-left -> falls back-right)
  if (MAN_X) {
    const M = shadowXform('floor');
    if (M) {
      ctx.save(); ctx.setTransform(M[0], M[1], M[2], M[3], M[4], M[5]);
      ctx.globalAlpha = 0.45; ctx.filter = 'blur(8px) brightness(0)';
      ctx.drawImage(MANMASK, 0, 0); ctx.restore();
    }
  }
}

// ---------- porch objects draw (called inside renderScene) ----------
function drawPorchObjects(ctx, t) {
  // back-to-front: table (15.0), man (14.75), dog (14.3), lantern (13.9), chimes (13.4), ferns (13.25)
  drawTable(ctx);
  if (MAN_BBOX) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(CH, MAN_BBOX[0], MAN_BBOX[1], MAN_BBOX[2], MAN_BBOX[3], MAN_BBOX[0], MAN_BBOX[1], MAN_BBOX[2], MAN_BBOX[3]); ctx.restore(); }
  ctx.save(); drawSteam(ctx, t); ctx.restore();
  ctx.save(); prepareDog(t, ctx); ctx.restore();
  ctx.save(); drawLantern(ctx); ctx.restore();
  ctx.save(); drawChimes(ctx); ctx.restore();
  ctx.save(); drawFern(ctx, -4.95, 13.3); drawFern(ctx, 4.95, 13.3); ctx.restore();
}
