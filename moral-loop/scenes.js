// ─────────────────────────────────────────────────────────────────────────────
//  THE MORAL LOOP · Ep. 07 · "The Secret" — storyboard
// ─────────────────────────────────────────────────────────────────────────────
const S_ = TL.scenes;
const reg = (name, draw, pre = 0, post = 0) => { const [a, b] = S_[name]; const sc = { name, a, b, pre, post, draw }; SCENES.push(sc); return sc; };

// ── mood keyframes (aurora colours, intensity, dust) ───────────────────────
const MK = [
  [0.0, ['#000000', '#000000', '#000000'], 0, 0, '#ffe9c7'],
  [4.8, ['#3a2466', '#5c3a1c', '#1b3a6a'], .95, .8, '#ffe9c7', .2],
  [9.6, ['#6a2440', '#6a4a1c', '#1d4378'], .75, 1, '#ffe9c7', .8],
  [21.6, ['#4a1830', '#140c24', '#24122a'], .55, .45, '#ffd0dc', .4],
  [31.2, ['#8a0a24', '#2a0610', '#4a0a1a'], .95, .3, '#ffb0c0', .12],
  [38.4, ['#123a6e', '#3a0c1c', '#0c2040'], .75, .5, '#cfe8ff', .6],
  [45.6, ['#0f4a7a', '#7a0f2a', '#20202a'], .85, .6, '#ffffff', .2],
  [50.4, ['#0a5a8a', '#0a2a5a', '#1a7a9a'], .85, .9, '#bfefff', .25],
  [62.4, ['#2a2a3a', '#1a1a2a', '#3a2a3a'], .45, .3, '#ffffff', .2],
  [64.8, ['#8a0a26', '#4a0618', '#6a1a0a'], .9, .7, '#ffc2cc', .25],
  [76.8, ['#2a2a3a', '#1a1a2a', '#3a2a3a'], .4, .2, '#ffffff', .2],
  [77.9, ['#000000', '#000000', '#000000'], 0, 0, '#ffffff', .25],
  [79.2, ['#8a6010', '#6a3a08', '#3a2a6a'], .9, .9, '#ffe2a8', .5],
  [86.4, ['#2a2460', '#5a4418', '#16305a'], .75, .8, '#ffe9c7', .6],
  [96.0, ['#1d4378', '#6a2440', '#6a4a1c'], .85, .9, '#ffe9c7', .4],
  [101.6, ['#000000', '#000000', '#000000'], 0, 0, '#ffe9c7', 1.4],
];
MOOD = (t) => {
  let i = 0; while (i + 1 < MK.length && MK[i + 1][0] <= t) i++;
  const cur = MK[i], prev = MK[Math.max(0, i - 1)];
  const k = i === 0 ? 1 : E.inOutCubic(P(t, cur[0], cur[5] ?? .6));
  return {
    cols: cur[1].map((c, j) => mix(prev[1][j], c, k)), k: lerp(prev[2], cur[2], k), dust: lerp(prev[3], cur[3], k) * (t > TL.duration - 1.2 || t < 0.2 ? 0 : 1),
    dustCol: cur[4], base: COL.bg,
  };
};

// ── shared helpers ──────────────────────────────────────────────────────────
function rays(c, x, y, t, a, col, n = 16, len = 1500) {
  if (a <= 0.003) return;
  c.save(); c.globalCompositeOperation = 'lighter'; c.translate(x, y); c.rotate(t * 0.06);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, len); g.addColorStop(0, rgba(col, a)); g.addColorStop(.35, rgba(col, a * .25)); g.addColorStop(1, rgba(col, 0));
  c.fillStyle = g;
  for (let i = 0; i < n; i++) {
    const an = i / n * TAU + sn(i * 1.7 + t * .2, i) * .15, wd = 0.03 + hash(i * 4.1) * 0.07;
    c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(an - wd) * len, Math.sin(an - wd) * len); c.lineTo(Math.cos(an + wd) * len, Math.sin(an + wd) * len); c.fill();
  }
  c.restore();
}
function letters(c, str, x, y, t, t0, op) {
  const font = op.font, ls = op.ls || 0, st = op.stagger ?? 0.045;
  const total = measure(c, str, font, ls);
  let cx = x - total / 2;
  for (let i = 0; i < str.length; i++) {
    const ch = str[i], w = measure(c, ch, font, 0) + ls;
    const p = P(t, t0 + i * st, op.dur || 0.6);
    if (p > 0 && ch !== ' ') {
      const e = E.outCubic(p);
      c.save(); c.translate(cx + (w - ls) / 2, y + (1 - e) * (op.rise ?? -50)); const sc = lerp(op.from ?? 1.6, 1, e); c.scale(sc, sc);
      txt(c, ch, 0, 0, { font, color: op.color, alpha: p * (op.alpha ?? 1), blur: (1 - e) * 14, glow: op.glow, glowColor: op.glowColor });
      c.restore();
    }
    cx += w;
  }
}
// heartbeat schedule shared with the audio engine
function heartBeats(t0, t1) {
  const out = [];
  for (const [a, b, iv] of TL.heart) for (let x = a; x < b - 1e-6; x += iv) if (x >= t0 && x <= t1) out.push(x);
  return out;
}
function heartEnv(t) { // 0..1 thump envelope around each beat
  let v = 0; for (const b of heartBeats(t - 0.4, t)) { const d = t - b; v = Math.max(v, Math.exp(-d * 9) + 0.6 * Math.exp(-Math.max(0, d - 0.16) * 11) * (d > 0.16 ? 1 : 0)); } return clamp(v);
}
function ecgShape(d) { // ECG waveform around a beat at d = 0
  return 0.12 * Math.exp(-((d + 0.13) ** 2) / 0.0012) - 0.18 * Math.exp(-((d + 0.025) ** 2) / 0.00006) + 1.0 * Math.exp(-(d ** 2) / 0.00009) - 0.32 * Math.exp(-((d - 0.03) ** 2) / 0.00008) + 0.22 * Math.exp(-((d - 0.22) ** 2) / 0.0028);
}
function ecg(c, t, y, a, col) {
  if (a <= 0.003) return;
  const win = 2.6, beats = heartBeats(t - win - 0.4, t + 0.1);
  c.save(); c.globalAlpha *= a;
  c.strokeStyle = 'rgba(255,255,255,0.05)'; c.lineWidth = 1;
  for (let x = 60; x < W - 60; x += 40) { c.beginPath(); c.moveTo(x, y - 60); c.lineTo(x, y + 60); c.stroke(); }
  c.beginPath();
  const x0 = 60, x1 = W - 250;
  for (let x = x0; x <= x1; x += 3) {
    const tau = t - (x1 - x) / (x1 - x0) * win;
    let v = 0; for (const b of beats) v += ecgShape(tau - b);
    const yy = y - v * 70 + sn(tau * 40, 3) * 1.5;
    x === x0 ? c.moveTo(x, yy) : c.lineTo(x, yy);
  }
  const g = c.createLinearGradient(x0, 0, x1, 0); g.addColorStop(0, rgba(col, 0)); g.addColorStop(.6, rgba(col, .7)); g.addColorStop(1, rgba(col, 1));
  c.strokeStyle = g; c.lineWidth = 3.5; c.shadowColor = col; c.shadowBlur = 16; c.lineJoin = 'round'; c.stroke();
  let v = 0; for (const b of beats) v += ecgShape(t - b);
  glowDot(c, x1, y - v * 70, 60, col, 0.9);
  const iv = TL.heart.find(([p, q]) => t >= p && t < q)?.[2] ?? 0.6;
  const he = heartEnv(t);
  c.save(); c.translate(x1 + 112, y); c.scale(1 + he * 0.18, 1 + he * 0.18);
  txt(c, '♥', -52, 0, { font: F.sans(50, 700), color: col, glow: 20 * he });
  txt(c, String(Math.round(60 / iv)), 28, 2, { font: F.mono(50, 800), color: COL.ink });
  c.restore();
  txt(c, 'BPM', x1 + 140, y + 46, { font: F.mono(22, 500), ls: 4, color: 'rgba(255,255,255,0.45)' });
  c.restore();
}
function pathHeader(c, t, t0, tag, title, col, outT) {
  const out = E.inCubic(P(t, outT, 0.45));
  c.save(); c.globalAlpha *= 1 - out; c.translate(0, -out * 60);
  txt(c, scramble(tag, P(t, t0, 0.6), 5), CX, 228, { font: F.mono(34, 800), ls: 16, color: col, glow: 20, alpha: clamp(P(t, t0, 0.2)) });
  words(c, title, CX, 336, t, t0 + 0.15, { font: F.serif(118), lh: 120, maxW: 1000, stagger: 0.08, accent: col });
  const lw = 380 * E.inOutCubic(P(t, t0 + 0.4, 0.8));
  line(c, CX - lw / 2, 430, CX + lw / 2, 430, col, 3, 0.8, 16);
  c.restore();
}

// ── choice cards (dilemma + rewinds) ───────────────────────────────────────
const CARD_A = { x: 70, y: 600, w: 940, h: 430 }, CARD_B = { x: 70, y: 1100, w: 940, h: 430 };
function choiceCard(c, t, rect, exp, col, letter, l1, l2, sub, op) {
  const R = { x: lerp(rect.x, -20, exp), y: lerp(rect.y, -20, exp), w: lerp(rect.w, W + 40, exp), h: lerp(rect.h, H + 40, exp) };
  const a = op.a ?? 1; if (a <= 0.003) return;
  const slide = op.slide ?? 0;
  c.save(); c.globalAlpha *= a; c.translate(slide, 0);
  c.shadowColor = rgba(col, 0.55 * (op.hl ?? 1)); c.shadowBlur = 70;
  rr(c, R.x, R.y, R.w, R.h, lerp(54, 0, exp));
  const g = c.createLinearGradient(R.x, R.y, R.x + R.w, R.y + R.h); g.addColorStop(0, rgba(mix('#07070a', col, 0.30 + 0.25 * exp))); g.addColorStop(1, rgba(mix('#07070a', col, 0.06 + 0.25 * exp)));
  c.fillStyle = g; c.fill(); c.shadowColor = 'transparent';
  c.lineWidth = 3; c.strokeStyle = rgba(col, 0.9 * (1 - exp)); c.stroke();
  const ca = 1 - E.outCubic(clamp(exp * 2.2));
  if (ca > 0.003) {
    c.save(); c.globalAlpha *= ca;
    txt(c, letter, R.x + 170, R.y + R.h / 2 + 10, { font: F.sans(300, 900), color: col, glow: 50 * (op.hl ?? 1) });
    txt(c, l1, R.x + 340, R.y + R.h / 2 - 78, { font: F.sans(84, 900), ls: -1, align: 'left' });
    txt(c, l2, R.x + 340, R.y + R.h / 2 + 12, { font: F.sans(84, 900), ls: -1, align: 'left' });
    txt(c, sub, R.x + 344, R.y + R.h / 2 + 104, { font: F.serif(52), align: 'left', color: rgba(mix(COL.ink, col, .4)) });
    if (op.struck > 0) {
      const sp = E.outCubic(op.struck);
      line(c, R.x + 40, R.y + R.h - 40, lerp(R.x + 40, R.x + R.w - 40, sp), lerp(R.y + R.h - 40, R.y + 40, sp), COL.ink, 6, 0.9, 12);
      c.save(); c.translate(R.x + R.w - 190, R.y + 86); c.rotate(-0.12); const ss = lerp(1.6, 1, spring(P(op.struck, 0.3, 0.7)));
      c.scale(ss, ss); c.globalAlpha *= clamp(op.struck * 3 - 0.9);
      rr(c, -130, -42, 260, 84, 10); c.lineWidth = 5; c.strokeStyle = COL.ink; c.stroke();
      txt(c, 'PLAYED', 0, 2, { font: F.mono(44, 800), ls: 8 }); c.restore();
    }
    c.restore();
  }
  c.restore();
}

// ═════════════════════════════════════════════════════════════════════════════
//  0 · COLD OPEN — the text at 11:47
// ═════════════════════════════════════════════════════════════════════════════
reg('open', (c, t, lt, fx) => {
  const wake = E.outCubic(P(t, 0.28, 0.45));
  fx.shake += (env(t, .35, .75, .02, .06) + env(t, 1.05, 1.45, .02, .06)) * 9;
  lockScreen(c, t, wake);
  // dim the wallpaper behind the caption
  const capA = env(t, 1.8, 3.9, .5, .4);
  if (capA > 0) { const g = c.createLinearGradient(0, 1100, 0, 1600); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.5, `rgba(0,0,0,${.55 * capA})`); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 1100, W, 500); }
  words(c, 'It always starts | *with a text.*', CX, 1350, t, 1.95, { font: F.serif(98), lh: 108, out: 3.45, accent: COL.alex });
  const g = P(t, 3.55, 1.25);
  fx.glitch = Math.max(fx.glitch, E.inQuad(g) * 0.95 + (t > 3.8 && t < 3.95 ? .6 : 0));
  fx.ca = Math.max(fx.ca, 18 * E.inQuad(g));
  fx.zoom *= 1 + 0.08 * E.inExpo(g);
  fx.flash = Math.max(fx.flash, E.inExpo(P(t, 4.45, 0.35)) * 0.9);
  fx.vig = 0.7;
});

// ═════════════════════════════════════════════════════════════════════════════
//  1 · TITLE — THE MORAL LOOP
// ═════════════════════════════════════════════════════════════════════════════
reg('title', (c, t, lt, fx) => {
  fx.flash = Math.max(fx.flash, Math.exp(-lt * 4.5) * 0.85);
  fx.shake += Math.exp(-lt * 5) * 34;
  fx.ca = Math.max(fx.ca, Math.exp(-lt * 3.5) * 12);
  const out = P(t, 8.85, 0.75), eo = E.inOutCubic(out);
  rays(c, CX, 780, t, 0.22 * (1 - out) * E.outCubic(P(lt, 0, 1)), '#ffcf96');
  // concentric pulse rings from the impact
  for (let i = 0; i < 3; i++) { const q = P(lt, i * 0.12, 1.6); if (q > 0 && q < 1) { c.save(); c.globalAlpha = (1 - q) * 0.5; c.strokeStyle = COL.you; c.lineWidth = 3; c.beginPath(); c.arc(CX, 780, 60 + E.outCubic(q) * 900, 0, TAU); c.stroke(); c.restore(); } }
  const ix = lerp(CX, CX, eo), iy = lerp(780, 1200, eo);
  infinity(c, ix, iy, 330 * (1 - E.inCubic(out) * 0.985), E.inOutCubic(P(lt, 0.05, 1.15)), t, 1, { w: 5.5, speed: 2.6 });
  c.save(); c.globalAlpha = 1 - E.inCubic(clamp(out * 1.6)); c.translate(0, -eo * 80);
  letters(c, 'THE MORAL LOOP', CX, 1110, t, 5.25, { font: F.sans(84, 800), ls: 22, stagger: 0.05, color: COL.ink, glow: 26, glowColor: 'rgba(255,220,170,0.6)' });
  const ep = P(t, 6.1, 0.6);
  txt(c, scramble('EPISODE 07', ep, 2), CX, 1232, { font: F.mono(30, 700), ls: 14, color: COL.you, alpha: clamp(ep * 2) });
  words(c, 'The Secret', CX, 1360, t, 6.35, { font: F.serif(150), lh: 150, stagger: 0.12, dur: 0.8, glow: 30 });
  c.restore();
  fx.zoomBlur = Math.max(fx.zoomBlur, E.inCubic(out) * 0.6); fx.zbx = CX; fx.zby = 1200;
}, 0, 0.15);

// ═════════════════════════════════════════════════════════════════════════════
//  2 · THE TRIANGLE — two best friends
// ═════════════════════════════════════════════════════════════════════════════
const TRI_C = { x: CX, y: 880 };
reg('triangle', (c, t, lt, fx) => {
  const polA = env(t, 15.5, 19.4, .4, .5);
  const fin = E.outCubic(P(t, 19.2, 0.9));
  const zoomIn = P(t, 20.85, 0.75);
  const triA = lerp(1, 0.28, polA) ;
  const st = {
    t, cx: TRI_C.x, cy: TRI_C.y, sc: lerp(1, 0.92, polA) * (1 + fin * 0.06),
    ry: 0.22 * Math.sin(t * 0.45) * (1 - fin * 0.5), rx: 0.12,
    a: triA,
    nodes: {
      you: { pop: spring(P(t, 9.72, 0.9), 1.3, 6), a: clamp(P(t, 9.65, .1)), label: 'YOU', lt: 9.9, la: 1 - polA },
      alex: { pop: spring(P(t, 10.8, 0.9), 1.3, 6), a: clamp(P(t, 10.75, .1)), label: 'ALEX', sub: 'best friend since 2nd grade', lt: 10.95, la: 1 - polA },
      sam: { pop: spring(P(t, 11.8, 0.9), 1.3, 6), a: clamp(P(t, 11.75, .1)), label: 'SAM', sub: 'your college roommate', lt: 11.95, la: 1 - polA },
    },
    edges: [['you', 'alex', P(t, 10.95, 0.7)], ['you', 'sam', P(t, 11.95, 0.7)], ['alex', 'sam', P(t, 13.25, 0.9)]],
  };
  c.save();
  if (zoomIn > 0) { // dive into Alex
    const ap = proj(TRI.alex[0] * st.sc, TRI.alex[1] * st.sc, 0, st.ry, st.rx, 1700, st.cx, st.cy);
    const z = 1 + E.inExpo(zoomIn) * 22;
    c.translate(ap.x, ap.y); c.scale(z, z); c.translate(-ap.x, -ap.y);
    fx.zoomBlur = E.inCubic(zoomIn) * 1.2; fx.zbx = ap.x; fx.zby = ap.y;
  }
  const pts = triangle(c, st);
  // love line: heart travelling alex → sam, then "4 years"
  const hp = P(t, 13.25, 0.9);
  if (hp > 0 && polA < 0.99) {
    const A = pts.alex, B = pts.sam, mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2;
    const q = E.inOutCubic(hp), hx = lerp(A.x, mx, q), hy = lerp(A.y, my, q) - Math.sin(q * Math.PI) * 60;
    const beat = 1 + 0.18 * Math.max(0, Math.sin((t - 14.15) * TAU * 1.66)) * (t > 14.15 ? 1 : 0);
    c.save(); c.globalAlpha *= triA * (1 - E.inCubic(P(t, 20.2, 0.5)));
    txt(c, '♥', hx, hy, { font: F.sans(64 * beat, 900), color: '#ff7a9c', glow: 40 });
    const lab = P(t, 13.9, 0.6);
    txt(c, scramble('TOGETHER', lab, 4), mx, my - 150, { font: F.mono(28, 700), ls: 12, color: 'rgba(255,255,255,0.6)', alpha: clamp(lab * 2) });
    const days = Math.round(1461 * E.outQuart(P(t, 13.9, 1.4)));
    txt(c, days.toLocaleString('en-US') + ' days', mx, my - 96, { font: F.sans(54, 800), ls: -1, alpha: clamp(lab * 2), glow: 16 });
    c.restore();
  }
  c.restore();
  // polaroids
  const pol = [
    ['city', 'the night they met', '2021', 300, 600, -0.13, 15.6, -500, 300],
    ['road', 'road trip, all three of us', '2023', 765, 830, 0.09, 16.3, 1500, 700],
    ['cake', 'their 4-year anniversary', 'LAST MONTH', 370, 1170, -0.05, 17.0, -600, 1900],
  ];
  pol.forEach(([k, cap, date, x, y, r, at, fx0, fy0], i) => {
    const p = P(t, at, 0.85), e = spring(p, 1.0, 5.5), outp = E.inBack(P(t, 18.95 + i * 0.07, 0.55));
    if (p <= 0) return;
    const px = lerp(fx0, x, E.outCubic(p)) + outp * (i === 1 ? 1300 : -1300), py = lerp(fy0, y, E.outCubic(p)) - outp * 500;
    polaroid(c, k, px, py, r + (1 - e) * (i % 2 ? 0.9 : -0.9) + outp * (i % 2 ? .8 : -.8), 1 + (1 - e) * 0.3, clamp(p * 3) * (1 - outp), cap, date);
    fx.flash = Math.max(fx.flash, Math.exp(-(t - at) * 14) * 0.22 * (t >= at ? 1 : 0));
  });
  // captions
  words(c, 'You have *two* best friends.', CX, 1530, t, 9.95, { font: F.serif(92), lh: 100, out: 12.95, accent: COL.you });
  words(c, 'You introduced them.', CX, 1530, t, 13.35, { font: F.serif(92), lh: 100, out: 15.3 });
  words(c, 'You were there for *all of it.*', CX, 1560, t, 15.75, { font: F.serif(92), lh: 100, out: 18.85, accent: COL.you });
  words(c, 'A perfect *triangle.*', CX, 1530, t, 19.4, { font: F.serif(110), lh: 110, out: 20.7, accent: COL.you });
  if (fin > 0) fx.flash = Math.max(fx.flash, Math.exp(-(t - 19.2) * 6) * 0.25 * (t >= 19.2 ? 1 : 0));
  // iris: the chat's black opens from Alex
  if (zoomIn > 0.55) { c.fillStyle = `rgba(10,10,13,${E.inCubic(P(zoomIn, 0.55, 0.45))})`; c.fillRect(0, 0, W, H); }
});

// ═════════════════════════════════════════════════════════════════════════════
//  3 · THE CONFESSION
// ═════════════════════════════════════════════════════════════════════════════
const ALEX_TH = {
  name: 'Alex', col: COL.alex, status: 'Active now', clock: '11:49', battery: 0.22,
  msgs: [
    { from: 'stamp', text: 'Today 6:12 PM', at: -1 },
    { from: 'them', text: 'sam fell asleep 10 min into the movie 😭', at: -1 },
    { from: 'me', text: 'classic sam lmao', at: -1 },
    { from: 'stamp', text: 'Today 11:47 PM', at: -1 },
    { from: 'them', text: 'are you up?', at: -1 },
    { from: 'them', text: 'i need to tell you something.', at: -1 },
    { from: 'me', text: 'yeah, what’s up?', at: 22.6 },
    { from: 'them', text: 'promise you won’t tell sam.', at: 24.0 },
    { from: 'me', text: 'ok… you’re scaring me', at: 25.4, read: 'Read 11:49 PM' },
    { from: 'them', text: 'it’s bad.', at: 26.6 },
    { from: 'them', text: 'i’ve been seeing someone else.', at: 31.2, style: 'bomb' },
    { from: 'them', text: 'for 3 months.', at: 33.0 },
    { from: 'them', text: 'sam can never know.', at: 34.2 },
    { from: 'them', text: 'you’re the only one i trust.', at: 35.4 },
  ],
  typing: [[23.15, 24.0], [25.95, 26.6], [27.25, 28.3], [29.35, 31.2], [32.45, 33.0], [33.65, 34.2], [34.85, 35.4]],
};
const PANEL = { x: 48, y: 300, w: 984, h: 1300 };
reg('confess', (c, t, lt, fx) => {
  const inP = E.outCubic(P(t, 21.55, 0.55));
  const bomb = t >= 31.2, bt = t - 31.2;
  const outP = E.inOutCubic(P(t, 38.35, 0.55));
  // tension: everything slowly closes in
  let z = 1.0 + 0.035 * E.inOutSine(P(t, 21.6, 9.6)) + (bomb ? 0.04 * E.outExpo(P(t, 31.2, 0.4)) : 0) + 0.02 * E.inOutSine(P(t, 31.6, 6.8));
  z *= lerp(1.06, 1, inP) * lerp(1, 0.84, outP);
  const he = heartEnv(t);
  z *= 1 + he * (bomb ? 0.006 : 0.003);
  c.save();
  c.translate(CX - outP * 120, 950 - outP * 120); c.scale(z, z); c.translate(-CX, -950);
  const dimCap = E.inOutCubic(P(t, 36.5, 0.5));
  chat(c, ALEX_TH, t, PANEL, inP * (1 - outP) * (1 - dimCap * 0.8), { glow: bomb ? 1.6 : 1 });
  // the screen cracks
  if (bomb) crack(c, 330, 1270, E.outExpo(P(t, 31.22, 0.25)), 11, 1300, (1 - outP) * (1 - dimCap * 0.5), '#ffe3ea');
  c.restore();
  // dread pause: the typing stops… the world holds its breath
  const dread = env(t, 28.3, 29.4, .15, .25);
  if (dread > 0) { c.fillStyle = `rgba(0,0,0,${dread * 0.35})`; c.fillRect(0, 0, W, H); }
  ecg(c, t, 175, inP * (1 - outP * 0.0), bomb ? COL.secret : COL.alex);
  if (bomb) {
    fx.flash = Math.max(fx.flash, Math.exp(-bt * 5) * 0.7); fx.flashCol = COL.secret;
    fx.shake += Math.exp(-bt * 3.2) * 46;
    fx.ca = Math.max(fx.ca, Math.exp(-bt * 2.5) * 20 + he * 4);
    fx.glitch = Math.max(fx.glitch, Math.exp(-bt * 7) * 0.8);
    // red heartbeat vignette
    const g = c.createRadialGradient(CX, CY, H * 0.3, CX, CY, H * 0.75);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, rgba(COL.secret, 0.22 + he * 0.3));
    c.fillStyle = g; c.fillRect(0, 0, W, H);
  } else fx.shake += he * 1.5;
  fx.zoomBlur = Math.max(fx.zoomBlur, (1 - inP) * 0.8);
  if (dimCap > 0) { const g = c.createLinearGradient(0, 700, 0, 1200); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.5, `rgba(0,0,0,${0.75 * dimCap * (1 - outP)})`); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 700, W, 500); }
  words(c, 'Now it’s | *your* secret too.', CX, 950, t, 36.6, { font: F.serif(112), lh: 116, maxW: 900, out: 38.1, accent: COL.secret, stagger: 0.09 });
}, 0.1, 0.6);

// ═════════════════════════════════════════════════════════════════════════════
//  4 · SAM ASKS
// ═════════════════════════════════════════════════════════════════════════════
const SAM_TH = {
  name: 'Sam', col: COL.sam, status: 'Active now', clock: '11:53', battery: 0.19,
  msgs: [
    { from: 'them', text: 'alex posted us again 😭💙', at: -1 },
    { from: 'me', text: 'you two are disgusting 😂', at: -1 },
    { from: 'them', text: 'hey!! still on for saturday? 🥳', at: 38.4 },
    { from: 'them', text: 'also… has alex seemed off to you lately?', at: 39.6 },
    { from: 'them', text: 'be honest with me 🥺', at: 40.8 },
  ],
  typing: [[39.05, 39.6], [40.25, 40.8]],
  input: (t) => {
    const full = 'honestly… i think you should ask al';
    if (t < 41.3 || t > 43.0) return '';
    if (t < 42.35) return full.slice(0, Math.floor(full.length * E.lin(P(t, 41.3, 1.0)) + 0.5));
    if (t < 42.55) return full;
    return full.slice(0, Math.floor(full.length * (1 - P(t, 42.55, 0.4))));
  },
};
reg('sam', (c, t, lt, fx) => {
  const bIn = spring(P(t, 38.42, 0.8), 1.2, 6);
  const morph = E.inOutCubic(P(t, 38.95, 0.55));
  const shatter = P(t, 43.2, 0.8);
  const fall = E.inQuad(P(t, 43.42, 0.55));
  // panel + banner morph
  const B0 = { x: 40, y: 70, w: W - 80, h: 196 };
  const R = { x: lerp(B0.x, PANEL.x, morph), y: lerp(B0.y - (1 - bIn) * 160, PANEL.y, morph), w: lerp(B0.w, PANEL.w, morph), h: lerp(B0.h, PANEL.h, morph) };
  c.save();
  c.translate(CX, 950 + fall * 900); c.rotate(fall * 0.25); c.scale(1 - fall * 0.2, 1 - fall * 0.2); c.translate(-CX, -950);
  c.globalAlpha *= 1 - fall;
  if (morph < 1) {
    c.save(); c.globalAlpha *= clamp(P(t, 38.42, 0.2));
    rr(c, R.x, R.y, R.w, R.h, lerp(46, 60, morph)); c.fillStyle = rgba(mix('#2c2832', '#0A0A0D', morph), lerp(0.85, 1, morph)); c.fill();
    c.restore();
    if (morph < 0.5) notifCard(c, R.x, R.y, R.w, 196, 'Sam 💙', 'hey!! still on for saturday? 🥳', 'now', clamp(P(t, 38.42, 0.2)) * (1 - morph * 2));
  }
  if (morph > 0.6) chat(c, SAM_TH, t, PANEL, E.outCubic(P(morph, 0.6, 0.4)));
  // the phone cracks under the weight of it
  crack(c, CX + 60, 1060, E.outExpo(shatter), 23, 1300, 1, '#e0f0ff');
  c.restore();
  ecg(c, t, 175, (morph > 0.6 ? 1 : 0.6) * (1 - fall), COL.sam);
  if (t >= 43.2) {
    const d = t - 43.2;
    fx.shake += Math.exp(-d * 4) * 34; fx.flash = Math.max(fx.flash, Math.exp(-d * 7) * 0.45); fx.flashCol = '#ffffff';
    fx.ca = Math.max(fx.ca, Math.exp(-d * 3) * 14);
  }
  // the triangle returns — fractured
  const ta = E.outCubic(P(t, 43.55, 0.6));
  if (ta > 0) {
    triangle(c, {
      t, cx: CX, cy: 880, sc: 0.95 + 0.05 * ta, ry: 0.12 * Math.sin(t * 0.6), rx: 0.1, a: ta * (1 - E.inCubic(P(t, 45.35, 0.3))),
      alexCol: '#ff4a6e',
      nodes: { you: {}, alex: { dim: 0.1 }, sam: {} },
      edges: [['you', 'alex', 1], ['you', 'sam', 1], ['alex', 'sam', 1]],
      crackAS: E.outExpo(P(t, 43.75, 0.5)),
    });
    words(c, 'Somebody is going | to *get hurt.*', CX, 1500, t, 44.0, { font: F.serif(96), lh: 104, out: 45.3, accent: COL.secret });
  }
}, 0, 0.2);

// ═════════════════════════════════════════════════════════════════════════════
//  5 · THE DILEMMA
// ═════════════════════════════════════════════════════════════════════════════
function dilemmaTitle(c, t, t0, a) {
  if (a <= 0.003) return;
  c.save(); c.globalAlpha *= a;
  const p1 = P(t, t0, 0.5);
  txt(c, scramble('DO YOU', p1, 9), CX, 300, { font: F.sans(64, 800), ls: 24, color: 'rgba(246,242,234,0.7)', alpha: clamp(p1 * 2) });
  const p2 = P(t, t0 + 0.12, 0.45), e2 = E.outExpo(p2);
  c.save(); c.translate(CX, 450); c.scale(lerp(1.7, 1, e2), lerp(1.7, 1, e2));
  const grad = c.createLinearGradient(-430, 0, 430, 0); grad.addColorStop(0, COL.sam); grad.addColorStop(.5, '#ffffff'); grad.addColorStop(1, COL.alex);
  txt(c, 'TELL SAM?', 0, 0, { font: F.sans(196, 900), ls: -6, color: grad, alpha: clamp(p2 * 3), blur: (1 - e2) * 20, glow: 40, glowColor: 'rgba(255,255,255,0.35)' });
  c.restore(); c.restore();
}
reg('dilemma', (c, t, lt, fx) => {
  fx.flash = Math.max(fx.flash, Math.exp(-lt * 5) * 0.6); fx.flashCol = '#ffffff';
  fx.shake += Math.exp(-lt * 5) * 28;
  const split = P(t, 48.25, 0.6);
  const tOut = E.inCubic(clamp(split * 1.4));
  dilemmaTitle(c, t, 45.68, 1 - tOut);
  const amp = 0.06 + 0.26 * E.inOutSine(P(t, 46.2, 2.0));
  const ang = Math.sin((t - 45.6) * TAU / 1.5) * amp;
  c.save(); c.globalAlpha *= 1 - tOut; c.translate(0, tOut * 200);
  balance(c, CX, 960, ang, P(t, 45.75, 1.0), 1, t);
  c.restore();
  // ticking clock ring
  const tick = Math.floor((t - 45.6) / 0.3);
  c.save(); c.globalAlpha *= (1 - tOut) * clamp(P(t, 46, .4));
  for (let i = 0; i < 60; i++) { const an = i / 60 * TAU - Math.PI / 2, on = i <= (tick % 60); const r1 = 470, r2 = i % 5 ? 488 : 505; line(c, CX + Math.cos(an) * r1, 960 + Math.sin(an) * r1, CX + Math.cos(an) * r2, 960 + Math.sin(an) * r2, on ? COL.ink : 'rgba(255,255,255,0.12)', i % 5 ? 2 : 4, on ? 0.6 : 1); }
  c.restore();
  // the choice
  if (split > 0) {
    txt(c, scramble('PLAY OUT EVERY ENDING', P(t, 48.3, 0.8), 3), CX, 420, { font: F.mono(34, 700), ls: 10, color: 'rgba(246,242,234,0.75)', alpha: clamp(split * 3) });
    const ex = E.inOutExpo(P(t, 49.95, 0.45));
    const eA = E.outExpo(P(t, 48.4, 0.7)), eB = E.outExpo(P(t, 48.55, 0.7));
    choiceCard(c, t, CARD_B, 0, COL.secret, 'B', 'KEEP THE', 'SECRET', 'say nothing. smile.', { a: clamp(eB * 2) * (1 - ex), slide: (1 - eB) * 900 });
    choiceCard(c, t, CARD_A, ex, COL.truth, 'A', 'TELL', 'SAM', 'the truth, tonight.', { a: clamp(eA * 2), slide: -(1 - eA) * 900 });
  }
}, 0, 0.05);

// ═════════════════════════════════════════════════════════════════════════════
//  6 · PATH A — you tell Sam
// ═════════════════════════════════════════════════════════════════════════════
const ITEMS_A = [
  { at: 52.0, label: 'THAT NIGHT', text: 'Sam cries in your car for two hours.' },
  { at: 53.8, label: 'THE NEXT DAY', text: '“you were supposed to be MY friend.” — Alex', quote: true },
  { at: 55.6, label: 'WEEK 3', text: 'Alex blocks you. Everywhere.' },
  { at: 57.4, label: 'MONTH 6', text: '“you’re the only one who didn’t lie to me.” — Sam', quote: true },
];
function pathResult(c, t, R) {
  // R: {t0, col, breaks:[[edge, at]], drift:{alex:[dx,dy,at], sam:[...]}, from, to, flipAt, verdict, verdictAt}
  const a = E.outCubic(P(t, R.t0, 0.6));
  if (a <= 0) return;
  const nodes = { you: { dim: R.youDim ? E.outCubic(P(t, R.youDim, 1)) * .5 : 0, pop: R.youDim ? 1 - .2 * E.outCubic(P(t, R.youDim, 1)) : 1 }, alex: {}, sam: {} };
  for (const k in R.drift) { const [dx, dy, at] = R.drift[k], q = E.inOutCubic(P(t, at, 1.6)); nodes[k] = { dx: dx * q, dy: dy * q, a: 1 - q * 0.82 }; }
  const edges = [['you', 'alex', 1], ['you', 'sam', 1]].map(e => {
    const b = R.breaks.find(([k]) => k === e[1]);
    if (b && t >= b[1]) return [e[0], e[1], 1, { p: P(t, b[1], 0.9), seed: e[1].length * 7, col: R.col }];
    return e;
  });
  triangle(c, { t, cx: CX, cy: 760, sc: 0.85, ry: 0.1 * Math.sin(t * .5), rx: 0.1, a, nodes, edges, alexCol: COL.alex });
  txt(c, scramble('BEST FRIENDS', P(t, R.t0 + 0.2, 0.7), 8), CX, 1185, { font: F.mono(34, 700), ls: 14, color: 'rgba(246,242,234,0.65)', alpha: a });
  counter(c, CX, 1365, R.from, R.to, P(t, R.flipAt, 0.9), R.col, a);
  words(c, R.verdict, CX, 1610, t, R.verdictAt, { font: F.serif(80), lh: 88, maxW: 960, accent: R.col, stagger: 0.06, out: R.out });
}
function pathA(c, t, lt, fx) {
  const listOut = E.inCubic(P(t, 58.95, 0.5));
  pathHeader(c, t, 50.45, 'PATH A', 'You tell Sam.', COL.truth, 58.95);
  c.save(); c.globalAlpha *= 1 - listOut; c.translate(0, -listOut * 80);
  timeline(c, ITEMS_A, t, 110, 600, COL.truth, 1, { gap: 262 });
  c.restore();
  pathResult(c, t, { t0: 59.15, col: COL.truth, breaks: [['alex', 59.4]], drift: { alex: [-260, 380, 59.6] }, from: 2, to: 1, flipAt: 60.1, verdict: 'You kept the truth. | You lost *Alex.*', verdictAt: 60.9, out: 62.25 });
  if (fx) { fx.flash = Math.max(fx.flash, Math.exp(-lt * 5) * 0.55); fx.flashCol = COL.truth; fx.shake += Math.exp(-lt * 5) * 18; if (t > 59.4) fx.shake += Math.exp(-(t - 59.4) * 6) * 14; }
}
reg('pathA', pathA);

// ═════════════════════════════════════════════════════════════════════════════
//  REWIND — the loop resets
// ═════════════════════════════════════════════════════════════════════════════
function vhsOSD(t, label, tc) {
  return (o) => {
    o.save(); o.shadowColor = 'rgba(0,0,0,0.6)'; o.shadowBlur = 6;
    if (Math.floor(t * 3) % 2 === 0 || label !== 'PLAY') txt(o, label === 'PLAY' ? '▶ PLAY' : '◀◀ REWIND', 80, 150, { font: F.mono(60, 800), align: 'left', color: '#ffffff' });
    txt(o, tc, 80, H - 150, { font: F.mono(48, 700), align: 'left', color: '#ffffff' });
    txt(o, 'SP', W - 80, 150, { font: F.mono(48, 700), align: 'right', color: '#ffffff' });
    o.restore();
  };
}
function fmtTC(sec) { const s = Math.max(0, sec); const m = Math.floor(s / 60), ss = Math.floor(s % 60), fr = Math.floor((s * 30) % 30); return `0:${String(m).padStart(2, '0')}:${String(ss).padStart(2, '0')}:${String(fr).padStart(2, '0')}`; }
function rewind(c, t, lt, fx, sceneFn, from, to, dur, cardsState) {
  if (lt < dur) {
    const q = E.inOutSine(lt / dur), tr = lerp(from, to, q);
    background(c, tr, MOOD(tr));
    c.save(); sceneFn(c, tr, tr - S_[sceneFn === pathA ? 'pathA' : 'pathB'][0], null); c.restore();
    fx.vhs = 1; fx.desat = 0.45; fx.ca = Math.max(fx.ca, 7); fx.bloom = 0.35;
    fx.osd = vhsOSD(t, 'RW', fmtTC(tr));
    fx.shake += 3;
  }
}
reg('rewind1', (c, t, lt, fx) => {
  rewind(c, t, lt, fx, pathA, 62.4, 50.4, 1.25);
  if (lt >= 1.25) {
    const k = lt - 1.25;
    fx.vhs = Math.max(0, 1 - k * 3.5); fx.osd = k < 0.6 ? vhsOSD(t, 'PLAY', fmtTC(48.3)) : null; fx.ca = Math.max(fx.ca, (1 - clamp(k * 3)) * 8);
    txt(c, 'PLAY OUT EVERY ENDING', CX, 420, { font: F.mono(34, 700), ls: 10, color: 'rgba(246,242,234,0.75)' });
    const ex = E.inOutExpo(P(t, 64.35, 0.45));
    choiceCard(c, t, CARD_A, 0, COL.truth, 'A', 'TELL', 'SAM', 'the truth, tonight.', { a: (0.55 + 0.45 * (1 - P(t, 63.9, .3))) * (1 - ex), struck: P(t, 63.75, 0.5), hl: 0.3 });
    choiceCard(c, t, CARD_B, ex, COL.secret, 'B', 'KEEP THE', 'SECRET', 'say nothing. smile.', { a: 1, hl: 0.6 + 0.4 * Math.sin(t * 9) });
    words(c, 'Rewind. *Choose again.*', CX, 1640, t, 63.75, { font: F.serif(84), lh: 90, accent: COL.secret, out: 64.4, outDur: 0.25 });
  }
});

// ═════════════════════════════════════════════════════════════════════════════
//  7 · PATH B — you keep the secret
// ═════════════════════════════════════════════════════════════════════════════
const ITEMS_B = [
  { at: 66.4, label: 'SATURDAY', text: 'Dinner with both of them. You smile the whole time.' },
  { at: 68.2, label: 'MONTH 2', text: 'Sam asks again. You say “I don’t know.”' },
  { at: 70.0, label: 'MONTH 5', text: 'Sam finds the messages. All of them.' },
];
function pathB(c, t, lt, fx) {
  const slam = P(t, 71.8, 0.5);
  const listOut = E.inCubic(P(t, 73.05, 0.5));
  pathHeader(c, t, 64.85, 'PATH B', 'You keep the secret.', COL.secret, 73.05);
  c.save(); c.globalAlpha *= (1 - listOut) * (1 - 0.93 * E.outCubic(slam)); c.translate(0, -listOut * 80);
  timeline(c, ITEMS_B, t, 110, 600, COL.secret, 1, { gap: 300 });
  c.restore();
  if (slam > 0) { // "you KNEW??"
    const e = E.outExpo(slam), out = E.inCubic(P(t, 72.95, 0.4));
    c.save(); c.globalAlpha *= clamp(slam * 4) * (1 - out); c.translate(CX, 1150 - out * 120); const sc = lerp(2.4, 1, e) * (1 - out * 0.2); c.scale(sc, sc); c.rotate(-0.03);
    const bw = measure(c, 'you KNEW??', F.sans(112, 800), -2) + 130;
    txt(c, 'SAM · 2:14 AM', -bw / 2 + 20, -172, { font: F.mono(30, 700), ls: 8, align: 'left', color: rgba(COL.sam) });
    c.shadowColor = 'rgba(0,0,0,0.7)'; c.shadowBlur = 60;
    drawBubble(c, -bw / 2, -115, bw, 230, false, '#2A2A30', true); c.shadowColor = 'transparent';
    txt(c, 'you KNEW??', 0, 2, { font: F.sans(112, 800), ls: -2 });
    c.restore();
    if (fx) { const d = t - 71.8; fx.shake += Math.exp(-d * 4) * 52; fx.flash = Math.max(fx.flash, Math.exp(-d * 6) * 0.6); fx.flashCol = COL.secret; fx.ca = Math.max(fx.ca, Math.exp(-d * 3) * 18); }
  }
  pathResult(c, t, { t0: 73.2, col: COL.secret, breaks: [['alex', 73.5], ['sam', 73.9]], drift: { alex: [-300, 420, 73.7], sam: [300, 420, 74.1] }, youDim: 74.4, from: 2, to: 0, flipAt: 74.4, verdict: 'You kept the secret. | You lost *both of them.*', verdictAt: 75.1, out: 76.65 });
  if (fx) { fx.flash = Math.max(fx.flash, Math.exp(-lt * 5) * 0.55); fx.flashCol = fx.flashCol === COL.secret ? COL.secret : COL.secret; fx.shake += Math.exp(-lt * 5) * 18; for (const b of [73.5, 73.9]) if (t > b) fx.shake += Math.exp(-(t - b) * 6) * 14; }
}
reg('pathB', pathB);

// ═════════════════════════════════════════════════════════════════════════════
//  REWIND 2 → "Or…"
// ═════════════════════════════════════════════════════════════════════════════
reg('rewind2', (c, t, lt, fx) => {
  rewind(c, t, lt, fx, pathB, 76.8, 64.8, 1.1);
  if (lt >= 1.1 && lt < 1.4) { // tape snaps to static
    fx.vhs = 1; fx.osd = null; c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 1400; i++) { const v = hash(i * 1.3 + Math.floor(t * 60) * 7.7); c.fillStyle = `rgba(255,255,255,${v * 0.5})`; c.fillRect(hash(i * 2.1 + t) * W, hash(i * 3.7 + t * 2) * H, 6, 3); }
  }
  if (lt >= 1.4) {
    const p = P(t, 78.25, 0.9);
    c.save(); c.globalAlpha = E.outCubic(p) * (1 - E.inCubic(P(t, 78.95, 0.3)));
    c.translate(CX, 940); const sc = lerp(1.25, 1, E.outCubic(p)) * (1 + 0.6 * E.inCubic(P(t, 78.95, 0.3))); c.scale(sc, sc);
    txt(c, 'Or…', 0, 0, { font: F.serif(260), color: COL.third, glow: 60, blur: (1 - E.outCubic(p)) * 18 });
    c.restore();
    glowDot(c, CX, 940, 500, COL.third, 0.25 * E.outCubic(p));
  }
});

// ═════════════════════════════════════════════════════════════════════════════
//  8 · PATH C — the third door
// ═════════════════════════════════════════════════════════════════════════════
function door(c, t, p, push) {
  const dw = 300, dh = 640, x = CX, y = 960;
  c.save(); c.translate(x, y); const sc = 1 + E.inExpo(push) * 7; c.scale(sc, sc);
  const open = E.inOutCubic(P(p, 0.15, 0.6));
  const lightW = dw * open;
  if (open > 0) {
    rays(c, 0, 0, t, 0.35 * open, '#ffd27a', 22, 1600);
    // floor spill
    const g = c.createLinearGradient(0, dh / 2, 0, dh / 2 + 700); g.addColorStop(0, rgba('#ffd27a', 0.55 * open)); g.addColorStop(1, rgba('#ffd27a', 0));
    c.fillStyle = g; c.beginPath(); c.moveTo(-lightW / 2, dh / 2); c.lineTo(lightW / 2, dh / 2); c.lineTo(lightW * 1.6, dh / 2 + 700); c.lineTo(-lightW * 1.6, dh / 2 + 700); c.fill();
    const lg = c.createRadialGradient(0, 0, 0, 0, 0, dh * 0.8); lg.addColorStop(0, '#fffaf0'); lg.addColorStop(.5, '#ffe2a0'); lg.addColorStop(1, '#ffb84a');
    c.fillStyle = lg; c.fillRect(-lightW / 2, -dh / 2, lightW, dh);
  }
  // frame + leaves
  const fa = E.outCubic(P(p, 0, 0.25));
  c.strokeStyle = rgba('#ffd27a', 0.8 * fa); c.lineWidth = 4; c.shadowColor = '#ffd27a'; c.shadowBlur = 30; c.strokeRect(-dw / 2 - 8, -dh / 2 - 8, dw + 16, dh + 8); c.shadowColor = 'transparent';
  for (const sgn of [-1, 1]) {
    const lw = dw / 2 * (1 - open);
    c.fillStyle = '#0d0b08'; c.fillRect(sgn < 0 ? -dw / 2 : dw / 2 - lw, -dh / 2, lw, dh);
  }
  if (open < 0.05) { c.fillStyle = rgba('#ffe7b0', fa); c.fillRect(-2, -dh / 2, 4, dh); }
  c.restore();
}
reg('pathC', (c, t, lt, fx) => {
  const push = P(t, 79.85, 0.55);
  if (t < 80.45) {
    door(c, t, P(t, 79.2, 0.9), push);
    fx.flash = Math.max(fx.flash, E.inExpo(push) * 1.0); fx.flashCol = '#ffe6b5';
    fx.zoomBlur = Math.max(fx.zoomBlur, E.inCubic(push) * 0.9);
  }
  if (t >= 80.4) {
    fx.flash = Math.max(fx.flash, Math.exp(-(t - 80.4) * 4) * 0.8); fx.flashCol = '#ffe6b5';
    const out = E.inCubic(P(t, 85.95, 0.45));
    c.save(); c.globalAlpha *= 1 - out;
    pathHeader(c, t, 80.45, 'PATH C', 'The third door.', COL.third, 1e9);
    txt(c, scramble('TO: ALEX', P(t, 80.9, 0.6), 4), CX, 600, { font: F.mono(32, 700), ls: 10, color: 'rgba(246,242,234,0.6)', alpha: clamp(P(t, 80.9, .3)) });
    const bub = (text, at, y) => {
      const p = P(t, at, 0.7); if (p <= 0) return; const e = spring(p, 1.2, 6);
      const L = bubbleLayout(text, 900), bx = W - 130 - L.w;
      c.save(); c.translate(bx + L.w, y + L.h); c.scale(1.25 * (0.5 + 0.5 * e), 1.25 * (0.5 + 0.5 * e)); c.translate(-(bx + L.w), -(y + L.h)); c.globalAlpha *= clamp(p * 3);
      c.shadowColor = rgba('#3C8BFF', 0.6); c.shadowBlur = 40;
      const g = c.createLinearGradient(0, y, 0, y + L.h); g.addColorStop(0, '#4594FF'); g.addColorStop(1, '#1F64F2');
      drawBubble(c, bx, y, L.w, L.h, true, g, at > 81.5); c.shadowColor = 'transparent';
      L.lines.forEach((ln, i) => txt(c, ln, bx + BUB.px, y + BUB.py + BUB.lh * i + BUB.lh / 2 + 2, { font: BUB.font, align: 'left' }));
      c.restore();
    };
    bub('you tell sam by sunday.', 81.2, 680);
    bub('or i will.', 81.8, 840);
    words(c, 'The truth should come from *the one who owes it.*', CX, 1200, t, 83.0, { font: F.serif(88), lh: 96, maxW: 920, accent: COL.third, stagger: 0.06 });
    const q = E.outCubic(P(t, 84.7, 0.6));
    txt(c, 'But Alex might never forgive you anyway.', CX, 1480, { font: F.sans(42, 500), color: 'rgba(246,242,234,0.6)', alpha: q, blur: (1 - q) * 8 });
    c.restore();
  }
});

// ═════════════════════════════════════════════════════════════════════════════
//  9 · THREE LENSES
// ═════════════════════════════════════════════════════════════════════════════
const LENSES = [
  { at: 86.4, k: 'K', name: 'IMMANUEL KANT', years: '1724 — 1804', tag: 'DUTY', col: COL.truth, q: 'You may stay silent. You may never lie. *And Sam just asked.*', v: '→ DON’T LIE TO SAM' },
  { at: 89.6, k: 'M', name: 'JOHN STUART MILL', years: '1806 — 1873', tag: 'CONSEQUENCES', col: COL.third, q: 'A truth told now hurts less than *a lie found later.*', v: '→ TELL, AND SOON' },
  { at: 92.8, k: 'A', name: 'ARISTOTLE', years: '384 — 322 BC', tag: 'VIRTUE', col: '#B59BFF', q: 'A true friend wants what is good *for both of them.*', v: '→ FACE ALEX FIRST' },
];
function lensCard(c, L, t, flip, a) {
  const w = 880, h = 1200, x = CX, y = 1030;
  const sx = Math.cos(flip);
  if (Math.abs(sx) < 0.01 || a <= 0) return;
  c.save(); c.globalAlpha *= a; c.translate(x, y); c.scale(sx, 1 - Math.abs(Math.sin(flip)) * 0.04); c.translate(-x, -y);
  c.shadowColor = rgba(L.col, 0.45); c.shadowBlur = 90;
  rr(c, x - w / 2, y - h / 2, w, h, 50);
  const g = c.createLinearGradient(0, y - h / 2, 0, y + h / 2); g.addColorStop(0, rgba(mix('#0b0b10', L.col, 0.16))); g.addColorStop(1, '#09090c');
  c.fillStyle = g; c.fill(); c.shadowColor = 'transparent';
  c.lineWidth = 2.5; c.strokeStyle = rgba(L.col, 0.6); c.stroke();
  // sheen that slides during the flip
  c.save(); c.clip(); const sh = Math.sin(flip) * w; const sg = c.createLinearGradient(x + sh - 200, 0, x + sh + 200, 0); sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(.5, `rgba(255,255,255,${0.18 * Math.abs(Math.sin(flip))})`); sg.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = sg; c.fillRect(x - w / 2, y - h / 2, w, h); c.restore();
  const lt = t - L.at;
  // monogram
  const my = y - h / 2 + 230;
  c.save(); c.translate(x, my); c.rotate(lt * 0.4); c.setLineDash([6, 12]); c.strokeStyle = rgba(L.col, 0.6); c.lineWidth = 2; c.beginPath(); c.arc(0, 0, 150, 0, TAU); c.stroke(); c.restore();
  c.save(); c.strokeStyle = L.col; c.lineWidth = 4; c.shadowColor = L.col; c.shadowBlur = 30; c.beginPath(); c.arc(x, my, 118, 0, TAU); c.stroke(); c.restore();
  txt(c, L.k, x, my + 8, { font: F.serif(190, false), color: COL.ink, glow: 20, glowColor: L.col });
  txt(c, L.name, x, my + 230, { font: F.sans(46, 800), ls: 10 });
  txt(c, L.years, x, my + 286, { font: F.mono(28, 500), ls: 6, color: 'rgba(246,242,234,0.5)' });
  // tag chip
  const tw = measure(c, L.tag, F.mono(30, 800), 10) + 70;
  rr(c, x - tw / 2, my + 330, tw, 66, 33); c.lineWidth = 2.5; c.strokeStyle = L.col; c.stroke();
  txt(c, L.tag, x, my + 364, { font: F.mono(30, 800), ls: 10, color: L.col });
  words(c, L.q, x, y + 260, t, L.at + 0.45, { font: F.serif(74), lh: 82, maxW: 760, accent: L.col, stagger: 0.05 });
  const vq = E.outCubic(P(t, L.at + 1.6, 0.5));
  txt(c, L.v, x, y + h / 2 - 90, { font: F.mono(36, 800), ls: 6, color: L.col, alpha: vq, glow: 18, blur: (1 - vq) * 6 });
  c.restore();
}
reg('lenses', (c, t, lt, fx) => {
  const hp = P(t, 86.5, 0.7), hout = E.inCubic(P(t, 95.6, 0.4));
  c.save(); c.globalAlpha *= 1 - hout;
  txt(c, scramble('THREE LENSES', hp, 6), CX, 190, { font: F.mono(32, 800), ls: 16, color: COL.you, alpha: clamp(hp * 2) });
  words(c, 'on the same secret', CX, 262, t, 86.7, { font: F.serif(64), lh: 70 });
  // progress pips
  LENSES.forEach((L, i) => { const on = t >= L.at; c.fillStyle = on ? L.col : 'rgba(255,255,255,0.2)'; rr(c, CX - 120 + i * 90, 1690, 60, 8, 4); c.fill(); });
  c.restore();
  LENSES.forEach((L, i) => {
    const next = LENSES[i + 1]?.at ?? 95.6;
    const fin = P(t, L.at, 0.6), fout = P(t, next - 0.35, 0.4);
    if (fin <= 0 || fout >= 1) return;
    const flip = fout > 0 ? E.inCubic(fout) * Math.PI / 2 : -(1 - E.outCubic(fin)) * Math.PI / 2;
    lensCard(c, L, t, flip, 1);
    if (fin < 1) { fx.flash = Math.max(fx.flash, Math.exp(-(t - L.at) * 8) * 0.18); fx.flashCol = L.col; }
  });
}, 0, 0.05);

// ═════════════════════════════════════════════════════════════════════════════
//  10 · WHAT WOULD YOU DO? → the loop closes
// ═════════════════════════════════════════════════════════════════════════════
reg('final', (c, t, lt, fx) => {
  fx.flash = Math.max(fx.flash, Math.exp(-lt * 5) * 0.35); fx.flashCol = '#ffffff';
  words(c, 'There’s no *clean* answer.', CX, 940, t, 96.1, { font: F.serif(110), lh: 116, maxW: 960, out: 97.25, accent: COL.you });
  const fadeAll = E.inCubic(P(t, 101.25, 0.8));
  c.save(); c.globalAlpha *= 1 - fadeAll;
  const w1 = P(t, 97.4, 0.5), w2 = P(t, 97.6, 0.5);
  const slamIn = (p, str, y, col, glow) => {
    if (p <= 0) return; const e = E.outExpo(p);
    c.save(); c.translate(CX, y); c.scale(lerp(1.8, 1, e), lerp(1.8, 1, e));
    txt(c, str, 0, 0, { font: F.sans(138, 900), ls: -4, color: col, alpha: clamp(p * 3), blur: (1 - e) * 18, glow, glowColor: col });
    c.restore();
  };
  slamIn(w1, 'WHAT WOULD', 520, COL.ink, 0);
  slamIn(w2, 'YOU DO?', 690, COL.you, 50);
  if (t > 97.6) fx.shake += Math.exp(-(t - 97.6) * 6) * 22;
  pill(c, CX, 960, 880, 'A', 'Tell Sam.', COL.truth, P(t, 97.95, 0.8));
  pill(c, CX, 1110, 880, 'B', 'Keep the secret.', COL.secret, P(t, 98.25, 0.8));
  pill(c, CX, 1260, 880, 'C', 'Give Alex a deadline.', COL.third, P(t, 98.55, 0.8));
  const cp = P(t, 99.2, 0.7);
  txt(c, scramble('COMMENT  A,  B  OR  C', cp, 12), CX, 1430, { font: F.mono(38, 800), ls: 8, alpha: clamp(cp * 2), color: COL.ink });
  txt(c, '↓', CX, 1500 + Math.sin(t * 6) * 8, { font: F.sans(50, 700), alpha: clamp(P(t, 99.6, .4)), color: COL.you });
  const lp = P(t, 100.1, 1.0);
  infinity(c, CX, 1660, 120, E.inOutCubic(lp), t, clamp(lp * 2), { w: 3, sparkR: 0.6, speed: 3 });
  txt(c, 'THE MORAL LOOP', CX, 1790, { font: F.sans(34, 800), ls: 16, alpha: E.outCubic(P(t, 100.5, 0.6)) });
  c.restore();
  // the loop closes on itself
  words(c, '…and then your phone buzzes.', CX, 960, t, 101.75, { font: F.serif(76), lh: 84, out: 102.55, outDur: 0.45, stagger: 0.07 });
  fx.fade = Math.max(fx.fade, E.inCubic(P(t, 102.85, 0.35)));
});
