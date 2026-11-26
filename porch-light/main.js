// ---------- timeline, camera, frame orchestration ----------
'use strict';
const DUR = 78;
const NF = Math.round(DUR * FPS);

const SHOTS = [
  { id: 'A', t0: 0, t1: 24, k0: { x: 0.7, y: 2.4, z: -15.5, f: 1850, pitch: 0.035 }, k1: { x: 0.95, y: 1.78, z: 5.0, f: 2050, pitch: 0.004 },
    ease: u => 0.35 * u + 0.65 * easeInOutSine(u), ap: 0.006, shake: 1, lens: 0.9, sheet: 0.85 },
  { id: 'B', t0: 24, t1: 38, k0: { x: 1.32, y: 1.38, z: 8.7, f: 2100, pitch: -0.045 }, k1: { x: 0.8, y: 1.4, z: 9.1, f: 2140, pitch: -0.045 },
    ease: u => 0.5 * u + 0.5 * easeInOutSine(u), ap: 0.022, shake: 0.7, lens: 0.12, sheet: 0.45,
    focusFn: (t) => lerp(HSE.front - cameraBase(t).z, MAN.z - cameraBase(t).z, smoother((t - 25.2) / 2.2)) },
  { id: 'C', t0: 38, t1: 45, k0: { x: -0.12, y: 0.46, z: 8.35, f: 1750, pitch: 0.43 }, k1: { x: -0.08, y: 0.5, z: 8.55, f: 1700, pitch: -0.035 },
    ease: u => smoother((u - 0.36) / 0.52) * 0.96 + u * 0.04, ap: 0.02, shake: 0.3, lens: 0.0, sheet: 0.3,
    focusFn: (t) => lerp(2.2, 6.3, smoother((t - 40.9) / 2.6)) },
  { id: 'D', t0: 45, t1: 58, k0: { x: 1.34, y: 1.6, z: 11.95, f: 2850, pitch: -0.04 }, k1: { x: 1.27, y: 1.61, z: 12.12, f: 2900, pitch: -0.04 },
    ease: u => 0.5 * u + 0.5 * easeInOutSine(u), ap: 0.045, shake: 0.5, lens: 0.0, sheet: 0.22, focusFn: (t) => MAN.z - cameraBase(t).z },
  { id: 'E', t0: 58, t1: 78, k0: { x: 0.98, y: 1.52, z: 8.4, f: 2350, pitch: -0.012 }, k1: { x: 0.55, y: 3.95, z: -13.5, f: 1750, pitch: 0.075 },
    ease: u => easeInOutSine(u), ap: 0.006, shake: 0.9, lens: 0.8, sheet: 0.8 },
];
function cameraBase(t) { const s = shotAt(t); const u = s.ease(clamp((t - s.t0) / (s.t1 - s.t0))); return { z: lerp(s.k0.z, s.k1.z, u) }; }
function shotAt(t) { for (const s of SHOTS) if (t < s.t1) return s; return SHOTS[SHOTS.length - 1]; }
function cameraAt(t) {
  const s = shotAt(t);
  const u = s.ease(clamp((t - s.t0) / (s.t1 - s.t0)));
  const c = {};
  for (const k of ['x', 'y', 'z', 'f', 'pitch']) c[k] = lerp(s.k0[k], s.k1[k], u);
  const sh = s.shake;
  c.x += 0.014 * sh * fbm1(t * 0.45, 101);
  c.y += 0.011 * sh * fbm1(t * 0.55, 102);
  c.pitch += 0.0016 * sh * fbm1(t * 0.6, 103);
  c.yaw = 0.0016 * sh * fbm1(t * 0.5, 104);
  c.roll = 0.0022 * sh * fbm1(t * 0.38, 105);
  c.shot = s;
  // focus distance (camera-space depth)
  if (s.focusFn) c.focus = s.focusFn(t);
  else c.focus = Math.max(4, 14.6 - c.z);
  c.aperture = s.ap;
  c.mirror = false;
  return c;
}

// character/event timeline (shared with audio)
const EVENTS = {
  sips: [{ t: 27.4, d: 3.8 }, { t: 50.0, d: 3.9 }],
  lookUp: [{ t: 35.0, d: 2.9 }],
  dogLift: [{ t: 34.95, d: 2.8 }],
  exhale: [{ t: 54.3 }],
  fadeIn: [0, 4.5], fadeOut: [72.8, 77.2],
  title: [5.2, 11.4],
};

function frameState(t) {
  S.t = t;
  const fl = flashAt(t);
  S.F = fl.F; S.bolt = fl.bolt; S.boltA = fl.boltA;
  S.gust = windAt(t);
  S.windOff = 1.4 * t + 2.2 * fbm1(t * 0.15, 61, 2) * 3;
  S.windV = (1.4 * (t + 0.01) + 6.6 * fbm1((t + 0.01) * 0.15, 61, 2) - (1.4 * t + 6.6 * fbm1(t * 0.15, 61, 2))) / 0.01;
  const phi = 0.06 * fbm1(t * 0.45, 21) * (0.6 + S.gust) + 0.018 * Math.sin(t * 2.1);
  const chain = 0.5;
  S.lamp.x = 0.45 + chain * Math.sin(phi);
  S.lamp.y = HSE.ceilY - chain * Math.cos(phi) - 0.14;
  S.lamp.z = 13.75;
  S.lamp.phi = phi;
  let I = 2.2 * (1 + 0.02 * n1(t * 11, 8) + 0.012 * n1(t * 37, 9));
  // power flicker after the close strike
  const dt = t - 34.62;
  if (dt > 0 && dt < 0.9) {
    const k = Math.floor(dt * 24);
    const v = [0.25, 0.9, 0.15, 0.6, 1.1, 0.4, 0.95, 0.7, 1.0, 0.85, 1.0, 0.92, 1.0][k] ?? 1;
    I *= v;
  }
  S.lamp.I = I;
  S.rainK = 1;
}

// ---------- canvases ----------
let SCENE, SCTX, LAYER, LT, REFL, OVER;
function setupScene() {
  SCENE = mkCanvas(W, H); SCTX = SCENE.getContext('2d');
  LAYER = mkCanvas(W, H);
  LT = mkCanvas(W, H);
  REFL = mkCanvas(W, H);
  OVER = mkCanvas(W, H);
  CLOUD_A = makeCloudTex(1024, 256, 7, 5, true);
  CLOUD_B = makeCloudTex(1024, 256, 19, 7, true);
  CLOUD_A = tintCanvas(CLOUD_A, [0.095, 0.105, 0.135]);
  CLOUD_B = tintCanvas(CLOUD_B, [0.13, 0.135, 0.16]);
  CLOUD_LIT = tintCanvas(makeCloudTex(1024, 256, 7, 5, false), [0.55, 0.62, 0.8]);
  makeHills(); makeTrees(); makeYard(); makeDrips(); setupRainSheets();
  if (typeof setupCharacters === 'function') setupCharacters();
}

function group(ctx, blur, fn) {
  if (!(blur > 0.6)) { fn(ctx); return; }
  const g = LAYER.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.filter = 'none';
  g.clearRect(0, 0, W, H);
  fn(g);
  g.setTransform(1, 0, 0, 1, 0, 0);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.filter = `blur(${blur.toFixed(1)}px)`; ctx.drawImage(LAYER, 0, 0); ctx.restore();
}
function cocAt(d) { return CAM.aperture * Math.abs(1 / Math.max(0.1, d) - 1 / CAM.focus) * CAM.f * 0.5; }

function renderScene(ctx, t, mirror) {
  const rainDrops = mirror ? [] : collectRain(t);
  if (typeof prepareMan === 'function') prepareMan(t);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.filter = 'none';
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  const dHouse = HSE.wall - CAM.z;
  // background
  group(ctx, mirror ? 0 : cocAt(35), g => {
    drawSky(g);
    drawGroundBase(g);
    drawHills(g);
    if (!mirror) drawRainDrops(g, rainDrops, 46, 1e9);
    for (const T of TREES) drawTree(g, T);
    if (!mirror) drawRainDrops(g, rainDrops, HSE.wall + 0.2, 46);
    drawSmoke(g);
  });
  group(ctx, mirror ? 0 : cocAt(dHouse + 2), g => {
    drawChimney(g); drawMainRoof(g); drawDormer(g); drawPorchRoofTop(g);
  });
  group(ctx, mirror ? 0 : cocAt(dHouse - 0.5), g => {
    drawCeiling(g);
    drawWall(g, LT, null);
    drawFloor(g);
  });
  // porch objects
  group(ctx, mirror ? 0 : cocAt(14.72 - CAM.z), g => {
    if (typeof drawPorchObjects === 'function') drawPorchObjects(g, t);
  });
  group(ctx, mirror ? 0 : cocAt(HSE.front - CAM.z), g => {
    for (const x of POSTS) drawPost(g, x);
    drawFrontBand(g);
    if (typeof drawHangingFront === 'function') drawHangingFront(g, t);
    drawSteps(g);
  });
  if (mirror) {
    drawDrips(ctx, t);
    for (const B of BUSHES) drawBush(ctx, B);
    return;
  }
  // yard
  const reflOK = !!(CAM.shot && (CAM.shot.id === 'C' || CAM.shot.id === 'B' || CAM.shot.id === 'D'));
  group(ctx, cocAt(Math.max(1, 10.5 - CAM.z)), g => {
    drawYard(g, LT, REFL, reflOK);
    drawGroundHits(g, t, false);
  });
  // rain between porch and camera, interleaved with front objects
  drawRainDrops(ctx, rainDrops, HSE.front, HSE.wall + 0.2);
  group(ctx, cocAt(HSE.front - CAM.z) * 0.8, g => drawDrips(g, t));
  group(ctx, cocAt(HSE.front - 0.4 - CAM.z), g => { for (const B of BUSHES) drawBush(g, B); });
  airGlow(ctx);
  drawRainSheets(ctx, CAM.shot.sheet ?? 0.5);
  // nearer rain: bin by depth so each bin gets its own defocus
  const bins = [[3.0, HSE.front], [1.6, 3.0], [0.9, 1.6], [-1e9, 0.9]];
  for (const [za, zb] of bins) {
    const dz = (za + zb) / 2;
    const zA = CAM.z + za, zB = CAM.z + zb;
    if (za === 3.0) {
      drawRainDrops(ctx, rainDrops, zA, HSE.front);
      if (CAM.z < 0.45) group(ctx, cocAt(0.5 - CAM.z), g => drawFence(g));
      if (CAM.z < 1.9) group(ctx, cocAt(OAK.z - CAM.z) + 1.5, g => drawTree(g, OAK));
    } else {
      group(ctx, za < 0 ? cocAt(0.6) * 0.6 : cocAt(dz) * 0.6, g => drawRainDrops(g, rainDrops, zA, zB));
    }
  }
}
function airGlow(ctx) {
  // light scattered by rain-filled air around the lamp and in front of the porch
  const L = S.lamp;
  const p = P(L.x, L.y - 0.3, L.z - 1.2); if (!p) return;
  const R = 3.2 * p[2];
  const g = ctx.createRadialGradient(p[0], p[1], 0, p[0], p[1], R);
  const k = L.I / 2.2;
  g.addColorStop(0, css(mul3(LAMP_COL, 0.075 * k))); g.addColorStop(0.35, css(mul3(LAMP_COL, 0.03 * k))); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g;
  ctx.fillRect(Math.max(0, p[0] - R), Math.max(0, p[1] - R), Math.min(W, 2 * R), Math.min(H, 2 * R));
  if (S.F > 0.02) { ctx.fillStyle = css(mul3(FLASH_COL, 0.05 * Math.min(1.5, S.F))); ctx.fillRect(0, 0, W, H); }
  ctx.restore();
}

function renderFrame(t) {
  frameState(t);
  CAM = cameraAt(t);
  // reflection pass
  if (CAM.shot.id === 'C' || CAM.shot.id === 'B' || CAM.shot.id === 'D') {
    const saved = CAM;
    CAM = Object.assign({}, saved, { mirror: true }); camPrep();
    const rc = REFL.getContext('2d');
    renderScene(rc, t, true);
    CAM = saved;
  }
  camPrep();
  renderScene(SCTX, t, false);
  if (typeof postProcess === 'function') return postProcess(t);
  return SCENE;
}

async function init() {
  setupScene();
  if (typeof setupPost === 'function') setupPost();
  window.__ready = true;
}
window.__renderFrame = (i, fmt = 'jpeg') => {
  const cv = renderFrame(i / FPS);
  return cv.toDataURL(fmt === 'png' ? 'image/png' : 'image/jpeg', 0.95);
};
window.__renderTime = (t, fmt = 'png') => {
  const cv = renderFrame(t);
  return cv.toDataURL(fmt === 'png' ? 'image/png' : 'image/jpeg', 0.95);
};
window.__timeline = () => {
  const cams = [];
  for (let i = 0; i < NF; i += 2) { const c = cameraAt(i / FPS); cams.push([+(i / FPS).toFixed(3), +c.x.toFixed(3), +c.y.toFixed(3), +c.z.toFixed(3), c.shot.id]); }
  return { DUR, FPS, LIGHTNING: LIGHTNING.map(l => ({ t: l.t, strength: l.strength, delay: l.delay, strokes: l.strokes })), EVENTS, SHOTS: SHOTS.map(s => ({ id: s.id, t0: s.t0, t1: s.t1 })), cams };
};
init();
