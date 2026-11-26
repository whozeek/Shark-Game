// ─────────────────────────────────────────────────────────────────────────────
//  THE MORAL LOOP — deterministic frame engine (Canvas 2D)
//  Every frame is a pure function of time t, so frames can be rendered in any
//  order across parallel workers.
// ─────────────────────────────────────────────────────────────────────────────
const W = 1080, H = 1920, CX = W / 2, CY = H / 2;

// ── math ────────────────────────────────────────────────────────────────────
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, k) => a + (b - a) * k;
const inv = (a, b, x) => clamp((x - a) / (b - a));
const remap = (x, a, b, c, d) => lerp(c, d, inv(a, b, x));
const P = (t, a, dur) => clamp((t - a) / dur); // progress of a window
const fract = x => x - Math.floor(x);
const hash = i => fract(Math.sin(i * 127.1 + 311.7) * 43758.5453123);
const TAU = Math.PI * 2;

function noise1(x) { // smooth value noise, range 0..1
  const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
  return lerp(hash(i), hash(i + 1), u);
}
function noise2(x, y) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const h = (a, b) => hash(a * 57.0 + b * 113.0);
  return lerp(lerp(h(ix, iy), h(ix + 1, iy), ux), lerp(h(ix, iy + 1), h(ix + 1, iy + 1), ux), uy);
}
const sn = (x, seed = 0) => noise1(x + seed * 17.13) * 2 - 1; // signed noise

function mulberry(seed) {
  return function () {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

// ── easing ──────────────────────────────────────────────────────────────────
const E = {
  lin: x => x,
  inQuad: x => x * x,
  outQuad: x => 1 - (1 - x) * (1 - x),
  inOutQuad: x => x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2,
  inCubic: x => x * x * x,
  outCubic: x => 1 - Math.pow(1 - x, 3),
  inOutCubic: x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2,
  outQuart: x => 1 - Math.pow(1 - x, 4),
  inQuart: x => x * x * x * x,
  inOutQuart: x => x < .5 ? 8 * x * x * x * x : 1 - Math.pow(-2 * x + 2, 4) / 2,
  outExpo: x => x >= 1 ? 1 : 1 - Math.pow(2, -10 * x),
  inExpo: x => x <= 0 ? 0 : Math.pow(2, 10 * x - 10),
  inOutExpo: x => x <= 0 ? 0 : x >= 1 ? 1 : x < .5 ? Math.pow(2, 20 * x - 10) / 2 : (2 - Math.pow(2, -20 * x + 10)) / 2,
  outBack: (x, s = 1.70158) => 1 + (s + 1) * Math.pow(x - 1, 3) + s * Math.pow(x - 1, 2),
  inBack: (x, s = 1.70158) => (s + 1) * x * x * x - s * x * x,
  outSine: x => Math.sin(x * Math.PI / 2),
  inOutSine: x => -(Math.cos(Math.PI * x) - 1) / 2,
};
// damped overshooting spring: 0 → 1 with a bounce, settled by x = 1
function spring(x, freq = 1.6, damp = 6) {
  if (x <= 0) return 0; if (x >= 1) return 1;
  return 1 - Math.exp(-damp * x) * Math.cos(freq * TAU * x);
}
// envelope: fade in over fi starting at a, hold, fade out over fo ending at b
function env(t, a, b, fi = .3, fo = .3) {
  if (t < a || t > b) return 0;
  return Math.min(fi > 0 ? clamp((t - a) / fi) : 1, fo > 0 ? clamp((b - t) / fo) : 1);
}

// ── color ───────────────────────────────────────────────────────────────────
function hex(h) { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
const rgba = (c, a = 1) => { const [r, g, b] = typeof c === 'string' ? hex(c) : c; return `rgba(${r | 0},${g | 0},${b | 0},${a})`; };
const mix = (c1, c2, k) => { const a = typeof c1 === 'string' ? hex(c1) : c1, b = typeof c2 === 'string' ? hex(c2) : c2; return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)]; };

const COL = {
  bg: '#050507',
  ink: '#F6F2EA',
  you: '#F7CF8C',
  alex: '#FF6F91',
  sam: '#5CB8FF',
  truth: '#4FD8FF',
  secret: '#FF2F55',
  third: '#FFC24B',
  violet: '#8B7BFF',
};

// ── fonts ───────────────────────────────────────────────────────────────────
const F = {
  serif: (s, it = true) => `${it ? 'italic ' : ''}400 ${s}px "Instrument Serif"`,
  sans: (s, w = 600) => `${w} ${s}px "Inter"`,
  mono: (s, w = 500) => `${w} ${s}px "JetBrains Mono"`,
};

// ── canvases ────────────────────────────────────────────────────────────────
function mk(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
const OUT = document.getElementById('c'); OUT.width = W; OUT.height = H;
const o = OUT.getContext('2d');
const SC = mk(W, H), s = SC.getContext('2d');          // scene layer
const TMP = mk(W, H), tctx = TMP.getContext('2d');     // scratch copy
const CH = [mk(W, H), mk(W, H), mk(W, H)].map(c => [c, c.getContext('2d')]); // channel split
const BL = mk(W / 4, H / 4), bctx = BL.getContext('2d'); // bloom
const BL2 = mk(W / 8, H / 8), b2ctx = BL2.getContext('2d');
const BG = mk(W / 6, H / 6), gctx = BG.getContext('2d'); // low-res aurora
const LAY = mk(W, H), lctx = LAY.getContext('2d');      // generic offscreen layer (cards, chat)

// pre-rendered vignette
const VIG = mk(W, H); (() => {
  const v = VIG.getContext('2d');
  const g = v.createRadialGradient(CX, CY * 0.95, H * 0.22, CX, CY, H * 0.72);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.6, 'rgba(0,0,0,0.25)'); g.addColorStop(1, 'rgba(0,0,0,0.82)');
  v.fillStyle = g; v.fillRect(0, 0, W, H);
})();
// pre-rendered scanlines
const SCAN = mk(W, H); (() => {
  const v = SCAN.getContext('2d'); v.fillStyle = 'rgba(0,0,0,0.38)';
  for (let y = 0; y < H; y += 4) v.fillRect(0, y, W, 2);
})();

// ── text helpers ────────────────────────────────────────────────────────────
function txt(c, str, x, y, op = {}) {
  c.save();
  c.font = op.font || F.sans(48);
  c.fillStyle = op.color || COL.ink;
  c.globalAlpha *= op.alpha ?? 1;
  c.textBaseline = op.base || 'middle';
  const ls = op.ls || 0;
  c.letterSpacing = ls + 'px';
  let align = op.align || 'center';
  let w = c.measureText(str).width;
  let dx = x;
  if (align === 'center') dx = x - (w - ls) / 2; else if (align === 'right') dx = x - (w - ls);
  c.textAlign = 'left';
  if (op.glow) { c.shadowColor = op.glowColor || op.color || COL.ink; c.shadowBlur = op.glow; }
  if (op.blur > 0.3) c.filter = `blur(${op.blur.toFixed(1)}px)`;
  if (op.stroke) { c.strokeStyle = op.stroke; c.lineWidth = op.strokeW || 2; c.strokeText(str, dx, y); }
  else c.fillText(str, dx, y);
  c.restore();
  return w - ls;
}
function measure(c, str, font, ls = 0) { c.save(); c.font = font; c.letterSpacing = ls + 'px'; const w = c.measureText(str).width - ls; c.restore(); return w; }

// Tokenise "*accent*" markup into words with accent flags
function tokens(str) {
  const out = []; let acc = false;
  for (let raw of str.split(' ')) {
    let w = raw, a = acc;
    if (w.startsWith('*')) { w = w.slice(1); a = true; acc = true; }
    if (w.endsWith('*')) { w = w.slice(0, -1); acc = false; }
    out.push({ w, a });
  }
  return out;
}
// layout words into centered lines; "|" forces a line break
function layoutWords(c, str, font, maxW, lineH, ls = 0) {
  c.save(); c.font = font; c.letterSpacing = ls + 'px';
  const space = c.measureText(' ').width;
  const lines = [[]]; let lw = 0;
  for (const tk of tokens(str)) {
    if (tk.w === '|') { lines.push([]); lw = 0; continue; }
    const w = c.measureText(tk.w).width - ls;
    const cur = lines[lines.length - 1];
    if (cur.length && lw + space + w > maxW) { lines.push([]); lw = 0; }
    const L = lines[lines.length - 1];
    L.push({ ...tk, width: w });
    lw += (L.length > 1 ? space : 0) + w;
  }
  c.restore();
  const words = []; let i = 0;
  lines.forEach((L, li) => {
    const tw = L.reduce((s, k) => s + k.width, 0) + space * (L.length - 1);
    let x = -tw / 2;
    for (const k of L) { words.push({ ...k, x: x + k.width / 2, y: li * lineH - (lines.length - 1) * lineH / 2, i: i++ }); x += k.width + space; }
  });
  return { words, lines: lines.length, height: lines.length * lineH };
}
// word-by-word reveal with rise + blur; exits with fade/blur
function words(c, str, x, y, t, t0, op = {}) {
  const font = op.font || F.serif(84), lh = op.lh || 96, maxW = op.maxW || 900;
  const stagger = op.stagger ?? 0.07, dur = op.dur ?? 0.55, rise = op.rise ?? 34;
  const t1 = op.out ?? 1e9, outDur = op.outDur ?? 0.35;
  if (t < t0 || t > t1 + outDur) return;
  const L = layoutWords(c, str, font, maxW, lh, op.ls || 0);
  const ox = P(t, t1, outDur);
  for (const w of L.words) {
    const p = P(t, t0 + w.i * stagger, dur);
    if (p <= 0) continue;
    const e = E.outCubic(p);
    const a = p * (1 - ox);
    if (a <= 0.003) continue;
    const blur = (1 - e) * (op.blurAmt ?? 10) + ox * 12;
    txt(c, w.w, x + w.x, y + w.y + (1 - e) * rise - E.inCubic(ox) * 26, {
      font, ls: op.ls || 0, color: w.a ? (op.accent || COL.you) : (op.color || COL.ink),
      alpha: a, blur, glow: w.a ? (op.accentGlow ?? 24) : (op.glow || 0), glowColor: w.a ? (op.accent || COL.you) : undefined,
    });
  }
}
// scrambled text resolving into final string
const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*+=<>/\\';
function scramble(str, p, seed = 1) {
  let out = '';
  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    const th = i / Math.max(1, str.length) * 0.6;
    if (ch === ' ' || p > th + 0.4) out += ch;
    else if (p < th) out += '';
    else out += GLYPHS[Math.floor(hash(i * 13 + seed + Math.floor(p * 40)) * GLYPHS.length)];
  }
  return out;
}
function wrapLines(c, str, font, maxW) {
  c.save(); c.font = font;
  const out = []; let line = '';
  for (const w of str.split(' ')) {
    const test = line ? line + ' ' + w : w;
    if (c.measureText(test).width > maxW && line) { out.push(line); line = w; } else line = test;
  }
  if (line) out.push(line);
  c.restore(); return out;
}

// ── shapes ──────────────────────────────────────────────────────────────────
function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
function glowDot(c, x, y, r, color, a = 1) {
  c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha *= a;
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba(color, 1)); g.addColorStop(.25, rgba(color, .45)); g.addColorStop(1, rgba(color, 0));
  c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.restore();
}
function line(c, x1, y1, x2, y2, color, w = 3, a = 1, glow = 0) {
  c.save(); c.globalAlpha *= a; c.strokeStyle = color; c.lineWidth = w; c.lineCap = 'round';
  if (glow) { c.shadowColor = color; c.shadowBlur = glow; }
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.restore();
}

// ── 3D-ish projection ──────────────────────────────────────────────────────
function proj(x, y, z, ry = 0, rx = 0, f = 1700, cx = CX, cy = CY) {
  let X = x * Math.cos(ry) + z * Math.sin(ry), Z = -x * Math.sin(ry) + z * Math.cos(ry);
  let Y = y * Math.cos(rx) - Z * Math.sin(rx); Z = y * Math.sin(rx) + Z * Math.cos(rx);
  const k = f / (f + Z);
  return { x: cx + X * k, y: cy + Y * k, k };
}

// ── background: mood aurora + dust ─────────────────────────────────────────
const DUST = Array.from({ length: 170 }, (_, i) => ({
  x: hash(i * 3.1) * W, y: hash(i * 7.7) * H, d: 0.25 + hash(i * 1.9) * 0.75,
  s: hash(i * 5.3), tw: hash(i * 9.1) * TAU,
}));
function background(c, t, mood) {
  // mood: {cols:[c1,c2,c3], k: intensity, dust, base}
  c.fillStyle = mood.base || COL.bg; c.fillRect(0, 0, W, H);
  if (mood.k > 0.001) {
    const g = gctx, w = BG.width, h = BG.height;
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'lighter';
    mood.cols.forEach((col, i) => {
      const bx = w * (0.5 + 0.42 * sn(t * 0.07 + i * 3.3, i + 1)), by = h * (0.5 + 0.45 * sn(t * 0.055 + i * 5.1, i + 7));
      const r = w * (0.75 + 0.25 * noise1(t * 0.1 + i));
      const gr = g.createRadialGradient(bx, by, 0, bx, by, r);
      gr.addColorStop(0, rgba(col, 0.55)); gr.addColorStop(0.5, rgba(col, 0.16)); gr.addColorStop(1, rgba(col, 0));
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
    });
    c.save(); c.globalAlpha = mood.k; c.globalCompositeOperation = 'lighter';
    c.imageSmoothingQuality = 'high'; c.drawImage(BG, 0, 0, W, H); c.restore();
  }
  if (mood.dust > 0) {
    c.save(); c.globalCompositeOperation = 'lighter';
    for (const p of DUST) {
      const y = ((p.y - t * 26 * p.d) % (H + 40) + H + 40) % (H + 40) - 20;
      const x = p.x + Math.sin(t * 0.3 * p.d + p.tw) * 30 * p.d;
      const a = mood.dust * p.d * (0.25 + 0.75 * (0.5 + 0.5 * Math.sin(t * 1.3 + p.tw))) * 0.55;
      const r = 1 + p.d * 2.4;
      c.fillStyle = rgba(mood.dustCol || '#ffe9c7', a);
      c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
    }
    c.restore();
  }
}

// ── post-processing ────────────────────────────────────────────────────────
function newFX() { return { shake: 0, roll: 0, zoom: 1, ca: 0, glitch: 0, vhs: 0, bloom: 0.55, flash: 0, flashCol: '#ffffff', fade: 0, zoomBlur: 0, zbx: CX, zby: CY, vig: 1, whip: 0, desat: 0, osd: null }; }

function channelSplit(src, amt, ang = 0) {
  const dx = Math.cos(ang) * amt, dy = Math.sin(ang) * amt;
  const cols = ['#ff0000', '#00ff00', '#0000ff'], offs = [[-dx, -dy], [0, 0], [dx, dy]];
  CH.forEach(([cv, cc], i) => {
    cc.globalCompositeOperation = 'source-over'; cc.clearRect(0, 0, W, H);
    cc.drawImage(src, 0, 0);
    cc.globalCompositeOperation = 'multiply'; cc.fillStyle = cols[i]; cc.fillRect(0, 0, W, H);
  });
  o.save(); o.fillStyle = '#000'; o.fillRect(0, 0, W, H); o.globalCompositeOperation = 'lighter';
  CH.forEach(([cv], i) => o.drawImage(cv, offs[i][0], offs[i][1]));
  o.restore();
}

function post(t, fx) {
  o.save(); o.fillStyle = '#000'; o.fillRect(0, 0, W, H);
  // camera shake / roll / zoom
  const sx = sn(t * 31, 1) * fx.shake, sy = sn(t * 29, 2) * fx.shake;
  const rot = fx.roll + sn(t * 17, 3) * fx.shake * 0.0009;
  const z = fx.zoom * (1 + Math.min(fx.shake, 60) * 0.0012);
  o.translate(CX + sx, CY + sy); o.rotate(rot); o.scale(z, z); o.translate(-CX, -CY);
  o.drawImage(SC, 0, 0);
  if (fx.zoomBlur > 0.01) { // radial zoom blur
    o.globalCompositeOperation = 'lighter';
    const n = 7;
    for (let i = 1; i <= n; i++) {
      const k = 1 + fx.zoomBlur * 0.06 * i;
      o.globalAlpha = 0.5 / n * Math.min(1, fx.zoomBlur * 1.5);
      o.save(); o.translate(fx.zbx, fx.zby); o.scale(k, k); o.translate(-fx.zbx, -fx.zby); o.drawImage(SC, 0, 0); o.restore();
    }
  }
  if (fx.whip > 0.01) { // horizontal motion blur
    o.globalCompositeOperation = 'lighter';
    for (let i = -4; i <= 4; i++) { if (!i) continue; o.globalAlpha = 0.09 * Math.min(1, fx.whip); o.drawImage(SC, i * fx.whip * 22, 0); }
  }
  o.restore();

  if (fx.ca > 0.3 || fx.glitch > 0.01 || fx.vhs > 0.01) { tctx.globalCompositeOperation = 'copy'; tctx.drawImage(OUT, 0, 0); tctx.globalCompositeOperation = 'source-over'; }
  if (fx.vhs > 0.01) vhs(t, fx);
  if (fx.glitch > 0.01) glitch(t, fx);
  if (fx.ca > 0.3) { tctx.globalCompositeOperation = 'copy'; tctx.drawImage(OUT, 0, 0); tctx.globalCompositeOperation = 'source-over'; channelSplit(TMP, fx.ca, sn(t * 3, 9) * 0.4); }

  // bloom (threshold via contrast, then two blur scales)
  if (fx.bloom > 0) {
    bctx.save(); bctx.globalCompositeOperation = 'copy'; bctx.filter = 'brightness(1.05) contrast(2.6) blur(5px)';
    bctx.drawImage(OUT, 0, 0, BL.width, BL.height); bctx.restore();
    b2ctx.save(); b2ctx.globalCompositeOperation = 'copy'; b2ctx.filter = 'blur(9px)';
    b2ctx.drawImage(BL, 0, 0, BL2.width, BL2.height); b2ctx.restore();
    o.save(); o.globalCompositeOperation = 'lighter'; o.imageSmoothingQuality = 'high';
    o.globalAlpha = fx.bloom * 0.55; o.drawImage(BL, 0, 0, W, H);
    o.globalAlpha = fx.bloom * 0.7; o.drawImage(BL2, 0, 0, W, H);
    o.restore();
  }
  if (fx.desat > 0.01) { o.save(); o.globalCompositeOperation = 'saturation'; o.globalAlpha = fx.desat; o.fillStyle = '#808080'; o.fillRect(0, 0, W, H); o.restore(); }
  if (fx.flash > 0.001) { o.save(); o.globalCompositeOperation = 'lighter'; o.globalAlpha = clamp(fx.flash); o.fillStyle = fx.flashCol; o.fillRect(0, 0, W, H); o.restore(); }
  if (fx.vig > 0) { o.save(); o.globalAlpha = fx.vig; o.drawImage(VIG, 0, 0); o.restore(); }
  if (fx.osd) fx.osd(o);
  if (fx.fade > 0.001) { o.save(); o.globalAlpha = clamp(fx.fade); o.fillStyle = '#000'; o.fillRect(0, 0, W, H); o.restore(); }
}

function glitch(t, fx) {
  const g = fx.glitch, fr = Math.floor(t * 24);
  const n = 6 + Math.floor(g * 14);
  for (let i = 0; i < n; i++) {
    const r = hash(fr * 31 + i * 7.3);
    if (r > g * 1.1) continue;
    const y = hash(fr * 13 + i) * H, h = 8 + hash(fr * 7 + i * 3) * 140 * g;
    const dx = (hash(fr * 5 + i * 11) - 0.5) * 260 * g;
    o.drawImage(TMP, 0, y, W, h, dx, y, W, h);
    if (hash(fr + i * 2.2) < 0.25 * g) {
      o.save(); o.globalCompositeOperation = 'lighter'; o.globalAlpha = 0.35 * g;
      o.fillStyle = [COL.secret, COL.truth, '#ffffff'][i % 3]; o.fillRect(0, y, W, h * 0.3); o.restore();
    }
  }
}

function vhs(t, fx) {
  const v = fx.vhs, fr = Math.floor(t * 60);
  // band displacement
  for (let y = 0; y < H; y += 6) {
    const big = Math.pow(noise1(y * 0.004 + t * 9), 6) * 140;
    const off = (sn(y * 0.05 + t * 40, 3) * 8 + big * (hash(Math.floor(y / 60) + fr) > 0.6 ? 1 : 0.2)) * v;
    o.drawImage(TMP, 0, y, W, 6, off, y, W, 6);
  }
  // tracking noise bands
  o.save(); o.globalCompositeOperation = 'lighter';
  for (let b = 0; b < 2; b++) {
    const by = ((t * (b ? 900 : 1500) + b * 700) % (H + 300)) - 150;
    for (let i = 0; i < 260 * v; i++) {
      const x = hash(fr * 3 + i + b * 1000) * W, y = by + (hash(fr * 7 + i * 1.7 + b) - 0.5) * (b ? 50 : 120);
      o.fillStyle = `rgba(255,255,255,${0.25 + hash(i + fr) * 0.5})`;
      o.fillRect(x, y, 2 + hash(i * 3 + fr) * 30, 2);
    }
  }
  o.restore();
  o.save(); o.globalAlpha = 0.55 * v; o.drawImage(SCAN, 0, (fr % 2) * 2); o.restore();
}

// ── orchestration ──────────────────────────────────────────────────────────
const SCENES = []; // {a, b, draw(t, lt, fx)} registered by scenes.js
let MOOD = () => ({ cols: ['#000'], k: 0, dust: 0 });

function renderFrame(t) {
  const fx = newFX();
  s.save();
  s.globalAlpha = 1; s.globalCompositeOperation = 'source-over'; s.filter = 'none';
  background(s, t, MOOD(t, fx));
  for (const sc of SCENES) {
    if (t >= sc.a - (sc.pre || 0) && t < sc.b + (sc.post || 0)) {
      s.save(); sc.draw(s, t, t - sc.a, fx); s.restore();
    }
  }
  s.restore();
  post(t, fx);
}
window.renderFrame = renderFrame;
