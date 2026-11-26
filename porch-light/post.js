// ---------- WebGL2 post: lens drops, bloom, anamorphic streak, grade, grain ----------
'use strict';
let GL, OUT, PROG = {}, TEX = {}, FB = {}, QUAD, LENS, DROP_SPRITE;
const LW = W / 2, LH = H / 2;

const VS = `#version 300 es
in vec2 p; out vec2 uv;
void main(){ uv = p*0.5+0.5; gl_Position = vec4(p,0.,1.); }`;

const FS = {
  bright: `#version 300 es
precision highp float; in vec2 uv; out vec4 o;
uniform sampler2D src; uniform vec2 texel; uniform float thr;
vec3 lin(vec3 c){ return pow(c, vec3(2.2)); }
void main(){
  vec3 c = vec3(0.);
  c += lin(texture(src, uv + texel*vec2(-1.,-1.)).rgb);
  c += lin(texture(src, uv + texel*vec2( 1.,-1.)).rgb);
  c += lin(texture(src, uv + texel*vec2(-1., 1.)).rgb);
  c += lin(texture(src, uv + texel*vec2( 1., 1.)).rgb);
  c *= 0.25;
  float l = max(c.r, max(c.g, c.b));
  float k = max(0., l - thr); k = k*k/(l*0.5+1e-4) ;
  float soft = clamp((l - thr*0.5)/(thr), 0., 1.);
  o = vec4(c * max(k/(l+1e-4), soft*soft*0.25), 1.);
}`,
  down: `#version 300 es
precision highp float; in vec2 uv; out vec4 o;
uniform sampler2D src; uniform vec2 texel;
void main(){
  vec3 c = texture(src, uv).rgb*4.;
  c += texture(src, uv + texel*vec2(-1.,-1.)).rgb;
  c += texture(src, uv + texel*vec2( 1.,-1.)).rgb;
  c += texture(src, uv + texel*vec2(-1., 1.)).rgb;
  c += texture(src, uv + texel*vec2( 1., 1.)).rgb;
  o = vec4(c/8., 1.);
}`,
  up: `#version 300 es
precision highp float; in vec2 uv; out vec4 o;
uniform sampler2D src; uniform sampler2D base; uniform vec2 texel; uniform float k;
void main(){
  vec3 c = vec3(0.);
  c += texture(src, uv + texel*vec2(-1., 0.)).rgb*2.;
  c += texture(src, uv + texel*vec2( 1., 0.)).rgb*2.;
  c += texture(src, uv + texel*vec2( 0., 1.)).rgb*2.;
  c += texture(src, uv + texel*vec2( 0.,-1.)).rgb*2.;
  c += texture(src, uv + texel*vec2(-1.,-1.)).rgb;
  c += texture(src, uv + texel*vec2( 1.,-1.)).rgb;
  c += texture(src, uv + texel*vec2(-1., 1.)).rgb;
  c += texture(src, uv + texel*vec2( 1., 1.)).rgb;
  o = vec4(texture(base, uv).rgb + c/12.*k, 1.);
}`,
  hblur: `#version 300 es
precision highp float; in vec2 uv; out vec4 o;
uniform sampler2D src; uniform vec2 texel; uniform float spread;
void main(){
  vec3 c = vec3(0.); float wsum = 0.;
  for (int i=-8;i<=8;i++){ float fi=float(i); float w = exp(-fi*fi/30.); c += texture(src, uv + vec2(texel.x*fi*spread, 0.)).rgb*w; wsum+=w; }
  o = vec4(c/wsum, 1.);
}`,
  blur: `#version 300 es
precision highp float; in vec2 uv; out vec4 o;
uniform sampler2D src; uniform vec2 dir;
void main(){
  vec3 c = vec3(0.); float ws=0.;
  for (int i=-6;i<=6;i++){ float fi=float(i); float w=exp(-fi*fi/18.); c+=texture(src, uv+dir*fi).rgb*w; ws+=w; }
  o = vec4(c/ws,1.);
}`,
  final: `#version 300 es
precision highp float; in vec2 uv; out vec4 o;
uniform sampler2D scene, bloom, streak, lens, soft, over;
uniform float time, flash, fade, roll, grainAmt, bloomK, streakK, vign, ca, lensK, frame;
uniform vec2 res;
vec3 lin(vec3 c){ return pow(max(c,0.), vec3(2.2)); }
float hash(vec2 p){ p = fract(p*vec2(443.897, 441.423)); p += dot(p, p.yx+19.19); return fract((p.x+p.y)*p.x); }
vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14), 0., 1.); }
void main(){
  // roll + slight zoom to hide edges
  vec2 c = uv - 0.5; c.x *= res.x/res.y;
  float cs = cos(roll), sn = sin(roll);
  c = mat2(cs, -sn, sn, cs) * c; c *= 0.994;
  c.x /= res.x/res.y; vec2 u = c + 0.5;
  // lens drops
  vec4 L = texture(lens, u);
  vec2 n = (L.rg - 0.5) * 2.;
  float m = L.a * lensK;
  vec2 ul = u - n * 0.045 * m;
  // chromatic aberration (radial)
  vec2 d = u - 0.5; float r2 = dot(d,d);
  vec2 off = d * r2 * ca;
  vec3 col;
  col.r = texture(scene, ul + off).r;
  col.g = texture(scene, ul).g;
  col.b = texture(scene, ul - off).b;
  col = lin(col);
  vec3 sof = lin(texture(soft, ul).rgb);
  col = mix(col, sof*1.08, clamp(m*1.3, 0., 1.));
  // drop edge darkening + specular
  float edge = smoothstep(0.55, 1.0, length(n)) * m;
  col *= 1. - edge*0.22;
  col += vec3(0.9,0.85,0.8) * pow(clamp(dot(n, vec2(-0.55,0.6)),0.,1.), 6.) * m * 0.12;
  col += sof * 0.35 * m;
  // bloom & streak
  vec3 b = texture(bloom, u).rgb;
  vec3 s = texture(streak, u).rgb;
  col += b * bloomK * vec3(1.05, 0.95, 0.85);
  col += s * streakK * vec3(0.55, 0.75, 1.25);
  // lightning overexposure
  col *= 1. + flash*0.35;
  // exposure + tonemap
  col *= 1.35;
  col = aces(col);
  // grade: teal shadows, warm highlights
  float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
  vec3 sh = vec3(0.0, 0.018, 0.03) * (1. - smoothstep(0.0, 0.35, l));
  vec3 hi = vec3(0.03, 0.012, -0.02) * smoothstep(0.35, 0.9, l);
  col += sh + hi;
  col = mix(vec3(l), col, 1.06);
  // gamma
  col = pow(max(col, 0.), vec3(1./2.2));
  // vignette
  vec2 vv = (uv - 0.5) * vec2(1.0, 0.85);
  col *= mix(1., smoothstep(0.85, 0.25, length(vv)), vign);
  // overlay (title) — over grade, under grain
  vec4 ov = texture(over, vec2(uv.x, uv.y));
  col = mix(col, ov.rgb, ov.a);
  col *= fade;
  // grain
  float g = hash(uv*res + vec2(frame*13.17, frame*7.31)) + hash(uv*res*1.7 + vec2(frame*3.1, frame*5.9)) - 1.0;
  float gl = grainAmt * (0.45 + 0.9 * (1. - abs(l*2. - 0.6)));
  col += g * gl;
  // dither
  col += (hash(uv*res + 0.37) - 0.5) / 255.;
  o = vec4(col, 1.);
}`,
};

function compile(type, src) {
  const s = GL.createShader(type); GL.shaderSource(s, src); GL.compileShader(s);
  if (!GL.getShaderParameter(s, GL.COMPILE_STATUS)) throw new Error(GL.getShaderInfoLog(s) + '\n' + src.slice(0, 200));
  return s;
}
function program(fs) {
  const p = GL.createProgram();
  GL.attachShader(p, compile(GL.VERTEX_SHADER, VS)); GL.attachShader(p, compile(GL.FRAGMENT_SHADER, fs));
  GL.bindAttribLocation(p, 0, 'p'); GL.linkProgram(p);
  if (!GL.getProgramParameter(p, GL.LINK_STATUS)) throw new Error(GL.getProgramInfoLog(p));
  return p;
}
function mkTex(w, h, float) {
  const t = GL.createTexture(); GL.bindTexture(GL.TEXTURE_2D, t);
  if (float) GL.texImage2D(GL.TEXTURE_2D, 0, GL.RGBA16F, w, h, 0, GL.RGBA, GL.HALF_FLOAT, null);
  else GL.texImage2D(GL.TEXTURE_2D, 0, GL.RGBA8, w, h, 0, GL.RGBA, GL.UNSIGNED_BYTE, null);
  GL.texParameteri(GL.TEXTURE_2D, GL.TEXTURE_MIN_FILTER, GL.LINEAR); GL.texParameteri(GL.TEXTURE_2D, GL.TEXTURE_MAG_FILTER, GL.LINEAR);
  GL.texParameteri(GL.TEXTURE_2D, GL.TEXTURE_WRAP_S, GL.CLAMP_TO_EDGE); GL.texParameteri(GL.TEXTURE_2D, GL.TEXTURE_WRAP_T, GL.CLAMP_TO_EDGE);
  return { t, w, h };
}
function mkFB(w, h) {
  const tx = mkTex(w, h, true);
  const f = GL.createFramebuffer(); GL.bindFramebuffer(GL.FRAMEBUFFER, f);
  GL.framebufferTexture2D(GL.FRAMEBUFFER, GL.COLOR_ATTACHMENT0, GL.TEXTURE_2D, tx.t, 0);
  return { f, tx, w, h };
}
function setupPost() {
  OUT = document.createElement('canvas'); OUT.width = W; OUT.height = H;
  document.body.appendChild(OUT);
  GL = OUT.getContext('webgl2', { preserveDrawingBuffer: true, antialias: false, premultipliedAlpha: false });
  GL.getExtension('EXT_color_buffer_float');
  for (const k of Object.keys(FS)) PROG[k] = program(FS[k]);
  QUAD = GL.createBuffer(); GL.bindBuffer(GL.ARRAY_BUFFER, QUAD);
  GL.bufferData(GL.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), GL.STATIC_DRAW);
  GL.enableVertexAttribArray(0); GL.vertexAttribPointer(0, 2, GL.FLOAT, false, 0, 0);
  TEX.scene = mkTex(W, H); TEX.lens = mkTex(LW, LH); TEX.over = mkTex(W, H);
  // bloom chain
  FB.bright = mkFB(W / 2, H / 2);
  FB.d = []; let w = W / 2, h = H / 2;
  for (let i = 0; i < 6; i++) { w = Math.max(2, Math.floor(w / 2)); h = Math.max(2, Math.floor(h / 2)); FB.d.push(mkFB(w, h)); }
  FB.u = FB.d.map(f => mkFB(f.w, f.h));
  FB.bloom = mkFB(W / 2, H / 2);
  FB.s1 = mkFB(W / 4, H / 4); FB.s2 = mkFB(W / 4, H / 4);
  FB.soft1 = mkFB(W / 2, H / 2); FB.soft2 = mkFB(W / 2, H / 2);
  LENS = mkCanvas(LW, LH);
  // drop normal-map sprite
  const S_ = 64; DROP_SPRITE = mkCanvas(S_, S_);
  const g = DROP_SPRITE.getContext('2d'), id = g.createImageData(S_, S_);
  for (let y = 0; y < S_; y++) for (let x = 0; x < S_; x++) {
    const u = (x + 0.5) / S_ * 2 - 1, v = (y + 0.5) / S_ * 2 - 1;
    const r = Math.hypot(u, v);
    const k = (y * S_ + x) * 4;
    const a = clamp((1 - r) * 3.5) * 0.85;
    const nn = Math.pow(Math.min(1, r), 1.3);
    id.data[k] = 255 * (0.5 + 0.5 * (r > 0 ? u / r : 0) * nn);
    id.data[k + 1] = 255 * (0.5 - 0.5 * (r > 0 ? v / r : 0) * nn);
    id.data[k + 2] = 0;
    id.data[k + 3] = 255 * a;
  }
  g.putImageData(id, 0, 0);
}
function upload(tex, src) {
  GL.bindTexture(GL.TEXTURE_2D, tex.t);
  GL.pixelStorei(GL.UNPACK_FLIP_Y_WEBGL, true);
  GL.texImage2D(GL.TEXTURE_2D, 0, GL.RGBA8, GL.RGBA, GL.UNSIGNED_BYTE, src);
}
function pass(prog, target, uniforms, texs) {
  const p = PROG[prog]; GL.useProgram(p);
  GL.bindFramebuffer(GL.FRAMEBUFFER, target ? target.f : null);
  GL.viewport(0, 0, target ? target.w : W, target ? target.h : H);
  let unit = 0;
  for (const [name, tx] of Object.entries(texs || {})) {
    GL.activeTexture(GL.TEXTURE0 + unit); GL.bindTexture(GL.TEXTURE_2D, tx.t || tx);
    GL.uniform1i(GL.getUniformLocation(p, name), unit); unit++;
  }
  for (const [name, v] of Object.entries(uniforms || {})) {
    const loc = GL.getUniformLocation(p, name); if (!loc) continue;
    if (Array.isArray(v)) (v.length === 2 ? GL.uniform2f(loc, v[0], v[1]) : GL.uniform3f(loc, v[0], v[1], v[2])); else GL.uniform1f(loc, v);
  }
  GL.drawArrays(GL.TRIANGLE_STRIP, 0, 4);
}

// ---------- lens drops (stateless per shot) ----------
function lensDrops(t) {
  const sh = CAM.shot; const ts = t - sh.t0;
  const rate = 0.55 * sh.lens; // drops / s
  const out = [];
  const seed = sh.id.charCodeAt(0) * 1000;
  const N = Math.floor((ts + 0.5) * rate * 1.0) + 2;
  let tt = 0;
  for (let i = 0; i < 400; i++) {
    tt += -Math.log(1 - h2(seed, i) * 0.999) / Math.max(0.01, rate);
    if (tt > ts) break;
    const age = ts - tt;
    let x = h2(seed + 1, i) * LW, y = h2(seed + 2, i) * LH * 0.95;
    const r = (3 + Math.pow(h2(seed + 3, i), 2.5) * 13) * (0.8 + 0.4 * h2(seed + 9, i));
    const grow = Math.min(1, age * 4);
    let rr = r * (0.6 + 0.4 * grow);
    let stretch = 1;
    const slides = r > 9.5;
    if (slides) {
      const t0 = 0.6 + h2(seed + 4, i) * 2.5;
      if (age > t0) {
        const a = age - t0;
        const dy = 6 * a + 30 * a * a;
        // trail droplets
        for (let k = 1; k < 14; k++) {
          const ty = y + k * 9; if (ty > y + dy - rr) break;
          out.push({ x: x + 3 * Math.sin(k * 1.7 + i), y: ty, r: 1.2 + 1.2 * h2(i, k), s: 1 });
        }
        y += dy; x += 4 * Math.sin(a * 2 + i);
        stretch = 1 + Math.min(0.6, a * 0.8);
        rr *= 0.95;
      }
    }
    if (y - rr > LH) continue;
    out.push({ x, y, r: rr, s: stretch });
  }
  return out;
}
function drawLens(t) {
  const g = LENS.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, LW, LH);
  if (!CAM.shot || CAM.shot.lens <= 0) return;
  for (const d of lensDrops(t)) {
    g.drawImage(DROP_SPRITE, d.x - d.r, d.y - d.r * d.s, d.r * 2, d.r * 2 * d.s);
  }
}

// ---------- title overlay ----------
function drawOverlay(t) {
  const g = OVER.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
  const [a, b] = EVENTS.title;
  const k = sstep(a, a + 1.6, t) * (1 - sstep(b - 1.8, b, t));
  if (k <= 0) return false;
  g.fillStyle = `rgba(236,228,214,${(0.92 * k).toFixed(3)})`;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '200 54px "Inter Display", "Inter", sans-serif';
  g.letterSpacing = `${(26 + 6 * (t - a) / (b - a)).toFixed(1)}px`;
  g.fillText('PORCH LIGHT', W / 2 + 13, H * 0.79);
  g.font = '300 15px "Inter", sans-serif';
  g.letterSpacing = '9px';
  g.fillStyle = `rgba(210,200,185,${(0.6 * k * sstep(a + 0.8, a + 2.4, t)).toFixed(3)})`;
  g.fillText('A SHORT FILM ABOUT A RAINY EVENING', W / 2 + 4, H * 0.79 + 52);
  return true;
}

let FRAMEI = 0;
function postProcess(t) {
  drawLens(t);
  upload(TEX.scene, SCENE);
  upload(TEX.lens, LENS);
  drawOverlay(t);
  upload(TEX.over, OVER);
  // bright pass
  pass('bright', FB.bright, { texel: [1 / W, 1 / H], thr: 0.42 }, { src: TEX.scene });
  // downsample chain
  let prev = FB.bright;
  for (const f of FB.d) { pass('down', f, { texel: [1 / prev.w, 1 / prev.h] }, { src: prev.tx }); prev = f; }
  // upsample
  let acc = FB.d[FB.d.length - 1];
  for (let i = FB.d.length - 2; i >= 0; i--) {
    pass('up', FB.u[i], { texel: [1 / acc.w, 1 / acc.h], k: 1.0 }, { src: acc.tx, base: FB.d[i].tx });
    acc = FB.u[i];
  }
  pass('up', FB.bloom, { texel: [1 / acc.w, 1 / acc.h], k: 1.0 }, { src: acc.tx, base: FB.bright.tx });
  // anamorphic streak from bright
  pass('down', FB.s1, { texel: [1 / FB.bright.w, 1 / FB.bright.h] }, { src: FB.bright.tx });
  pass('hblur', FB.s2, { texel: [1 / FB.s1.w, 0], spread: 2.0 }, { src: FB.s1.tx });
  pass('hblur', FB.s1, { texel: [1 / FB.s2.w, 0], spread: 6.0 }, { src: FB.s2.tx });
  pass('hblur', FB.s2, { texel: [1 / FB.s1.w, 0], spread: 16.0 }, { src: FB.s1.tx });
  // soft (for lens drops): blurred scene at half res
  pass('blur', FB.soft1, { dir: [2.5 / W, 0] }, { src: TEX.scene });
  pass('blur', FB.soft2, { dir: [0, 2.5 / H] }, { src: FB.soft1.tx });
  const fi = EVENTS.fadeIn, fo = EVENTS.fadeOut;
  const fade = smooth((t - fi[0]) / (fi[1] - fi[0])) * (1 - smooth((t - fo[0]) / (fo[1] - fo[0])));
  pass('final', null, {
    time: t, flash: Math.min(1.5, S.F), fade: Math.pow(fade, 1.5), roll: CAM.roll || 0, grainAmt: 0.032, bloomK: 0.9, streakK: 0.55,
    vign: 0.55, ca: 0.012, lensK: 1.0, frame: Math.round(t * 24) % 997, res: [W, H],
  }, { scene: TEX.scene, bloom: FB.bloom.tx, streak: FB.s2.tx, lens: TEX.lens, soft: FB.soft2.tx, over: TEX.over });
  return OUT;
}
