// Body parts for the crowd. Each is one small mesh, instanced; vertex colours tint faces over the skin tone.
import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const lathe = (pts, seg = 10) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
/** Tapered limb hanging from its joint at the origin; both ends are domed so bent joints never gap. mid: muscle or fold bulge. */
function limb(r0, r1, L, { seg = 9, mid = 0.53, at = 0.35, cuff = 0 } = {}) {
  const p = [];
  if (cuff) p.push([0.0001, -L - 0.012], [r1 + cuff * 0.6, -L - 0.012], [r1 + cuff, -L + 0.02]);
  else for (let k = 0; k <= 3; k++) { const a = (1 - k / 3) * Math.PI / 2; p.push([Math.max(0.0001, Math.cos(a) * r1), -L - Math.sin(a) * r1]); }
  p.push([(r0 + r1) * mid, -L * at]);
  for (let k = 0; k <= 3; k++) { const a = k / 3 * Math.PI / 2; p.push([Math.max(0.0001, Math.cos(a) * r0), Math.sin(a) * r0]); }
  return lathe(p, seg);
}
const col = (g, hex) => { g = g.index ? g.toNonIndexed() : g; const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };

export function mergeSimple(geos) {
  const parts = geos.map((g) => (g.index ? g.toNonIndexed() : g)), tinted = parts.some((p) => p.attributes.color);
  let total = 0; for (const p of parts) total += p.attributes.position.count;
  const pos = new Float32Array(total * 3), nrm = new Float32Array(total * 3), uv = new Float32Array(total * 2), clr = new Float32Array(total * 3).fill(1);
  let o = 0;
  for (const p of parts) {
    pos.set(p.attributes.position.array, o * 3); nrm.set(p.attributes.normal.array, o * 3);
    if (p.attributes.uv) uv.set(p.attributes.uv.array, o * 2);
    if (p.attributes.color) clr.set(p.attributes.color.array, o * 3);
    o += p.attributes.position.count;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  if (tinted) g.setAttribute('color', new THREE.BufferAttribute(clr, 3));
  return g;
}

/** Skull shape: egg-shaped from above, narrowing to a jaw and chin, with a brow and eye sockets. */
function skull(grow = 0, segs = [16, 12]) {
  const g = new THREE.SphereGeometry(1, ...segs), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const low = Math.max(0, -y), front = Math.max(0, z);
    x *= 1 - 0.34 * low ** 1.5; // jaw
    z *= z < 0 ? 1 - 0.42 * low ** 1.4 : 1 - 0.1 * low;
    if (!grow) z -= 0.07 * front * Math.exp(-(((Math.abs(x) - 0.4) / 0.2) ** 2) - (((y - 0.1) / 0.15) ** 2)); // eye sockets
    p.setXYZ(i, x * (0.077 + grow), y * (0.118 + grow), z * (0.097 + grow));
  }
  g.computeVertexNormals();
  return g;
}

function headGeo() {
  const parts = [col(skull(), 0xffffff)];
  const nose = new THREE.ConeGeometry(0.0155, 0.046, 6); nose.scale(1, 1, 1.05); nose.rotateX(-0.32); nose.translate(0, -0.012, 0.096);
  parts.push(col(nose, 0xf6e6e0));
  for (const s of [1, -1]) {
    parts.push(col(new THREE.SphereGeometry(0.0125, 8, 5).scale(1.12, 0.56, 0.45).translate(s * 0.031, 0.011, 0.0845), 0xfffdf8), col(new THREE.SphereGeometry(0.0068, 7, 5).scale(1, 1, 0.5).translate(s * 0.0305, 0.0112, 0.0892), 0x2a1c14), col(new THREE.BoxGeometry(0.028, 0.0035, 0.007).rotateY(s * 0.32).translate(s * 0.031, 0.0178, 0.0875), 0x5a4038));
    parts.push(col(new THREE.BoxGeometry(0.031, 0.006, 0.008).rotateZ(s * -0.1).rotateY(s * 0.3).translate(s * 0.032, 0.033, 0.089), 0x54463e));
    parts.push(col(new THREE.SphereGeometry(0.026, 6, 5).scale(0.35, 1.1, 0.72).translate(s * 0.0765, 0.002, -0.004), 0xf2d8d0));
  }
  parts.push(col(new THREE.SphereGeometry(0.0205, 8, 4).scale(1.05, 0.34, 0.42).translate(0, -0.054, 0.0835), 0xb8706a));
  return mergeSimple(parts);
}
/** Hair as a shell over the skull that tapers into a real hairline: high on the forehead, down past the temples, low at the nape. */
function hairShell(grow, brow, nape, side = 0.0, rough = 0.004) {
  const na = 20, nh = 5, pos = [], idx = [];
  const at = (a, y, g) => {
    const Y = Math.max(-0.95, Math.min(1, y / 0.118)), k = Math.sqrt(Math.max(0, 1 - Y * Y)), low = Math.max(0, -Y); let x = Math.sin(a) * k, z = Math.cos(a) * k;
    x *= 1 - 0.34 * low ** 1.5; z *= z < 0 ? 1 - 0.42 * low ** 1.4 : 1 - 0.1 * low;
    return [x * (0.077 + g), Y * (0.118 + g), z * (0.097 + g)];
  };
  for (let i = 0; i <= na; i++) {
    const a = i / na * Math.PI * 2, f = Math.cos(a), t = Math.abs(Math.sin(a));
    const line = f > 0.25 ? brow + (side + 0.034 - brow) * Math.max(0, (t - 0.55) / 0.42) ** 1.6 : f > -0.15 ? side : side + (nape - side) * Math.min(1, (-0.15 - f) / 0.5);
    for (let j = 0; j <= nh; j++) { const u = j / nh, y = line + (0.1179 - line) * (1 - (1 - u) ** 1.6), lump = rough * (Math.sin(a * 5 + j * 1.9) + Math.sin(a * 9 - j)) * 0.5 * (1 - u); pos.push(...at(a, y, (0.001 + (grow - 0.001) * Math.min(1, u * 3.2) + lump * Math.min(1, u * 4)))); }
  }
  for (let i = 0; i < na; i++) for (let j = 0; j < nh; j++) { const p = i * (nh + 1) + j, q = p + nh + 1; idx.push(p, q, p + 1, q, q + 1, p + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g.toNonIndexed();
}

export function buildPartGeos() {
  // jacket: hem, waist, chest and sloping shoulders, with a turned-up collar and a front placket
  const shell = lathe([[0.0001, -0.09], [0.155, -0.09], [0.168, -0.03], [0.15, 0.13], [0.16, 0.29], [0.172, 0.4], [0.16, 0.475], [0.12, 0.53], [0.07, 0.56], [0.0001, 0.56]], 16); shell.scale(1.12, 1, 0.74);
  const collar = lathe([[0.06, 0.53], [0.088, 0.54], [0.08, 0.582], [0.071, 0.585], [0.064, 0.55]], 14); collar.scale(1, 1, 0.95);
  const torso = mergeSimple([col(shell, 0xffffff), col(collar, 0xd8d8d8), col(new THREE.BoxGeometry(0.012, 0.52, 0.01).rotateX(-0.03).translate(0, 0.17, 0.124), 0x8a8a8a),
    ...[1, -1].map((s) => col(new THREE.BoxGeometry(0.085, 0.012, 0.012).rotateY(s * 0.55).rotateZ(s * 0.25).translate(s * 0.105, 0.03, 0.105), 0x7c7c7c))]);
  const coat = lathe([[0.212, -0.43], [0.224, -0.425], [0.212, -0.3], [0.182, -0.03], [0.172, 0.07]], 16); coat.scale(1.06, 1, 0.8);
  const neck = lathe([[0.056, -0.06], [0.05, 0], [0.047, 0.06]], 9);
  const hairShort = hairShell(0.012, 0.066, -0.062, -0.006);
  const back = lathe([[0.075, -0.2], [0.088, -0.12], [0.086, 0.02], [0.05, 0.07]], 12); back.scale(1, 1, 0.42); back.translate(0, 0, -0.062);
  const hairL = mergeSimple([hairShell(0.016, 0.062, -0.075, -0.05, 0.002), back]);
  const bun = mergeSimple([hairShell(0.01, 0.066, -0.06, 0.0, 0.001), new THREE.SphereGeometry(0.045, 9, 7).translate(0, 0.07, -0.1)]);
  const beanie = hairShell(0.02, 0.05, 0.004, 0.02, 0), rim = new THREE.TorusGeometry(0.093, 0.0125, 6, 22); rim.scale(0.86, 1.06, 1.7); rim.rotateX(Math.PI / 2 - 0.2); rim.translate(0, 0.045, -0.002);
  const cap = mergeSimple([beanie, rim]);
  const upperArm = limb(0.066, 0.05, 0.3), foreArm = limb(0.05, 0.036, 0.245, { mid: 0.55, cuff: 0.008 });
  // a relaxed hand: palm, four fingers held together and curled a little, and a thumb
  const hand = mergeSimple([
    new THREE.SphereGeometry(0.036, 8, 6).scale(0.5, 1.25, 1).translate(0, -0.292, 0.004),
    new THREE.CapsuleGeometry(0.0125, 0.045, 2, 6).scale(1, 1, 2.5).rotateZ(0.12).translate(0.004, -0.352, 0.004),
    new THREE.CapsuleGeometry(0.0095, 0.034, 2, 5).rotateX(-0.6).translate(0, -0.306, 0.04)]);
  const thigh = limb(0.094, 0.064, 0.44, { mid: 0.52 });
  const shin = limb(0.064, 0.05, 0.385, { mid: 0.52, at: 0.4, cuff: 0.009 });
  // shoe around the ankle joint: a rounded upper, a flat sole and a heel
  const upper = new THREE.SphereGeometry(0.055, 11, 8), up = upper.attributes.position;
  for (let i = 0; i < up.count; i++) { const z = up.getZ(i) / 0.055, y = up.getY(i); up.setY(i, y < -0.02 ? -0.02 : y * (z > 0 ? 1 - 0.45 * z : 1)); }
  upper.scale(0.8, 1, 2.45); upper.translate(0, -0.042, 0.058); upper.computeVertexNormals();
  const sole = new THREE.CylinderGeometry(0.05, 0.05, 0.02, 14); sole.scale(0.84, 1, 2.72); sole.translate(0, -0.07, 0.058);
  const shoe = mergeSimple([col(upper, 0xffffff), col(sole, 0x5a5a5a), col(new THREE.CylinderGeometry(0.046, 0.05, 0.075, 9).translate(0, -0.022, -0.004), 0xffffff)]);
  // canopy with a scalloped rim, ribs drawn as darker seams
  const canopy = new THREE.SphereGeometry(1, 24, 5, 0, Math.PI * 2, 0, 1.12), cp = canopy.attributes.position;
  for (let i = 0; i < cp.count; i++) { const x = cp.getX(i), z = cp.getZ(i), r = Math.hypot(x, z) / 0.9, a = Math.atan2(z, x) * 8 / (Math.PI * 2), k = 1 - Math.abs((a - Math.floor(a)) - 0.5) * 2; const s = r * r * k; cp.setXYZ(i, x * (0.67 - 0.05 * s), (cp.getY(i) - 0.436) * 0.47 + 0.035 * s, z * (0.67 - 0.05 * s)); }
  canopy.computeVertexNormals();
  const ribs = Array.from({ length: 8 }, (_, k) => { const g = new THREE.CylinderGeometry(0.0035, 0.0035, 0.6, 3); g.rotateZ(1.2); g.translate(0.29, 0.115, 0); g.rotateY(k * Math.PI / 4); return col(g, 0x444444); });
  const umbrella = mergeSimple([col(canopy, 0xffffff), ...ribs, col(new THREE.CylinderGeometry(0.008, 0.012, 0.09, 5).translate(0, 0.3, 0), 0x555555)]);
  const shaft = new THREE.CylinderGeometry(0.007, 0.009, 0.8, 5); shaft.translate(0, 0.39, 0);
  const folded = new THREE.CylinderGeometry(0.026, 0.01, 0.75, 7); folded.translate(0, -0.37, 0);
  const bag = mergeSimple([col(new THREE.BoxGeometry(0.09, 0.26, 0.31).translate(0, -0.38, 0), 0xffffff), col(new THREE.BoxGeometry(0.095, 0.1, 0.315).translate(0.002, -0.29, 0), 0xc4c4c4), col(new THREE.BoxGeometry(0.012, 0.36, 0.03).rotateX(0.32).translate(0.01, -0.09, 0.06), 0x9a9a9a), col(new THREE.BoxGeometry(0.012, 0.36, 0.03).rotateX(-0.32).translate(0.01, -0.09, -0.06), 0x9a9a9a)]);
  // dog
  const dogBody = mergeSimple([new THREE.CapsuleGeometry(0.1, 0.32, 4, 10).rotateZ(Math.PI / 2), new THREE.SphereGeometry(0.115, 9, 7).scale(1.1, 1.08, 0.95).translate(0.14, -0.005, 0), new THREE.CapsuleGeometry(0.055, 0.12, 3, 8).rotateZ(-0.7).translate(0.25, 0.08, 0)]);
  const dogHead = mergeSimple([col(new THREE.SphereGeometry(0.075, 9, 7), 0xffffff), col(new THREE.CapsuleGeometry(0.034, 0.07, 3, 7).rotateZ(Math.PI / 2).translate(0.09, -0.018, 0), 0xffffff), col(new THREE.SphereGeometry(0.014, 5, 4).translate(0.158, -0.004, 0), 0x111111),
    ...[1, -1].flatMap((s) => [col(new THREE.SphereGeometry(0.036, 6, 5).scale(0.5, 1.25, 0.35).rotateX(s * 0.35).translate(-0.02, 0.025, s * 0.072), 0xb0b0b0), col(new THREE.SphereGeometry(0.0095, 5, 4).translate(0.062, 0.024, s * 0.034), 0x080808)])]);
  const dogLeg = lathe([[0.0001, -0.235], [0.03, -0.232], [0.026, -0.205], [0.019, -0.15], [0.026, -0.07], [0.042, 0]], 7);
  const dogTail = new THREE.CylinderGeometry(0.009, 0.019, 0.2, 5); dogTail.translate(0, 0.09, 0);
  const band = new THREE.TorusGeometry(0.108, 0.011, 5, 14, Math.PI); band.scale(0.86, 1.2, 1); band.translate(0, 0.004, 0);
  const cup = (s) => new THREE.CylinderGeometry(0.036, 0.036, 0.03, 12).rotateZ(Math.PI / 2).translate(s * 0.094, 0, 0);
  const phones = mergeSimple([band, cup(1), cup(-1)]);
  const phone = mergeSimple([col(new THREE.BoxGeometry(0.075, 0.15, 0.009), 0x15161a), col(new THREE.PlaneGeometry(0.066, 0.136).translate(0, 0, 0.0052), 0xffffff)]);
  const geos = { torso, coat, head: headGeo(), neck, hairShort, hairL, bun, cap, upperArm, foreArm, hand, thigh, shin, shoe, umbrella, shaft, folded, bag, dogBody, dogHead, dogLeg, dogTail, phones, phone };
  for (const k in geos) { // every part carries colours, so one material fits all; shared corners are stored once
    const g = mergeSimple([geos[k].attributes.color ? geos[k] : col(geos[k], 0xffffff)]); g.deleteAttribute('uv'); geos[k] = mergeVertices(g, 1e-4);
  }
  return geos;
}
