// What you see through a shop window: a real room, worked out per pixel by following the view ray inside.
// Each trade has its own furniture. Distances are in metres; z runs from the glass into the shop.
export const SHOP_KIND = { cafe: 0, restaurant: 0, bar: 1, books: 2, records: 2, grocery: 3, deli: 3, flowers: 4, laundry: 5, tea: 6, shop: 7 };

export const shopPars = (n) => /* glsl */`
uniform vec4 uShop[${n}]; // kind, lamp colour
// goods standing on shelves: x along the shelf, y up
vec3 raGoods(vec2 p, float seed, float w, float h, float bright){
  float row = floor(p.y / h), fy = fract(p.y / h); float off = raHash12(vec2(row, seed)) * 7.0;
  float cx = (p.x + off) / w, id = floor(cx), fx = fract(cx); vec3 r = raHash32(vec2(id + seed * 13.0, row + 5.0));
  vec3 col = mix(vec3(0.42, 0.27, 0.18), vec3(r.x, mix(r.x, r.y, 0.55), r.z * mix(0.35, 0.8, r.y)), 0.65) * bright * (0.7 + 0.3 * smoothstep(0.0, 0.25, fx) * smoothstep(1.0, 0.75, fx));
  float item = step(fy, 0.45 + 0.4 * r.z) * step(0.06, fx) * step(r.x, 0.93);
  vec3 back = vec3(0.1, 0.075, 0.06); vec3 c = mix(back * (0.5 + fy), col, item);
  return mix(c, vec3(0.3, 0.2, 0.13), step(0.92, fy)); // the board above
}
// someone standing or sitting side-on, feet at y = 0: returns coverage
float raPerson(vec2 m, float seed, bool sit, out vec3 col){
  vec3 h = raHash32(vec2(floor(seed * 997.0), 3.0)); float y = m.y + (sit ? 0.4 : 0.0), lean = (h.z - 0.5) * 0.08 * (y - 0.9); m.x -= lean;
  vec2 hd = (vec2(m.x, y) - vec2(0.0, 1.6)) * vec2(1.2, 0.95); float head = length(hd) - 0.108, neck = max(abs(m.x) - 0.045, abs(y - 1.48) - 0.06);
  vec2 tq = abs(vec2(m.x, y - 1.14)) - vec2(0.12, 0.2); float torso = length(max(tq, 0.0)) - 0.085 + 0.02 * smoothstep(1.3, 1.0, y);
  float legs = sit ? max(abs(m.x) - 0.15, abs(y - 0.84) - 0.07) : max(abs(abs(m.x) - 0.075) - 0.062, abs(y - 0.45) - 0.45);
  if (sit) legs = min(legs, max(abs(abs(m.x) - 0.09) - 0.05, abs(y - 0.62) - 0.2));
  vec3 coat = mix(vec3(0.16, 0.16, 0.2), h * vec3(0.75, 0.6, 0.62), 0.55); float side = 0.7 + 0.45 * smoothstep(-0.18, 0.2, m.x + 0.05 * sin(y * 9.0));
  col = legs < 0.0 && torso > 0.0 ? vec3(0.07, 0.075, 0.1) : coat * side;
  if (torso < 0.0 && abs(abs(m.x) - 0.125) < 0.008 && y < 1.3) col *= 0.6; // arms against the body
  if (min(head, neck) < 0.0 && torso > 0.0) col = mix(vec3(0.3, 0.18, 0.12), vec3(0.8, 0.58, 0.45), h.y) * side;
  if (head < 0.0 && (hd.y > 0.035 - 0.05 * h.z || abs(hd.x) > 0.082 && hd.y > -0.06 - 0.06 * h.x)) col = mix(vec3(0.05, 0.035, 0.03), vec3(0.35, 0.22, 0.12), h.x * h.x);
  return step(min(min(head, neck), min(torso, legs)), 0.0);
}
vec3 raShop(vec2 l, vec3 rd, int idx, float seed, float t, float fine, float open){
  vec4 S = uShop[idx]; int kind = int(S.x + 0.5); vec3 lamp = S.yzw;
  vec3 far = lamp * mix(0.1, 0.44, smoothstep(0.15, 0.78, l.y)) * (0.62 + 0.6 * raNoise(vec2(l.x * 11.0, seed * 50.0 + floor(l.y * 3.0) * 3.7)));
  if (fine <= 0.0) return far;
  const float W = 4.0, H = 3.45; float D = 4.6 + 1.6 * raHash12(vec2(seed, 2.0));
  vec3 p = vec3((l.x - 0.5) * 8.0, l.y * 4.5, 0.0), e = 1.0 / max(abs(rd), vec3(1e-4));
  float tx = (W - p.x * sign(rd.x)) * e.x, ty = (rd.y > 0.0 ? max(H - p.y, 0.0) : p.y) * e.y, tz = D * e.z, tt = min(tx, min(ty, tz));
  vec3 q = p + rd * tt, n = tt == tz ? vec3(0, 0, -1) : tt == ty ? vec3(0.0, -sign(rd.y), 0.0) : vec3(-sign(rd.x), 0.0, 0.0);
  vec3 h = raHash32(vec2(seed * 53.0, float(idx) + 1.0));
  bool eat = kind <= 1 || kind == 6;
  vec3 paint = kind == 1 ? vec3(0.3, 0.12, 0.09) : kind == 5 ? vec3(0.75, 0.82, 0.85) : mix(vec3(0.78, 0.66, 0.5), 0.35 + 0.5 * h, 0.4);
  vec3 wood = mix(vec3(0.36, 0.2, 0.11), vec3(0.5, 0.33, 0.19), h.y), c;
  if (n.y > 0.5) { // floor
    if (kind == 0 || kind == 3 || kind == 5) c = mix(vec3(0.14), vec3(0.62, 0.58, 0.52), mod(floor(q.x * 2.5) + floor(q.z * 2.5), 2.0));
    else c = wood * (0.7 + 0.3 * raHash12(vec2(floor(q.x * 7.0), floor(q.z * 0.7 + floor(q.x * 7.0) * 0.37)))) * (0.8 + 0.2 * step(0.06, fract(q.x * 7.0)));
  } else if (n.y < -0.5) c = paint * 0.55 * (0.75 + 0.25 * step(0.16, fract(q.z * 0.9)));
  else {
    bool back = tt == tz; float a = back ? q.x : q.z + 20.0; vec2 w = vec2(a, q.y);
    if (kind == 2) c = raGoods(w, seed + n.x, 0.055, 0.34, 0.75);
    else if (kind == 3) c = raGoods(w, seed + n.x, 0.11, 0.4, 0.8);
    else if (kind == 5 && back) { // washing machines, two high
      vec2 g = vec2(fract(a / 0.8) - 0.5, fract(q.y / 1.05) - 0.5) * vec2(0.8, 1.05); float r = length(g); vec2 gi = floor(vec2(a / 0.8, q.y / 1.05));
      c = vec3(0.74, 0.78, 0.8) * (0.85 + 0.15 * step(0.02, 0.4 - abs(g.x)));
      if (q.y < 2.1) { c = mix(c, vec3(0.35), step(r, 0.27)); if (r < 0.23) { float on = step(0.45, raHash12(gi + seed)) * open, an = atan(g.y, g.x) + t * 3.0 * on; c = mix(vec3(0.05, 0.08, 0.11), raHash32(vec2(floor(an * 1.1), gi.x)) * 0.7, on * smoothstep(0.23, 0.08, r)); } }
      else c = paint;
    } else if (kind == 6) c = mix(vec3(0.95, 0.85, 0.68), vec3(0.16, 0.09, 0.05), max(step(0.45, abs(fract(a * 2.2) - 0.5)), step(0.46, abs(fract(q.y * 1.7) - 0.5))) * step(0.5, q.y)) * (q.y < 0.5 ? 0.35 : 0.8);
    else if (kind == 5) c = paint;
    else {
      c = q.y < 1.1 ? wood * (0.75 + 0.25 * step(0.05, fract(a * 2.4))) : paint * 0.8;
      if (q.y > 1.08 && q.y < 1.15) c = wood * 0.5;
      if (back && eat && abs(q.x) < 2.4 && q.y > 1.3 && q.y < 2.65) { // bottles and cups behind the counter
        vec2 b = vec2(q.x / 0.14, (q.y - 1.3) / 0.45); vec3 r = raHash32(floor(b) + seed); float sl = smoothstep(0.34, 0.26, abs(fract(b.x) - 0.5)) * step(fract(b.y), 0.45 + 0.35 * r.x) * step(0.1, r.y);
        c = mix(vec3(0.16, 0.1, 0.07), mix(vec3(0.75, 0.7, 0.6), mix(vec3(0.6, 0.3, 0.06), vec3(0.12, 0.4, 0.2), step(0.5, r.z)) * 1.6, kind == 1 ? 1.0 : 0.35), sl); c = mix(c, wood, step(0.94, fract(b.y)));
      } else if (kind == 7 || kind == 4) { // a rail of clothes, boxes or pots along the walls
        if (q.y > 0.35 && q.y < 1.6 && kind == 7) c = mix(vec3(0.24, 0.2, 0.18), raHash32(vec2(floor(a * 9.0), seed)) * vec3(0.9, 0.75, 0.7), 0.55) * (0.55 + 0.45 * sin(fract(a * 9.0) * 3.14)) * step(raHash12(vec2(floor(a * 9.0), 4.0)), 0.9);
        if (q.y > 1.9) { vec2 f = abs(vec2(fract(a / 1.5) - 0.5, (q.y - 2.35) / 0.8)) * vec2(1.5, 0.8); if (max(f.x / 0.42, f.y / 0.28) < 1.0) c = max(f.x / 0.38, f.y / 0.24) < 1.0 ? raHash32(vec2(floor(a / 1.5), seed + 9.0)) * 0.7 + 0.1 : vec3(0.08, 0.06, 0.05); }
      } else if (q.y > 1.5) { vec2 f = abs(vec2(fract(a / 1.9) - 0.5, (q.y - 2.0) / 1.0)) * vec2(1.9, 1.0); if (f.x < 0.34 && f.y < 0.25) c = f.x < 0.3 && f.y < 0.21 ? 0.08 + 0.55 * raHash32(vec2(floor(a / 1.9), seed + 3.0)) : vec3(0.07, 0.05, 0.04); }
    }
  }
  // three rows of lamps light the room
  float pit = kind == 3 || kind == 5 || kind == 7 || kind == 2 ? 2.0 : 1.55; vec3 L = vec3((fract(q.x / pit) - 0.5) * pit, 2.55 - q.y, q.z - clamp(floor(q.z / 1.7) * 1.7 + 0.85, 0.85, D - 0.6));
  float lit = 0.1 + 0.95 / (0.7 + dot(L, L) * 0.75); float corner = 1.0 - 0.45 * exp(-min(min(W - abs(q.x), D - q.z), min(q.y, H - q.y)) * 5.0);
  c *= lamp * lit * corner;
  // the counter: a real box across the back
  if (kind != 2 && kind != 5) {
    float cz = D - 1.5, bt = cz * e.z; vec3 b = p + rd * bt; float cw = kind == 7 || kind == 4 ? 1.1 : 2.3, sx = (h.x - 0.5) * 1.2;
    float tp = rd.y < 0.0 ? (p.y - 1.05) * e.y : 1e9; vec3 u = p + rd * tp;
    float man = (cz + 0.75) * e.z; vec3 m = p + rd * man; vec3 pc; float who = (h.z - 0.5) * 2.0 + sin(t * 0.13 + seed * 40.0) * 0.5;
    if (man < tt && open > 0.5 && raPerson(m.xy - vec2(who, 0.0), seed + 0.3, false, pc) > 0.5) c = pc * lamp * 0.9;
    if (tp < tt && u.z > cz && u.z < cz + 0.55 && abs(u.x - sx) < cw) c = wood * lamp * 1.05;
    if (bt < tt && b.y < 1.05 && abs(b.x - sx) < cw) { c = mix(wood * 0.55, paint * 0.5, step(0.12, abs(fract(b.x * 1.3) - 0.5) * 2.0)) * lamp * (0.35 + 0.35 * b.y);
      if (eat && kind != 1 && b.y > 0.5 && b.y < 0.98 && abs(b.x - sx) < 1.2) c = raGoods(b.xy, seed + 2.0, 0.17, 0.25, 1.0) * lamp * 1.1 + lamp * 0.1; } // cakes behind glass
  }
  // rows of tables, shelves or displays between you and the back, far row first
  for (int i = 1; i >= 0; i--) {
    float z = i == 1 ? 2.5 : 1.05, zt = z * e.z; if (zt > tt) continue; vec3 b = p + rd * zt; if (abs(b.x) > W) continue;
    float near = i == 0 ? 0.8 : 0.95;
    if (eat) {
      float per = 2.0, cx = b.x / per + float(i) * 0.5, id = floor(cx), x = (fract(cx) - 0.5) * per; vec3 r = raHash32(vec2(id + seed * 31.0, float(i) + 7.0)), pc;
      for (int s = 0; s < 2; s++) { float sg = s == 0 ? -1.0 : 1.0; float px = x * sg + 0.62; // chairs face each other
        if (px > -0.24 && px < 0.24 && b.y < 0.95 && b.y > 0.1 && (b.y > 0.5 && abs(px + 0.2) < 0.025 || abs(b.y - 0.46) < 0.02 || b.y < 0.46 && abs(abs(px) - 0.19) < 0.015)) c = wood * lamp * 0.3;
        if (open > 0.5 && (s == 0 ? r.x : r.y) < 0.62 && raPerson(vec2(px + sin(t * 0.4 + r.z * 30.0 + sg) * 0.015, b.y), r.z + sg * 0.37 + seed, true, pc) > 0.5) c = pc * lamp * near * (0.55 + 0.25 * b.y); }
      float ax = abs(x); if (ax < 0.42 && abs(b.y - 0.74) < 0.022) c = wood * lamp * 1.3; else if (ax < 0.028 && b.y < 0.74) c = vec3(0.04) * lamp;
      if (b.y > 0.76 && b.y < 0.86 && abs(ax - 0.17) < 0.04) c = vec3(0.85, 0.8, 0.72) * lamp; // cups
      if (r.z > 0.4 && ax < 0.03 && b.y > 0.76 && b.y < 0.84) c = vec3(1.6, 0.9, 0.35) * (0.85 + 0.15 * sin(t * 9.0 + r.x * 40.0)); // a candle
    } else if (kind == 4) { // banks of flowers in buckets
      for (int s = 0; s < 2; s++) {
        float per = s == 0 ? 0.5 : 0.62, base = (s == 0 ? 0.45 : 0.0) + (i == 1 ? 0.45 : 0.0), cx = b.x / per + seed * 7.0 + float(s) * 0.5, id = floor(cx); vec3 r = raHash32(vec2(id, seed * 19.0 + float(s + i * 2)));
        vec2 m = vec2((fract(cx) - 0.5) * per, b.y - base - 0.34); float R = 0.17 + 0.09 * r.x, d = length(m * vec2(1.0, 0.85) - vec2(0.0, 0.16)) - R - 0.03 * sin(atan(m.y - 0.16, m.x) * 7.0 + r.y * 30.0);
        if (b.y < base + 0.02 && b.y > base - 0.03) c = wood * 0.5 * lamp;
        if (m.y < 0.0 && m.y > -0.32 && abs(m.x) < 0.13 + 0.1 * m.y) c = mix(vec3(0.42, 0.45, 0.47), vec3(0.45, 0.25, 0.16), step(0.5, r.y)) * (0.6 + 2.2 * (m.x + 0.1)) * lamp;
        if (d < 0.0 && m.y > -0.03) { vec2 g = m / 0.062; g.x += mod(floor(g.y), 2.0) * 0.5; vec3 f = raHash32(floor(g) + id * 7.0); vec2 o = fract(g) - 0.5 - (f.xy - 0.5) * 0.35; float pl = length(o);
          vec3 bl = r.z < 0.25 ? vec3(0.85, 0.12, 0.2) : r.z < 0.45 ? vec3(0.95, 0.72, 0.16) : r.z < 0.65 ? vec3(0.9, 0.45, 0.6) : r.z < 0.82 ? vec3(0.9, 0.87, 0.8) : vec3(0.48, 0.32, 0.75);
          c = (pl < 0.4 && f.z < 0.75 ? bl * (0.55 + 0.5 * f.x) * (1.0 - 0.5 * smoothstep(0.16, 0.05, pl)) : vec3(0.06, 0.16, 0.06) * (0.6 + f.y)) * (0.7 + 1.6 * max(m.y - 0.05, 0.0)) * lamp * near; }
      }
    } else if (kind == 2 || kind == 3) { // low island shelves, with a browser or two
      float x = b.x - (h.y - 0.5) * 3.0 - float(i) * 1.3; if (abs(x) < 1.25 && b.y < 1.15) c = raGoods(b.xy, seed + float(i) * 3.0, kind == 2 ? 0.05 : 0.12, 0.38, 0.9) * lamp * near;
      vec3 pc; if (open > 0.5 && h.z + float(i) * 0.3 < 0.85 && raPerson(vec2(x - 1.75 - sin(t * 0.17 + float(i) * 2.0) * 0.2, b.y), h.x + float(i) * 0.21, false, pc) > 0.5) c = pc * lamp * 0.75;
    } else if (kind == 7) { // mannequins by the glass, a table of folded things behind
      if (i == 0) { float x = (fract(b.x / 2.2 + h.x) - 0.5) * 2.2, id = floor(b.x / 2.2 + h.x); vec3 pc; if (b.y > 0.18 && raPerson(vec2(x, b.y - 0.18), raHash12(vec2(id, seed)), false, pc) > 0.5) c = (b.y > 1.7 ? vec3(0.75, 0.72, 0.68) : mix(vec3(0.5, 0.42, 0.36), raHash32(vec2(id, seed + 4.0)), 0.4) * 0.8) * lamp * 0.9; if (b.y < 0.18) c = vec3(0.5, 0.45, 0.4) * lamp; }
      else if (abs(b.x - h.y) < 1.0 && b.y < 0.95) c = b.y > 0.72 ? raGoods(b.xy, seed, 0.3, 0.08, 1.0) * lamp : wood * 0.4 * lamp;
    }
    // hanging lamps above each row
    vec2 g = vec2((fract(b.x / pit) - 0.5) * pit, b.y - (pit > 1.9 ? 3.05 : 2.45)); float r = pit > 1.9 ? length(max(abs(g) - vec2(0.5, 0.0), 0.0)) : length(g * vec2(1.0, 1.15));
    if (pit < 1.9 && abs(g.x) < 0.01 && g.y > 0.0) c = vec3(0.02);
    c += lamp * (smoothstep(pit > 1.9 ? 0.05 : 0.14, pit > 1.9 ? 0.03 : 0.11, r) * (pit > 1.9 ? 1.0 : 1.7) + (pit > 1.9 ? 0.004 : 0.013) / (0.02 + r * r));
  }
  return mix(far, c, fine);
}`;
