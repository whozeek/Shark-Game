// Surface maps made from painted heights: each texture packs a tangent-space normal (RG),
// roughness (B) and ambient occlusion (A), so a material needs only one extra texture lookup.
import * as THREE from 'three';

let sizeScale = 1, aniso = 4;
export function setSurfaceQuality(scale, anisotropy) { sizeScale = scale; aniso = anisotropy; }

/** Tiling value noise, `cells` across. */
function noiseGrid(cells, seed) {
  const g = new Float32Array(cells * cells); let s = seed * 9301 + 49297;
  for (let i = 0; i < g.length; i++) { s = (s * 9301 + 49297) % 233280; g[i] = s / 233280; }
  return (u, v) => {
    const x = u * cells, y = v * cells, xi = Math.floor(x), yi = Math.floor(y);
    let fx = x - xi, fy = y - yi; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    const x0 = xi % cells, x1 = (xi + 1) % cells, y0 = (yi % cells) * cells, y1 = ((yi + 1) % cells) * cells;
    return (g[y0 + x0] * (1 - fx) + g[y0 + x1] * fx) * (1 - fy) + (g[y1 + x0] * (1 - fx) + g[y1 + x1] * fx) * fy;
  };
}

function boxBlur(src, w, h, r) {
  const tmp = new Float32Array(src.length), out = new Float32Array(src.length), n = 2 * r + 1;
  for (let y = 0; y < h; y++) {
    let s = 0; const o = y * w;
    for (let k = -r; k <= r; k++) s += src[o + ((k + w) % w)];
    for (let x = 0; x < w; x++) { tmp[o + x] = s / n; s += src[o + ((x + r + 1) % w)] - src[o + ((x - r + w) % w)]; }
  }
  for (let x = 0; x < w; x++) {
    let s = 0;
    for (let k = -r; k <= r; k++) s += tmp[((k + h) % h) * w + x];
    for (let y = 0; y < h; y++) { out[y * w + x] = s / n; s += tmp[((y + r + 1) % h) * w + x] - tmp[((y - r + h) % h) * w + x]; }
  }
  return out;
}

/**
 * Turn a greyscale height canvas (white = raised) into the packed map.
 * depth: relief strength; rough: [raised, recessed]; grain: fine procedural noise added to the height.
 */
export function makeSurfaceMap(canvas, { depth = 2, rough = [0.75, 0.95], grain = 0.06, cells = 128, ao = 1.6, repeat = true, seed = 5 } = {}) {
  if (!sizeScale) return null; // battery saver: flat surfaces
  let src = canvas;
  if (sizeScale < 1) {
    src = document.createElement('canvas'); src.width = Math.round(canvas.width * sizeScale); src.height = Math.round(canvas.height * sizeScale);
    src.getContext('2d').drawImage(canvas, 0, 0, src.width, src.height);
  }
  const w = src.width, h = src.height, d = src.getContext('2d').getImageData(0, 0, w, h).data;
  const n1 = noiseGrid(cells, seed), n2 = noiseGrid(Math.max(8, cells >> 3), seed + 3);
  const base = new Float32Array(w * h), H = new Float32Array(w * h), wear = new Float32Array(w * h);
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
    const a = n1(x / w, y / h), b = n2(x / w, y / h);
    base[i] = d[i * 4] / 255; wear[i] = a * 0.5 + b * 0.5;
    H[i] = base[i] + (a - 0.5) * grain + (b - 0.5) * grain * 0.6;
  }
  const r = Math.max(2, Math.round(w / 170)), wide = boxBlur(base, w, h, r);
  const out = new Uint8Array(w * h * 4);
  for (let y = 0, i = 0; y < h; y++) {
    const up = ((y - 1 + h) % h) * w, dn = ((y + 1) % h) * w, row = (h - 1 - y) * w; // canvas top is v = 1
    for (let x = 0; x < w; x++, i++) {
      const l = (x - 1 + w) % w, rr = (x + 1) % w, o = y * w;
      const dx = (H[o + l] - H[o + rr]) * depth, dy = (H[dn + x] - H[up + x]) * depth, inv = 1 / Math.sqrt(dx * dx + dy * dy + 1);
      const k = (row + x) * 4;
      out[k] = (dx * inv * 0.5 + 0.5) * 255; out[k + 1] = (dy * inv * 0.5 + 0.5) * 255;
      const low = 1 - base[i];
      out[k + 2] = Math.max(0, Math.min(1, rough[0] + (rough[1] - rough[0]) * low + (wear[i] - 0.5) * 0.3)) * 255;
      out[k + 3] = Math.max(0.25, Math.min(1, 1 - Math.max(0, wide[i] - base[i]) * ao)) * 255; // sunk below its surroundings = shaded
    }
  }
  const t = new THREE.DataTexture(out, w, h, THREE.RGBAFormat);
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = aniso; t.needsUpdate = true;
  return t;
}
