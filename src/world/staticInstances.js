// Static repeated objects drawn with instancing instead of being merged into the city batch:
// parked cars and tree canopies. Each shape is stored on the GPU once and drawn many times,
// which cuts New York's geometry by millions of vertices — important on phones.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { vehicleParts } from './vehicleGeo.js';
import { patchGlossy, patchWash } from '../render/shared.js';
import { makeLeafCards } from '../render/textures.js';
import { RNG } from '../core/rng.js';

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1);

export function addParked(cb, x, z, yaw, type, color) {
  (cb.parkedInst || (cb.parkedInst = [])).push({ x, z, yaw, type, color });
}
export function addLeaf(cb, matrix, color, variant) {
  (cb.leafInst || (cb.leafInst = [])).push({ matrix: matrix.clone(), color: new THREE.Color(color), variant });
}

function colored(geo, hex) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  for (const k of Object.keys(g.attributes)) if (!['position', 'normal'].includes(k)) g.deleteAttribute(k);
  const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}

const solidCache = new Map();
function parkedSolid(type, lod = 0) {
  const key = type + lod;
  if (solidCache.has(key)) return solidCache.get(key);
  const p = vehicleParts(type, lod);
  const parts = [colored(p.body, 0xffffff), colored(p.glass, 0x0d1118), colored(p.wheels, 0x151515), colored(p.rear, 0x5a0e0e), colored(p.front, 0xbfc4c9)];
  if (p.rims) parts.push(colored(p.rims, 0x8c9096));
  if (p.wipers) parts.push(colored(p.wipers, 0x101114));
  if (p.extra) parts.push(colored(p.extra, 0xf2e6b0));
  if (p.trim) parts.push(colored(p.trim, 0x9a9ea4));
  if (p.bumpers) parts.push(colored(p.bumpers, 0x222326));
  const g = mergeVertices(mergeGeometries(parts), 1e-4);
  g.computeBoundingSphere();
  solidCache.set(key, g);
  return g;
}

const cardCache = new Map();
/** Variant 9 is a curtain of hanging strands (unit tall, top at y=0); the rest are rounded sprays of leaves. */
function cardGeo(variant, cards) {
  const key = variant + ':' + cards;
  if (cardCache.has(key)) return cardCache.get(key);
  const rng = new RNG(900 + variant * 31);
  const parts = [];
  const push = (g, u0) => {
    const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, u0 + uv.getX(i) * 0.5);
    parts.push(g);
  };
  if (variant === 9) {
    for (let k = 0; k < 2; k++) { const g = new THREE.PlaneGeometry(1, 1); g.translate(0, -0.5, 0); g.rotateY(k * Math.PI / 2 + 0.4); push(g, 0.5); }
  } else {
    for (let k = 0; k < cards; k++) {
      // spread evenly over a ball, most of them near its surface
      const y = 1 - 2 * (k + 0.5) / cards, a = k * 2.39996 + rng.f() * 0.5, r = Math.sqrt(1 - y * y);
      const d = new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r).multiplyScalar(rng.range(0.5, 0.92));
      const g = new THREE.PlaneGeometry(1, 1); const s = rng.range(0.85, 1.2); g.scale(s, s, s);
      g.rotateZ(rng.f() * 6.28); g.rotateX(rng.range(-1.1, 1.1)); g.rotateY(rng.f() * 6.28);
      g.translate(d.x, d.y, d.z); push(g, 0);
    }
  }
  const g = mergeGeometries(parts);
  // light the cluster as one soft volume instead of as separate flat cards
  const p = g.attributes.position, n = g.attributes.normal, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.set(p.getX(i), variant === 9 ? 0.4 : p.getY(i) + 0.35, p.getZ(i)).normalize(); n.setXYZ(i, v.x, v.y, v.z); }
  g.computeBoundingSphere();
  cardCache.set(key, g);
  return g;
}

/** Build the instanced meshes once the city has been described. */
export function finishStatic(cb, quality) {
  const M = cb.mats;
  if (cb.parkedInst?.length) {
    const solidMat = cb.track(patchGlossy(new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.4, vertexColors: true }), { strengthUniform: 'uReflCar', base: 0.16, rainbowAmt: 0.25, beads: true }));
    // group by type and by ~45 m neighbourhood cell so far-away groups can be skipped
    const byType = new Map();
    for (const c of cb.parkedInst) {
      const key = c.type + '|' + Math.floor(c.x / 45) + '|' + Math.floor(c.z / 45);
      if (!byType.has(key)) byType.set(key, []); byType.get(key).push(c);
    }
    for (const [key, list] of byType) {
      const type = key.split('|')[0];
      const solid = new THREE.InstancedMesh(parkedSolid(type), solidMat, list.length);
      list.forEach((c, i) => {
        _e.set(0, -c.yaw, 0); _q.setFromEuler(_e);
        _m.compose(_p.set(c.x, 0, c.z), _q, _s);
        solid.setMatrixAt(i, _m);
        solid.setColorAt(i, new THREE.Color(c.color));
      });
      for (const im of [solid]) { im.computeBoundingSphere(); im.name = 'parked-' + type; im.userData.cull = 'parked'; im.userData.lod = [parkedSolid(type), parkedSolid(type, 1)]; cb.group.add(im); (cb.cullInst || (cb.cullInst = [])).push(im); }
    }
  }
  if (cb.leafInst?.length) {
    const cards = quality.id === 'hd' ? 34 : quality.id === 'low' ? 12 : 20;
    const leafMat = cb.track(patchWash(new THREE.MeshStandardMaterial({ map: cb.track(makeLeafCards()), alphaTest: 0.42, roughness: 0.75, side: THREE.DoubleSide }), 0.04, { leaf: true, card: true }));
    const groups = new Map();
    for (const l of cb.leafInst) {
      _p.setFromMatrixPosition(l.matrix);
      const key = (quality.id === 'hd' || l.variant === 9 ? l.variant : 0) + '|' + Math.floor(_p.x / 90) + '|' + Math.floor(_p.z / 90);
      if (!groups.has(key)) groups.set(key, []); groups.get(key).push(l);
    }
    for (const [key, list] of groups) {
      const v = +key.split('|')[0];
      const im = new THREE.InstancedMesh(cardGeo(v, cards), leafMat, list.length);
      list.forEach((l, i) => { im.setMatrixAt(i, l.matrix); im.setColorAt(i, l.color); });
      im.computeBoundingSphere(); im.name = 'leaves'; im.userData.cull = 'far';
      cb.group.add(im); (cb.cullInst || (cb.cullInst = [])).push(im);
    }
  }
  cb.parkedInst = null; cb.leafInst = null;
}
