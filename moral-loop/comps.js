// ─────────────────────────────────────────────────────────────────────────────
//  Components — reusable, time-parameterised drawables
// ─────────────────────────────────────────────────────────────────────────────

// ── avatar orb ──────────────────────────────────────────────────────────────
function avatar(c, x, y, r, col, a = 1, op = {}) {
  if (a <= 0.003 || r <= 0.5) return;
  glowDot(c, x, y, r * (op.glowR || 3.4), col, (op.glow ?? 0.42) * a);
  c.save(); c.globalAlpha *= a;
  c.beginPath(); c.arc(x, y, r, 0, TAU);
  const g = c.createRadialGradient(x - r * .35, y - r * .45, r * .05, x, y, r * 1.05);
  g.addColorStop(0, rgba(mix(col, '#ffffff', .5))); g.addColorStop(.55, rgba(col)); g.addColorStop(1, rgba(mix(col, '#000000', .5)));
  c.fillStyle = g; c.fill();
  c.save(); c.clip();
  if (op.initial) {
    txt(c, op.initial, x, y + r * 0.04, { font: F.sans(r * 0.95, 700), color: 'rgba(255,255,255,0.95)' });
  } else {
    c.fillStyle = rgba(mix(col, '#000000', .6), .5);
    c.beginPath(); c.arc(x, y - r * .16, r * .33, 0, TAU); c.fill();
    c.beginPath(); c.ellipse(x, y + r * .8, r * .62, r * .52, 0, 0, TAU); c.fill();
  }
  c.restore();
  c.lineWidth = Math.max(1.5, r * .05); c.strokeStyle = 'rgba(255,255,255,0.55)';
  c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke();
  if (op.orbit) {
    c.save(); c.translate(x, y); c.rotate(op.orbit);
    c.setLineDash([r * 0.18, r * 0.22]); c.lineWidth = 2; c.strokeStyle = rgba(col, 0.6);
    c.beginPath(); c.arc(0, 0, r * 1.38, 0, TAU); c.stroke(); c.restore();
  }
  c.restore();
}

function nodeLabel(c, x, y, name, sub, col, a, t, t0) {
  if (a <= 0.003) return;
  const p = P(t, t0, 0.7);
  txt(c, scramble(name, p, name.length), x, y, { font: F.sans(40, 800), ls: 14, color: col, alpha: a, glow: 18 });
  if (sub) txt(c, sub, x, y + 52, { font: F.serif(40), color: COL.ink, alpha: a * 0.75 * E.outCubic(P(t, t0 + 0.25, 0.6)) });
}

// ── lock screen ─────────────────────────────────────────────────────────────
function messagesIcon(c, x, y, sz) {
  rr(c, x, y, sz, sz, sz * 0.24);
  const g = c.createLinearGradient(x, y, x, y + sz); g.addColorStop(0, '#6EF08A'); g.addColorStop(1, '#24B847');
  c.fillStyle = g; c.fill();
  c.fillStyle = '#fff'; c.beginPath(); c.ellipse(x + sz / 2, y + sz * 0.47, sz * 0.32, sz * 0.26, 0, 0, TAU); c.fill();
  c.beginPath(); c.moveTo(x + sz * 0.3, y + sz * 0.62); c.lineTo(x + sz * 0.24, y + sz * 0.78); c.lineTo(x + sz * 0.44, y + sz * 0.68); c.fill();
}
function notifCard(c, x, y, w, h, title, body, when, a, op = {}) {
  c.save(); c.globalAlpha *= a;
  c.shadowColor = 'rgba(0,0,0,0.45)'; c.shadowBlur = 40; c.shadowOffsetY = 14;
  rr(c, x, y, w, h, 46); c.fillStyle = op.fill || 'rgba(44,40,50,0.80)'; c.fill();
  c.shadowColor = 'transparent';
  c.lineWidth = 2; c.strokeStyle = 'rgba(255,255,255,0.09)'; c.stroke();
  messagesIcon(c, x + 34, y + 36, 88);
  txt(c, title, x + 150, y + 66, { font: F.sans(42, 700), align: 'left' });
  txt(c, when, x + w - 40, y + 66, { font: F.sans(34, 400), align: 'right', color: 'rgba(255,255,255,0.5)' });
  txt(c, body, x + 150, y + 126, { font: F.sans(41, 400), align: 'left', color: 'rgba(255,255,255,0.9)' });
  c.restore();
}
function lockScreen(c, t, a) {
  if (a <= 0) return;
  c.save(); c.globalAlpha = a;
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#1a1024'); g.addColorStop(.55, '#0d0a14'); g.addColorStop(1, '#050407');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  glowDot(c, 220 + sn(t * .2, 1) * 40, 640, 760, '#7a2a52', 0.55);
  glowDot(c, 880, 1300 + sn(t * .2, 2) * 40, 820, '#5a3a14', 0.5);
  glowDot(c, 560, 1850, 700, '#20305a', 0.5);
  // lock glyph
  c.save(); c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = 6; c.fillStyle = 'rgba(255,255,255,0.85)';
  c.beginPath(); c.arc(CX, 158, 17, Math.PI, 0); c.stroke(); rr(c, CX - 26, 158, 52, 40, 8); c.fill(); c.restore();
  txt(c, 'Thursday, November 26', CX, 262, { font: F.sans(46, 500), color: 'rgba(255,255,255,0.82)' });
  txt(c, '11:47', CX, 418, { font: F.sans(250, 300), ls: -6, color: 'rgba(255,255,255,0.94)' });
  // notifications (newest on top)
  const n1 = spring(P(t, 0.35, 0.9), 1.3, 6.5), n2 = spring(P(t, 1.05, 0.9), 1.3, 6.5);
  const push = E.outCubic(P(t, 1.05, 0.45)) * 236;
  if (n1 > 0) notifCard(c, 40, 640 + push - (1 - n1) * 120, W - 80, 196, 'Alex', 'are you up?', t > 1.05 ? '1m ago' : 'now', clamp(P(t, 0.35, 0.25)));
  if (n2 > 0) notifCard(c, 40, 640 - (1 - n2) * 120, W - 80, 196, 'Alex', 'i need to tell you something.', 'now', clamp(P(t, 1.05, 0.25)));
  // bottom controls
  for (const [x] of [[150], [W - 150]]) {
    c.save(); c.fillStyle = 'rgba(255,255,255,0.12)'; c.beginPath(); c.arc(x, 1710, 62, 0, TAU); c.fill(); c.restore();
  }
  // flashlight + camera glyphs
  c.save(); c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 5;
  rr(c, 136, 1680, 28, 60, 6); c.stroke();
  rr(c, W - 184, 1690, 68, 46, 10); c.stroke(); c.beginPath(); c.arc(W - 150, 1713, 13, 0, TAU); c.stroke(); c.restore();
  rr(c, CX - 140, 1866, 280, 10, 5); c.fillStyle = 'rgba(255,255,255,0.85)'; c.fill();
  c.restore();
}

// ── infinity loop logo ─────────────────────────────────────────────────────
function lemni(sv, a) { const d = 1 + Math.sin(sv) ** 2; return [a * Math.cos(sv) / d, a * Math.sin(sv) * Math.cos(sv) / d]; }
function infinity(c, x, y, a, drawP, t, alpha, op = {}) {
  if (alpha <= 0.003) return;
  const s0 = Math.PI / 2;
  const N = 260, n = Math.floor(N * clamp(drawP));
  const grad = c.createLinearGradient(x - a, 0, x + a, 0);
  grad.addColorStop(0, COL.alex); grad.addColorStop(.5, COL.you); grad.addColorStop(1, COL.sam);
  c.save(); const base = c.globalAlpha * alpha; c.globalAlpha = base; c.lineCap = 'round'; c.lineJoin = 'round';
  const path = () => { c.beginPath(); for (let i = 0; i <= n; i++) { const [px, py] = lemni(s0 + i / N * TAU, a); i ? c.lineTo(x + px, y + py) : c.moveTo(x + px, y + py); } };
  if (n > 1) {
    c.globalCompositeOperation = 'lighter';
    path(); c.strokeStyle = grad; c.lineWidth = op.w ? op.w * 5 : 26; c.globalAlpha = base * 0.12; c.stroke();
    path(); c.lineWidth = op.w ? op.w * 2 : 10; c.globalAlpha = base * 0.35; c.stroke();
    path(); c.lineWidth = op.w || 4.5; c.globalAlpha = base; c.stroke();
  }
  // spark with tail
  if (op.spark !== false && drawP >= 1) {
    const head = s0 + t * (op.speed || 2.4);
    for (let k = 40; k >= 0; k--) {
      const [px, py] = lemni(head - k * 0.028, a);
      const q = 1 - k / 40;
      c.globalAlpha = base * q * q; c.fillStyle = '#fff';
      c.beginPath(); c.arc(x + px, y + py, (op.w || 4.5) * 0.6 + q * 4, 0, TAU); c.fill();
    }
    const [hx, hy] = lemni(head, a);
    c.globalAlpha = base; glowDot(c, x + hx, y + hy, 70 * (op.sparkR || 1), '#fff1d6', 1);
  } else if (n > 1 && drawP < 1) {
    const [hx, hy] = lemni(s0 + n / N * TAU, a); c.globalAlpha = base; glowDot(c, x + hx, y + hy, 60, '#fff1d6', 1);
  }
  c.restore();
}

// ── polaroids ───────────────────────────────────────────────────────────────
const PHOTO = {};
function photo(kind) {
  if (PHOTO[kind]) return PHOTO[kind];
  const S = 400, cv = mk(S, S), p = cv.getContext('2d'), R = mulberry(kind.length * 99 + 7);
  const bokeh = (n, cols, rmin, rmax, ymin, ymax) => {
    p.save(); p.globalCompositeOperation = 'lighter';
    for (let i = 0; i < n; i++) {
      const x = R() * S, y = ymin + R() * (ymax - ymin), r = rmin + R() * (rmax - rmin), col = cols[i % cols.length];
      const g = p.createRadialGradient(x, y, r * .55, x, y, r); g.addColorStop(0, rgba(col, .35 + R() * .3)); g.addColorStop(1, rgba(col, 0));
      p.fillStyle = g; p.beginPath(); p.arc(x, y, r, 0, TAU); p.fill();
    } p.restore();
  };
  if (kind === 'city') {
    let g = p.createLinearGradient(0, 0, 0, S); g.addColorStop(0, '#0a0f2e'); g.addColorStop(.6, '#33204f'); g.addColorStop(1, '#7a3a5c');
    p.fillStyle = g; p.fillRect(0, 0, S, S);
    bokeh(26, ['#ff9ec4', '#ffd38a', '#8fc8ff'], 10, 34, 20, 240);
    let x = 0; while (x < S) {
      const bw = 26 + R() * 50, bh = 90 + R() * 180; p.fillStyle = '#0b0a18'; p.fillRect(x, S - bh, bw, bh);
      for (let wy = S - bh + 10; wy < S - 8; wy += 14) for (let wx = x + 6; wx < x + bw - 6; wx += 11) if (R() < .35) { p.fillStyle = rgba('#ffd58a', .5 + R() * .5); p.fillRect(wx, wy, 5, 7); }
      x += bw + 3;
    }
    // two silhouettes, close together
    p.fillStyle = '#05040a';
    for (const [fx, fh] of [[180, 128], [222, 120]]) { p.beginPath(); p.arc(fx, S - fh, 15, 0, TAU); p.fill(); rr(p, fx - 20, S - fh + 14, 40, fh, 16); p.fill(); }
  } else if (kind === 'road') {
    let g = p.createLinearGradient(0, 0, 0, S * .62); g.addColorStop(0, '#2a1d5e'); g.addColorStop(.55, '#ff6b6b'); g.addColorStop(1, '#ffc86b');
    p.fillStyle = g; p.fillRect(0, 0, S, S);
    const sg = p.createRadialGradient(S / 2, S * .58, 0, S / 2, S * .58, 140); sg.addColorStop(0, 'rgba(255,245,210,1)'); sg.addColorStop(.25, 'rgba(255,220,150,.9)'); sg.addColorStop(1, 'rgba(255,170,90,0)');
    p.fillStyle = sg; p.fillRect(0, 0, S, S);
    const ridge = (base, amp, col, seed) => { p.fillStyle = col; p.beginPath(); p.moveTo(0, S); for (let x = 0; x <= S; x += 8) p.lineTo(x, base - Math.abs(Math.sin(x * 0.018 + seed)) * amp - noise1(x * .05 + seed) * amp * .4); p.lineTo(S, S); p.fill(); };
    ridge(S * .66, 70, '#5a2c55', 1); ridge(S * .72, 50, '#331a3c', 4);
    p.fillStyle = '#140c18'; p.fillRect(0, S * .72, S, S);
    p.fillStyle = '#26202c'; p.beginPath(); p.moveTo(S * .47, S * .72); p.lineTo(S * .53, S * .72); p.lineTo(S * .95, S); p.lineTo(S * .05, S); p.fill();
    p.fillStyle = '#ffd98a'; for (let i = 0; i < 6; i++) { const k = i / 6, y = S * .73 + k * k * S * .27; p.fillRect(S / 2 - 1 - k * 4, y, 2 + k * 8, 4 + k * 14); }
  } else if (kind === 'cake') {
    let g = p.createLinearGradient(0, 0, 0, S); g.addColorStop(0, '#120a08'); g.addColorStop(1, '#3a1d12');
    p.fillStyle = g; p.fillRect(0, 0, S, S);
    bokeh(22, ['#ffb86b', '#ff8a6b', '#ffe2a8'], 12, 38, 10, 200);
    p.fillStyle = '#2a1510'; p.fillRect(0, S * .78, S, S);
    p.fillStyle = 'rgba(255,255,255,0.85)'; p.beginPath(); p.ellipse(200, 352, 150, 22, 0, 0, TAU); p.fill();
    const cg = p.createLinearGradient(90, 0, 310, 0); cg.addColorStop(0, '#d9c3ad'); cg.addColorStop(.45, '#fbefe2'); cg.addColorStop(1, '#c9b29b');
    rr(p, 90, 230, 220, 120, 14); p.fillStyle = cg; p.fill();
    p.fillStyle = '#ff8fb1'; rr(p, 90, 226, 220, 30, 12); p.fill();
    for (let i = 0; i < 9; i++) { p.beginPath(); p.ellipse(104 + i * 24, 256, 9, 12 + (i % 3) * 5, 0, 0, Math.PI); p.fill(); }
    for (let i = 0; i < 4; i++) {
      const cx = 140 + i * 40; p.fillStyle = ['#8fd3ff', '#ffd36b', '#b59bff', '#7fe0b0'][i]; p.fillRect(cx - 4, 176, 8, 50);
      const fg = p.createRadialGradient(cx, 160, 0, cx, 160, 40); fg.addColorStop(0, 'rgba(255,240,200,1)'); fg.addColorStop(.2, 'rgba(255,190,90,.8)'); fg.addColorStop(1, 'rgba(255,140,40,0)');
      p.fillStyle = fg; p.fillRect(cx - 40, 120, 80, 80);
      p.fillStyle = '#fff6dc'; p.beginPath(); p.ellipse(cx, 164, 5, 11, 0, 0, TAU); p.fill();
    }
  }
  // film treatment: light leak + vignette + grain
  p.save(); p.globalCompositeOperation = 'screen';
  const lk = p.createRadialGradient(S * .95, S * .05, 0, S * .95, S * .05, S * .8); lk.addColorStop(0, 'rgba(255,140,60,0.55)'); lk.addColorStop(1, 'rgba(255,100,60,0)');
  p.fillStyle = lk; p.fillRect(0, 0, S, S); p.restore();
  const vg = p.createRadialGradient(S / 2, S / 2, S * .3, S / 2, S / 2, S * .75); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.55)');
  p.fillStyle = vg; p.fillRect(0, 0, S, S);
  for (let i = 0; i < 2600; i++) { p.fillStyle = `rgba(255,255,255,${R() * 0.07})`; p.fillRect(R() * S, R() * S, 1.5, 1.5); }
  return PHOTO[kind] = cv;
}
function polaroid(c, kind, x, y, rot, sc, a, caption, date) {
  if (a <= 0.003) return;
  c.save(); c.globalAlpha *= a; c.translate(x, y); c.rotate(rot); c.scale(sc, sc);
  const w = 440, h = 540;
  c.shadowColor = 'rgba(0,0,0,0.6)'; c.shadowBlur = 50; c.shadowOffsetY = 24;
  c.fillStyle = '#F2EEE6'; c.fillRect(-w / 2, -h / 2, w, h); c.shadowColor = 'transparent';
  c.drawImage(photo(kind), -w / 2 + 20, -h / 2 + 20, 400, 400);
  txt(c, caption, 0, h / 2 - 72, { font: F.serif(40), color: '#2a241e' });
  txt(c, date, 0, h / 2 - 32, { font: F.mono(22, 500), ls: 4, color: 'rgba(42,36,30,0.55)' });
  c.restore();
}

// ── chat UI ─────────────────────────────────────────────────────────────────
const BUB = { font: F.sans(44, 500), lh: 56, px: 34, py: 24, gap: 12, gapSwitch: 26 };
const LAYCACHE = new Map();
function bubbleLayout(text, maxW) {
  const key = text + '|' + maxW; if (LAYCACHE.has(key)) return LAYCACHE.get(key);
  const lines = wrapLines(s, text, BUB.font, maxW - BUB.px * 2);
  const w = Math.max(...lines.map(l => measure(s, l, BUB.font))) + BUB.px * 2;
  const r = { lines, w: Math.max(w, 110), h: lines.length * BUB.lh + BUB.py * 2 }; LAYCACHE.set(key, r); return r;
}
function drawBubble(c, x, y, w, h, me, fill, tail) {
  c.beginPath(); c.roundRect(x, y, w, h, 42);
  c.fillStyle = fill; c.fill();
  if (tail) {
    c.beginPath();
    if (me) { c.moveTo(x + w - 30, y + h - 34); c.quadraticCurveTo(x + w - 2, y + h - 6, x + w + 16, y + h); c.quadraticCurveTo(x + w - 18, y + h + 2, x + w - 50, y + h - 8); }
    else { c.moveTo(x + 30, y + h - 34); c.quadraticCurveTo(x + 2, y + h - 6, x - 16, y + h); c.quadraticCurveTo(x + 18, y + h + 2, x + 50, y + h - 8); }
    c.fill();
  }
}
function chat(c, th, t, box, alpha = 1, op = {}) {
  if (alpha <= 0.003) return;
  const { x, y, w, h } = box;
  c.save(); c.globalAlpha *= alpha;
  // panel
  c.shadowColor = rgba(th.col, 0.35 * (op.glow ?? 1)); c.shadowBlur = 90;
  rr(c, x, y, w, h, 60); c.fillStyle = '#0A0A0D'; c.fill(); c.shadowColor = 'transparent';
  const pg = c.createLinearGradient(0, y, 0, y + 300); pg.addColorStop(0, rgba(th.col, 0.10)); pg.addColorStop(1, rgba(th.col, 0));
  c.fillStyle = pg; c.fill();
  c.lineWidth = 2; c.strokeStyle = 'rgba(255,255,255,0.08)'; c.stroke();
  // status bar
  txt(c, th.clock, x + 70, y + 52, { font: F.sans(32, 600), align: 'left' });
  c.save(); c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 2.5; rr(c, x + w - 128, y + 40, 54, 26, 7); c.stroke();
  c.fillStyle = th.battery < .25 ? '#ff453a' : 'rgba(255,255,255,0.9)'; rr(c, x + w - 124, y + 44, 46 * th.battery, 18, 4); c.fill(); c.restore();
  for (let i = 0; i < 4; i++) { c.fillStyle = 'rgba(255,255,255,0.85)'; rr(c, x + w - 216 + i * 15, y + 62 - (i + 1) * 6, 10, (i + 1) * 6, 2); c.fill(); }
  // header
  const typingNow = th.typing.some(([a, b]) => t >= a && t < b);
  txt(c, '‹', x + 50, y + 152, { font: F.sans(84, 300), color: '#3C8BFF' });
  avatar(c, x + 160, y + 152, 44, th.col, 1, { initial: th.name[0], glow: 0.15, glowR: 2 });
  txt(c, th.name, x + 228, y + 132, { font: F.sans(40, 700), align: 'left' });
  txt(c, typingNow ? 'typing…' : th.status, x + 228, y + 178, { font: F.sans(30, 400), align: 'left', color: typingNow ? rgba(th.col, 0.95) : 'rgba(255,255,255,0.45)' });
  c.fillStyle = 'rgba(255,255,255,0.07)'; c.fillRect(x, y + 226, w, 2);
  // content
  const top = y + 230, bottom = y + h - 150;
  c.save(); c.beginPath(); c.rect(x, top, w, bottom - top + 20); c.clip();
  const maxW = w * 0.72;
  const items = [];
  th.msgs.forEach(m => { if (t >= m.at) items.push({ kind: 'msg', m, at: m.at }); });
  th.typing.forEach(([a, b]) => { if (t >= a && t < b + 0.2) items.push({ kind: 'typing', at: a, end: b }); });
  items.sort((p, q) => p.at - q.at);
  let cy = bottom;
  for (let i = items.length - 1; i >= 0; i--) {
    const it = items[i];
    if (it.kind === 'typing') {
      const grow = E.outCubic(P(t, it.at, 0.25)) * (1 - E.inCubic(P(t, it.end, 0.18)));
      const hh = 96 * grow; if (grow <= 0.01) continue;
      const bx = x + 40, by = cy - hh;
      c.save(); c.globalAlpha *= grow; c.translate(bx, by + hh); c.scale(grow, grow);
      drawBubble(c, 0, -96, 150, 96, false, '#26262B', true);
      for (let k = 0; k < 3; k++) { const ph = (t * 2.6 - k * 0.22) % 1, bump = Math.max(0, Math.sin(ph * TAU)) ; c.fillStyle = `rgba(255,255,255,${0.35 + 0.5 * bump})`; c.beginPath(); c.arc(42 + k * 33, -48 - bump * 9, 11, 0, TAU); c.fill(); }
      c.restore();
      cy -= hh + BUB.gap * grow; continue;
    }
    const m = it.m, me = m.from === 'me';
    if (m.from === 'stamp') { txt(c, m.text, x + w / 2, cy - 30, { font: F.sans(28, 600), color: 'rgba(255,255,255,0.38)' }); cy -= 74; continue; }
    const L = bubbleLayout(m.text, maxW);
    const k = m.at < 0 ? 1 : E.outCubic(P(t, m.at, 0.32));
    const hh = L.h * k;
    const next = items[i + 1];
    const tail = !next || next.kind === 'typing' ? true : (next.m && next.m.from !== m.from);
    const bx = me ? x + w - 40 - L.w : x + 40, by = cy - hh;
    const sp = m.at < 0 ? 1 : spring(P(t, m.at, 0.7), 1.2, 6);
    c.save();
    const ox = me ? bx + L.w : bx, oy = by + hh;
    c.translate(ox, oy); c.scale(0.55 + 0.45 * sp, 0.55 + 0.45 * sp); c.translate(-ox, -oy);
    c.globalAlpha *= clamp(k * 1.6);
    let fill = me ? (() => { const g = c.createLinearGradient(0, by, 0, by + L.h); g.addColorStop(0, '#4594FF'); g.addColorStop(1, '#1F64F2'); return g; })() : '#26262B';
    if (m.style === 'bomb') {
      const pulse = P(t, m.at, 0.01) * (0.5 + 0.5 * Math.exp(-(t - m.at) * 1.2));
      c.shadowColor = rgba(COL.secret, 0.9 * pulse); c.shadowBlur = 60;
      fill = rgba(mix('#26262B', '#5a0f1e', Math.min(1, (t - m.at) * 2)));
    }
    drawBubble(c, bx, by + (hh - L.h), L.w, L.h, me, fill, tail);
    c.shadowColor = 'transparent';
    if (m.style === 'bomb') { c.lineWidth = 3; c.strokeStyle = rgba(COL.secret, 0.8); rr(c, bx, by + (hh - L.h), L.w, L.h, 42); c.stroke(); }
    L.lines.forEach((ln, li) => txt(c, ln, bx + BUB.px, by + (hh - L.h) + BUB.py + BUB.lh * li + BUB.lh / 2 + 2, { font: BUB.font, align: 'left', color: '#fff' }));
    c.restore();
    if (m.read && t > m.at + 0.7) txt(c, m.read, x + w - 50, cy + 26, { font: F.sans(28, 500), align: 'right', color: 'rgba(255,255,255,0.4)', alpha: P(t, m.at + 0.7, 0.3) });
    cy -= hh + (next && next.m && next.m.from !== m.from ? BUB.gapSwitch : BUB.gap) * k + (m.read && t > m.at + 0.7 ? 40 * P(t, m.at + 0.7, 0.3) : 0);
  }
  c.restore();
  // input bar
  const ib = { x: x + 34, y: y + h - 120, w: w - 68, h: 84 };
  rr(c, ib.x + 90, ib.y, ib.w - 90, ib.h, 42); c.lineWidth = 2.5; c.strokeStyle = 'rgba(255,255,255,0.18)'; c.stroke();
  c.fillStyle = 'rgba(255,255,255,0.12)'; c.beginPath(); c.arc(ib.x + 40, ib.y + 42, 38, 0, TAU); c.fill();
  txt(c, '+', ib.x + 40, ib.y + 40, { font: F.sans(54, 300), color: 'rgba(255,255,255,0.7)' });
  const typed = th.input ? th.input(t) : '';
  if (typed) {
    const tw = txt(c, typed, ib.x + 124, ib.y + 44, { font: F.sans(38, 400), align: 'left' });
    if (Math.floor(t * 2.4) % 2 === 0) { c.fillStyle = '#3C8BFF'; c.fillRect(ib.x + 128 + tw, ib.y + 22, 4, 44); }
    c.fillStyle = '#3C8BFF'; c.beginPath(); c.arc(ib.x + ib.w - 42, ib.y + 42, 30, 0, TAU); c.fill();
    txt(c, '↑', ib.x + ib.w - 42, ib.y + 42, { font: F.sans(40, 800) });
  } else txt(c, 'iMessage', ib.x + 124, ib.y + 44, { font: F.sans(38, 400), align: 'left', color: 'rgba(255,255,255,0.3)' });
  c.restore();
}

// ── procedural glass crack ─────────────────────────────────────────────────
const CRACKS = {};
function crackData(seed, maxR) {
  const key = seed + ':' + maxR; if (CRACKS[key]) return CRACKS[key];
  const R = mulberry(seed), lines = [], radials = [];
  const n = 13;
  for (let k = 0; k < n; k++) {
    let ang = k / n * TAU + (R() - .5) * 0.35, x = 0, y = 0, d = 0;
    const pts = [[0, 0, 0]], lim = maxR * (0.45 + R() * 0.6);
    while (d < lim) {
      const st = 22 + R() * 55; ang += (R() - .5) * 0.38; x += Math.cos(ang) * st; y += Math.sin(ang) * st; d = Math.hypot(x, y); pts.push([x, y, d]);
      if (R() < 0.16 && d > 60) { // branch
        let ba = ang + (R() < .5 ? -1 : 1) * (0.4 + R() * 0.5), bx = x, by = y; const bp = [[bx, by, d]];
        const bl = 60 + R() * 200; let bd = 0;
        while (bd < bl) { const bs = 18 + R() * 40; ba += (R() - .5) * .5; bx += Math.cos(ba) * bs; by += Math.sin(ba) * bs; bd += bs; bp.push([bx, by, Math.hypot(bx, by)]); }
        lines.push(bp);
      }
    }
    radials.push(pts); lines.push(pts);
  }
  const at = (pts, r) => pts.find(p => p[2] >= r) || pts[pts.length - 1];
  const shards = [];
  for (const r of [42, 95, 170, 280, 420]) {
    for (let k = 0; k < n; k++) {
      if (R() > 0.72) continue;
      const a = at(radials[k], r * (0.9 + R() * .2)), b = at(radials[(k + 1) % n], r * (0.9 + R() * .2));
      if (a[2] < r * .7 || b[2] < r * .7) continue;
      const mx = (a[0] + b[0]) / 2 * (0.86 + R() * .1), my = (a[1] + b[1]) / 2 * (0.86 + R() * .1);
      lines.push([a, [mx, my, Math.hypot(mx, my)], b]);
      if (r < 200 && R() < .6) shards.push({ pts: [[0, 0], [a[0], a[1]], [b[0], b[1]]], a: 0.03 + R() * 0.09 });
    }
  }
  return CRACKS[key] = { lines, shards };
}
function crack(c, cx, cy, p, seed, maxR = 1100, a = 1, col = '#ffffff') {
  if (p <= 0 || a <= 0.003) return;
  const D = crackData(seed, maxR), reach = p * maxR * 1.05;
  c.save(); c.translate(cx, cy); c.globalAlpha *= a; c.lineJoin = 'round'; c.lineCap = 'round';
  for (const sh of D.shards) { if (reach < 200) continue; c.fillStyle = `rgba(255,255,255,${sh.a})`; c.beginPath(); sh.pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.fill(); }
  const pass = (w, style, comp) => {
    c.globalCompositeOperation = comp; c.strokeStyle = style; c.lineWidth = w; c.beginPath();
    for (const L of D.lines) {
      if (L[0][2] > reach) continue;
      c.moveTo(L[0][0], L[0][1]);
      for (let i = 1; i < L.length; i++) {
        const [x, y, d] = L[i];
        if (d > reach) { const [px, py, pd] = L[i - 1]; const k = clamp((reach - pd) / Math.max(1, d - pd)); c.lineTo(lerp(px, x, k), lerp(py, y, k)); break; }
        c.lineTo(x, y);
      }
    }
    c.stroke();
  };
  pass(5, 'rgba(0,0,0,0.55)', 'source-over');
  pass(7, rgba(col, 0.12), 'lighter');
  pass(2.2, rgba(col, 0.85), 'lighter');
  c.restore();
}

// ── balance scale ──────────────────────────────────────────────────────────
function balance(c, cx, cy, ang, p, a, t) {
  if (a <= 0.003) return;
  c.save(); c.globalAlpha *= a; c.lineCap = 'round';
  const ink = 'rgba(246,242,234,0.9)';
  const e = E.outCubic(p);
  // post & base
  line(c, cx, cy + 420, cx, cy + 420 - 440 * e, ink, 5, 1, 14);
  line(c, cx - 150 * e, cy + 420, cx + 150 * e, cy + 420, ink, 5, 1, 14);
  // pivot
  c.fillStyle = ink; c.beginPath(); c.moveTo(cx, cy - 30); c.lineTo(cx - 22, cy + 8); c.lineTo(cx + 22, cy + 8); c.fill();
  glowDot(c, cx, cy - 22, 60, '#ffffff', 0.4 * e);
  const L = 340 * E.outCubic(P(p, 0.2, 0.8));
  const lx = cx - Math.cos(ang) * L, ly = cy - 22 - Math.sin(ang) * L, rx = cx + Math.cos(ang) * L, ry = cy - 22 + Math.sin(ang) * L;
  line(c, lx, ly, rx, ry, ink, 6, 1, 16);
  const pk = E.outCubic(P(p, 0.5, 0.5));
  const pan = (px, py, col, label1, label2) => {
    if (pk <= 0) return;
    const hang = 230 * pk;
    line(c, px, py, px - 95, py + hang, rgba(col, .8), 2.5, 1);
    line(c, px, py, px + 95, py + hang, rgba(col, .8), 2.5, 1);
    c.save(); c.strokeStyle = col; c.lineWidth = 5; c.shadowColor = col; c.shadowBlur = 24;
    c.beginPath(); c.arc(px, py + hang, 105, 0.05 * Math.PI, 0.95 * Math.PI); c.stroke();
    c.beginPath(); c.moveTo(px - 105, py + hang); c.lineTo(px + 105, py + hang); c.stroke(); c.restore();
    avatar(c, px, py + hang - 36, 34 * pk, col, pk, { glow: .6 });
    txt(c, label1, px, py + hang + 150, { font: F.sans(31, 800), ls: 6, color: col, alpha: pk, glow: 14 });
    txt(c, label2, px, py + hang + 194, { font: F.sans(31, 800), ls: 6, color: col, alpha: pk, glow: 14 });
  };
  pan(lx, ly, COL.sam, 'SAM DESERVES', 'THE TRUTH');
  pan(rx, ry, COL.alex, 'ALEX', 'TRUSTED YOU');
  c.restore();
}

// ── digit roll counter ─────────────────────────────────────────────────────
function counter(c, x, y, from, to, p, col, a = 1) {
  if (a <= 0.003) return;
  const e = spring(p, 1.1, 5.5);
  const sz = 330, cell = sz * 1.0;
  c.save(); c.globalAlpha *= a;
  c.beginPath(); c.rect(x - 260, y - cell * 0.62, 520, cell * 1.24); c.clip();
  const dir = to < from ? 1 : -1;
  for (const [v, off] of [[from, 0], [to, 1]]) {
    const yy = y + (off - e) * cell * dir * -1;
    const k = 1 - Math.min(1, Math.abs(yy - y) / cell);
    txt(c, String(v), x, yy, { font: F.sans(sz, 900), ls: -8, color: rgba(mix(COL.ink, col, off ? 1 : 0.2), 0.25 + 0.75 * k), glow: off ? 50 * k : 0, glowColor: col, blur: (1 - k) * 8 });
  }
  c.restore();
}

// ── timeline list (paths) ──────────────────────────────────────────────────
function timeline(c, items, t, x0, y0, col, a = 1, op = {}) {
  if (a <= 0.003) return;
  const gapY = op.gap || 238;
  c.save(); c.globalAlpha *= a;
  const first = items[0].at, last = items[items.length - 1].at;
  // rail
  const headT = clamp(remap(t, first - 0.3, last + 0.4, 0, 1));
  const railLen = gapY * (items.length - 1) + 60;
  const g = c.createLinearGradient(0, y0, 0, y0 + railLen); g.addColorStop(0, rgba(col, .9)); g.addColorStop(1, rgba(col, .15));
  const cur = items.reduce((acc, it, i) => t >= it.at ? i : acc, -1);
  const headY = y0 + (cur < 0 ? 0 : cur * gapY + gapY * E.inOutCubic(P(t, items[cur].at, (items[cur + 1]?.at ?? 1e9) - items[cur].at)) * (cur < items.length - 1 ? 1 : 0));
  c.save(); c.strokeStyle = rgba(col, 0.18); c.lineWidth = 3; c.setLineDash([2, 14]); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0, y0 + railLen); c.stroke(); c.restore();
  if (cur >= 0) { line(c, x0, y0, x0, Math.min(headY, y0 + railLen), col, 4, 1, 20); glowDot(c, x0, headY, 70, col, 0.9); }
  items.forEach((it, i) => {
    const y = y0 + i * gapY, p = P(t, it.at, 0.5);
    if (p <= 0) return;
    const pop = spring(P(t, it.at, 0.8), 1.4, 6);
    c.save(); c.fillStyle = COL.bg; c.strokeStyle = col; c.lineWidth = 4; c.shadowColor = col; c.shadowBlur = 20 * pop;
    c.beginPath(); c.arc(x0, y, 16 * pop, 0, TAU); c.fill(); c.stroke(); c.fillStyle = col; c.beginPath(); c.arc(x0, y, 7 * pop, 0, TAU); c.fill(); c.restore();
    const lx = x0 + 64;
    txt(c, scramble(it.label, P(t, it.at, 0.55), i + 3), lx, y - 4, { font: F.mono(30, 700), ls: 8, color: col, align: 'left', alpha: clamp(p * 2), glow: 12 });
    const lines = wrapLines(c, it.text, it.quote ? F.serif(56) : F.sans(48, 600), 830);
    lines.forEach((ln, li) => {
      const q = E.outCubic(P(t, it.at + 0.12 + li * 0.08, 0.5));
      txt(c, ln, lx + (1 - q) * 40, y + 56 + li * (it.quote ? 62 : 60), { font: it.quote ? F.serif(56) : F.sans(48, 600), align: 'left', color: it.quote ? rgba(mix(COL.ink, col, .35)) : COL.ink, alpha: q, blur: (1 - q) * 8 });
    });
  });
  c.restore();
}

// ── triangle of friendship ─────────────────────────────────────────────────
// st = { cx, cy, sc, ry, rx, a, nodes:{you,alex,sam:{a,pop,dx,dy,dim}}, edges:[[from,to,p,brk]], crackAS, t }
const TRI = { you: [0, 300, 0], alex: [-310, -200, 0], sam: [310, -200, 0] };
function triangle(c, st) {
  const t = st.t, pts = {};
  for (const k of ['you', 'alex', 'sam']) {
    const n = st.nodes[k] || {}; const [x, y, z] = TRI[k];
    const pr = proj(x * st.sc, y * st.sc, z, st.ry || 0, st.rx || 0, 1700, st.cx, st.cy);
    pts[k] = { x: pr.x + (n.dx || 0), y: pr.y + (n.dy || 0), k: pr.k, n };
  }
  c.save(); c.globalAlpha *= st.a ?? 1;
  const colOf = k => k === 'you' ? COL.you : k === 'alex' ? (st.alexCol || COL.alex) : COL.sam;
  for (const [f, to, p, brk] of st.edges) {
    if (p <= 0) continue;
    const A = pts[f], B = pts[to];
    const ea = Math.min(A.n.a ?? 1, B.n.a ?? 1);
    const g = c.createLinearGradient(A.x, A.y, B.x, B.y); g.addColorStop(0, rgba(colOf(f))); g.addColorStop(1, rgba(colOf(to)));
    if (!brk) {
      const ex = lerp(A.x, B.x, E.outCubic(p)), ey = lerp(A.y, B.y, E.outCubic(p));
      c.save(); c.globalCompositeOperation = 'lighter';
      line(c, A.x, A.y, ex, ey, g, 14, 0.12 * ea); line(c, A.x, A.y, ex, ey, g, 3.5, 0.95 * ea, 18);
      // energy motes
      if (p >= 1) for (let i = 0; i < 4; i++) { const q = fract(t * 0.35 + i / 4 + hash(f.length + to.length)); glowDot(c, lerp(A.x, B.x, q), lerp(A.y, B.y, q), 26, '#ffffff', 0.55 * ea * Math.sin(q * Math.PI)); }
      c.restore();
    } else { // snapping: halves retract toward their nodes, sparks fly
      const bp = brk.p, e = E.outCubic(bp), mxp = lerp(A.x, B.x, 0.5), myp = lerp(A.y, B.y, 0.5);
      const r1 = 0.5 * (1 - e), r2 = 0.5 * (1 - e);
      c.save(); c.globalCompositeOperation = 'lighter';
      line(c, A.x, A.y, lerp(A.x, B.x, r1), lerp(A.y, B.y, r1), g, 3.5, ea * (1 - bp * .6), 16);
      line(c, B.x, B.y, lerp(B.x, A.x, r2), lerp(B.y, A.y, r2), g, 3.5, ea * (1 - bp * .6), 16);
      if (bp < 1) {
        glowDot(c, mxp, myp, 220 * (1 - bp), '#ffffff', (1 - bp) * 1.2);
        for (let i = 0; i < 26; i++) {
          const an = hash(i * 3.3 + brk.seed) * TAU, sp = 300 + hash(i * 7.1 + brk.seed) * 900, tt = bp * 0.9;
          const px = mxp + Math.cos(an) * sp * tt, py = myp + Math.sin(an) * sp * tt + 900 * tt * tt;
          c.fillStyle = rgba(i % 2 ? brk.col || '#fff' : '#fff', (1 - bp)); c.beginPath(); c.arc(px, py, 3 + 3 * (1 - bp), 0, TAU); c.fill();
        }
      }
      c.restore();
    }
  }
  if (st.crackAS > 0) { // fracture along alex–sam edge
    const A = pts.alex, B = pts.sam, mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2;
    crack(c, mx, my, st.crackAS, 77, 260, 1, '#ffd1da');
    glowDot(c, mx, my, 160, COL.secret, 0.5 * st.crackAS * (0.7 + 0.3 * Math.sin(t * 20)));
  }
  for (const k of ['alex', 'sam', 'you']) {
    const Pn = pts[k], n = Pn.n; const a = (n.a ?? 1); if (a <= 0.003) continue;
    const pop = n.pop ?? 1;
    const r = 62 * Pn.k * pop * (st.nodeSc || 1);
    avatar(c, Pn.x, Pn.y, r, colOf(k), a * (1 - (n.dim || 0) * 0.7), { orbit: t * (k === 'you' ? .6 : k === 'alex' ? -.5 : .45) });
    if (n.label) nodeLabel(c, Pn.x, k === 'you' ? Pn.y + r + 52 : Pn.y - r - 118, n.label, n.sub, colOf(k), a * (n.la ?? 1), t, n.lt ?? 0);
  }
  c.restore();
  return pts;
}

// ── option pill ─────────────────────────────────────────────────────────────
function pill(c, x, y, w, letter, text, col, p, a = 1) {
  if (p <= 0 || a <= 0) return;
  const e = spring(p, 1.2, 6);
  c.save(); c.globalAlpha *= clamp(p * 2) * a; c.translate(x + (1 - e) * 160, y);
  c.shadowColor = rgba(col, .6); c.shadowBlur = 40;
  rr(c, -w / 2, -58, w, 116, 58); c.fillStyle = rgba(mix('#0c0c10', col, 0.12)); c.fill(); c.shadowColor = 'transparent';
  c.lineWidth = 3; c.strokeStyle = rgba(col, 0.9); c.stroke();
  c.fillStyle = col; c.beginPath(); c.arc(-w / 2 + 62, 0, 40, 0, TAU); c.fill();
  txt(c, letter, -w / 2 + 62, 2, { font: F.sans(46, 900), color: '#0b0b0f' });
  txt(c, text, -w / 2 + 128, 2, { font: F.sans(46, 700), align: 'left' });
  c.restore();
}
