// Tokyo — a night-district interpretation: a scramble crossing under giant screens, buildings
// stacked with lit signs, a lantern-strung drinking alley, vending machines and a commuter line
// on a viaduct, with a lattice tower glowing in the distance. All names are made up.
import * as THREE from 'three';
import { buildGrid } from '../world/cityBase.js';
import {
  createMaterials, facadeMaterials, shopMaterial, building, perimeterLots, neonMaterial,
  furnishGrid, frontOf, staticPerson, foodCart,
} from '../world/kit.js';
import { addSkyline, SkyU } from '../world/skyline.js';
import { makeSignBoxes, makeLantern } from '../render/textures.js';
import { GLSL_COMMON, U } from '../render/shared.js';
import { alleyWires } from './seoul.js';

export const tokyo = {
  id: 'tokyo', name: 'Tokyo', neighborhood: 'Scramble & Lantern Alley',
  blurb: 'A great crossing under giant screens, stacked signs, a lantern alley and trains overhead.',
  seed: 3535, palette: { fog: '#201c30', accent: '#ff5f8a' },
  glow: '#5a3a62', vehicleMix: { car: 0.45, taxi: 0.35, suv: 0.08, van: 0.12 }, taxiColor: 0x1f3a6a, busColor: 0xd8d4c4,
  signalCycle: 34, scramble: 28, crowd: 2.4, bldClear: 1.2, build,
};

const SHOPS = [
  { name: 'ハレマート Hare Mart', type: 'grocery', hue: 170, color: '#f2f6f4', sign: '#0a7a5a' }, { name: 'らーめん 雨音', type: 'restaurant', hue: 18, color: '#b8281e', sign: '#fff2c8' },
  { name: '居酒屋 つきのわ', type: 'bar', hue: 24, color: '#3a2014', sign: '#ffcf8a' }, { name: 'カラオケ ねこ', type: 'bar', hue: 310, color: '#28103a', sign: '#ff8ae8' },
  { name: '喫茶 みずたま', type: 'cafe', hue: 34, color: '#3a2a1e', sign: '#ffe0b0' }, { name: '薬 くすりのソラ', type: 'grocery', hue: 50, color: '#ffe14a', sign: '#c8201e' },
  { name: 'ゲーム ピコピコ', type: 'bar', hue: 210, color: '#0e1a3a', sign: '#6ae0ff' }, { name: '寿司 なみ', type: 'restaurant', hue: 36, color: '#20283a', sign: '#f4ead0' },
  { name: '古本 しおり', type: 'books', hue: 38, color: '#2a3a2e', sign: '#f0e6c8' }, { name: 'レコード 夜更け', type: 'records', hue: 270, color: '#1a1a22', sign: '#d8c0ff' },
  { name: '牛めし こめや', type: 'restaurant', hue: 28, color: '#d8641a', sign: '#fff8e8' }, { name: '花 あじさい', type: 'flowers', hue: 330, color: '#e8e0ea', sign: '#5a3a8a' },
];
const BOXES = [
  { text: 'カラオケ', bg: '#e8207a', fg: '#ffffff' }, { text: '居酒屋', bg: '#d8261c', fg: '#fff4d0' }, { text: 'らーめん', bg: '#d99a00', fg: '#7a0a06' }, { text: '喫茶みずたま', bg: '#5a2e16', fg: '#ffe2b0' },
  { text: '薬', bg: '#12a05a', fg: '#ffffff' }, { text: 'ゲーム', bg: '#1440c8', fg: '#8af0ff' }, { text: '焼鳥', bg: '#b4a894', fg: '#7a0c06' }, { text: '麻雀', bg: '#0e6a4a', fg: '#ffe88a' },
  { text: '寿司', bg: '#aeb0b4', fg: '#1a2a5a' }, { text: 'まんが喫茶', bg: '#ff7a14', fg: '#ffffff' }, { text: '歯科', bg: '#8fb0c8', fg: '#0a2f6a' }, { text: 'バー夜雨', bg: '#2a1a4a', fg: '#ff9ae8' },
  { text: '占い', bg: '#6a1ea0', fg: '#ffe0ff' }, { text: '質', bg: '#d0a600', fg: '#1a1a1a' }, { text: '英会話', bg: '#14a8d8', fg: '#ffffff' }, { text: 'ホテル', bg: '#c49a9a', fg: '#5a0a2a' },
];

async function build(cb, step) {
  const M = createMaterials(cb, cb.q, { asphalt: '#26272d', sidewalk: '#84828a', sidewalkKind: 'tiles' });
  cb.mats = M;
  cb.walkIns.push({ x: -35, z: 6, kind: 'cafe', name: '喫茶 みずたま' });
  const F = facadeMaterials(cb, [
    { wall: 'panel', color: '#cfd0d4', windowStyle: 'office', bays: 4, bayW: 2.4, floorH: 3.2, litRatio: 0.65, lightTint: 'cool', seed: 911 },
    { wall: 'panel', color: '#b8a898', windowStyle: 'wide', frame: '#2a2a2e', bays: 3, bayW: 3, floorH: 3.2, litRatio: 0.6, lightTint: 'mixed', seed: 913 },
    { wall: 'concrete', color: '#8e9098', windowStyle: 'office', bays: 3, bayW: 2.6, floorH: 3.2, litRatio: 0.55, lightTint: 'mixed', seed: 917 },
    { wall: 'stucco', color: '#d8cfc0', windowStyle: 'office', bays: 3, bayW: 2.6, floorH: 3.2, litRatio: 0.5, seed: 919 },
    { wall: 'panel', color: '#5a6070', windowStyle: 'wide', frame: '#1a1c22', bays: 4, bayW: 2.6, floorH: 3.2, litRatio: 0.7, lightTint: 'cool', seed: 923 },
  ]);
  const shop = shopMaterial(cb, SHOPS, 353, { openText: '営業中' });
  neonMaterial(cb, [{ text: '雨', color: '#ff5f8a', font: 'sans-serif' }, { text: '夜', color: '#5ad8ff', font: 'sans-serif' }]);
  const sb = makeSignBoxes(BOXES); cb.track(sb.tex);
  const signMat = cb.track(new THREE.MeshBasicMaterial({ map: sb.tex }));
  signMat.userData.base = 1.55; cb.neonMats.push(signMat);
  cb.signBoxes = { ...sb, mat: signMat };
  const lt = cb.track(makeLantern('酒', '#ff4a24'));
  const lanternMat = cb.track(new THREE.MeshBasicMaterial({ map: lt })); lanternMat.userData.base = 2.0; cb.neonMats.push(lanternMat);

  await step(0.12, 'Painting the crossing');
  const lane = (o) => ({ road: 5, walk: 1.6, park: [false, false], kind: 'lane', kinds: ['bike'], speed: 5, crossings: true, ...o });
  const layout = {
    leftHand: true, bounds: { minX: -130, maxX: 140, minZ: -130, maxZ: 130 }, outer: 60, curbH: 0.12,
    xs: [lane({ x: -75, dirs: [1], name: 'Hotaru-dōri' }), { x: -20, road: 16, walk: 5, dirs: [1, 1, -1, -1], park: [false, false], name: 'Amaoto-dōri', kind: 'avenue', speed: 11 },
      lane({ x: 35, dirs: [-1], name: 'Chōchin Yokochō' }), lane({ x: 90, dirs: [1], name: 'Neko-zaka' })],
    zs: [{ z: -95, road: 10, walk: 3, dirs: [1, -1], park: [false, false], name: 'Kōkashita', kind: 'track', speed: 8 }, lane({ z: -35, dirs: [-1], name: 'Center Lane' }),
      { z: 30, road: 16, walk: 5, dirs: [1, 1, -1, -1], park: [false, false], name: 'Scramble-dōri', kind: 'avenue', speed: 11 }, lane({ z: 90, dirs: [1], name: 'Ura-dōri' })],
  };
  const grid = buildGrid(cb, layout);
  scramble(cb, layout);
  cb.graph.hub = { x: -20, z: 30, r: 34 };

  await step(0.25, 'Stacking signs');
  const rng = cb.rng;
  let si = 0;
  const cross = { x: -20, z: 30 };
  for (const blk of grid.blocks) {
    for (const lot of perimeterLots(blk, rng, { depth: blk.outer ? 14 : 12, minW: 6.5, maxW: 11 })) {
      const f = rng.pick(F);
      if (blk.outer) { building(cb, lot, { h: rng.range(18, 52), fronts: [lot.side], facade: f, ground: 'facade', roofKit: false, collide: false, cornice: false }); continue; }
      const front = frontOf(lot);
      const d = Math.hypot(front.fx - cross.x, front.fz - cross.z);
      const st = { n: blk.streets.n, s: blk.streets.s, e: blk.streets.e, w: blk.streets.w }[lot.side];
      const big = st?.kind === 'avenue', alley = lot.side === 'e' || lot.side === 'w' ? st?.x === 35 : false;
      const floors = d < 40 ? rng.int(8, 12) : big ? rng.int(5, 9) : alley ? 2 : rng.int(3, 6);
      const h = 4 + floors * 3.2;
      building(cb, lot, { h, fronts: [lot.side], facade: d < 40 ? F[rng.chance(0.5) ? 0 : 4] : f, ground: 'shop', shop, shopIdx: alley ? [1, 2, 7, 10][si++ % 4] : si++ % SHOPS.length, gfH: alley ? 3.4 : 4.0,
        cornice: false, parapet: 1.0, trim: 0x74767c, ac: !big, collide: true });
      if (lot.walkIn) continue;
      if (alley) lanternRow(cb, front, lanternMat);
      else signTower(cb, front, h, rng, big);
    }
    await step(0.25 + 0.35 * grid.blocks.indexOf(blk) / grid.blocks.length, 'Stacking signs');
  }
  screens(cb, layout);
  viaduct(cb, layout.zs[0], layout);
  await step(0.68, 'Hanging lanterns');

  cb.keepClear = [[-30.5, 40.5, 5], [-9.5, 40.5, 4], [-30.5, 19.5, 4], [-9.5, 19.5, 4]];
  furnishGrid(cb, layout, {
    lamp: 'modern', lampColor: 0xe6ecff, bin: 0x5a6068, hydrant: 0xc83028, signalColor: 0x70747a, signalBack: 1.9, lampEvery: 32,
    skip: (axis, s) => s.kind !== 'avenue',
    tree: { kind: 'street', every: 13, chance: 0.75, scale: 0.95 },
  });
  for (const s of [layout.xs[0], layout.xs[3]]) alleyWires(cb, s, layout, 'z');
  alleyWires(cb, layout.zs[3], layout, 'x');
  lanternStrings(cb, layout.xs[2], layout, lanternMat);
  // vending machines stand against the walls along the wide pavements, with a couple in the lanes
  const vend = [[-12 + 4.6, -12, -1, 0], [-12 + 4.6, -13.1, -1, 0], [-32.6, -52, 1, 0], [-32.6, 74, 1, 0], [-32.6, 75.1, 1, 0], [12, 17.4, 0, 1], [13.1, 17.4, 0, 1], [60, 42.6, 0, -1], [-55, 42.6, 0, -1]];
  vend.forEach(([x, z, nx, nz], i) => vending(cb, x, z, nx, nz, i));
  foodCart(cb, 5, 41.3, 0, 'yatai');
  for (const [x, z, y] of [[-33.2, 46, 1.6], [-7.2, 46, -1.6], [-6.8, 14, -1.6], [-33, 14, 1.6]]) staticPerson(cb, x, z, y, { umbrella: rng.pick([0xe8eef4, 0x1a2a4a, 0xc83048, 0xf2d24a]) });

  await step(0.76, 'Lighting the tower');
  addSkyline(cb, { seed: 97, center: [0, 0], minR: 260, maxR: 850, count: 130, arcFrom: -Math.PI, arcTo: Math.PI, hMin: 45, hMax: 230, color: '#282a38', lit: 0.55 });
  latticeTower(cb, 6, -560, 250);

  cb.spawn = { x: -30.5, z: 40.5, yaw: 0 };
  cb.viewpoints = [{ x: 38.3, z: 10, look: [35, 4, -60], label: 'Lanterns down the alley' }];
  cb.routeHint = [[-30.5, 40.5], [-30.5, 19.5], [-30.5, -31.7], [31.7, -31.7], [31.7, 19.5], [-9.5, 19.5]];
  cb.routes = [
    { id: 'scramble', name: 'Scramble & Screens', desc: 'Over the great crossing, up Amaoto-dōri and back through the lantern alley', hint: cb.routeHint },
    { id: 'yokocho', name: 'Lantern Alley', desc: 'Slow and close: red lanterns, noodle shops and the quiet lane behind', hint: [[31.7, 19.5], [31.7, -31.7], [86.7, -31.7], [86.7, 19.5]] },
    { id: 'tracks', name: 'Under the Tracks', desc: 'North to the viaduct while trains roll overhead', hint: [[-30.5, -38.3], [-30.5, -88.5], [-71.7, -88.5], [-71.7, -38.3]] },
  ];
}

/** Diagonal zebra stripes and diagonal walking paths over the big crossing. */
function scramble(cb, layout) {
  const A = layout.xs[1], C = layout.zs[2], M = cb.mats, g = cb.graph;
  const ox = A.road / 2 + A.walk / 2, oz = C.road / 2 + C.walk / 2;
  const n = (sx, sz) => g.nearestNode(A.x + sx * ox, C.z + sz * oz).id;
  for (const k of [1, -1]) {
    g.edge(n(-1, -k), n(1, k), { kind: 'cross', axis: 'd', width: 4, y: 0 });
    const L = Math.hypot(A.road, C.road) - 3.5, yaw = -k * Math.PI / 4;
    for (let a = -L / 2; a <= L / 2; a += 1.1) {
      if (k < 0 && Math.abs(a) < 2.6) continue; // the first diagonal owns the middle
      cb.batch.box(M.marking, A.x + a * Math.SQRT1_2, 0.0145, C.z + k * a * Math.SQRT1_2, 0.55, 0.01, 4.4, 0xe8e8e8, yaw);
    }
  }
}

function signQuad(cb, idx, w, h, yaw, x, y, z) {
  const S = cb.signBoxes, col = idx % S.cols, row = Math.floor(idx / S.cols);
  const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (col + 0.02 + uv.getX(i) * 0.96) / S.cols, 1 - (row + 1 - (0.005 + uv.getY(i) * 0.99)) / S.rows);
  g.rotateY(yaw); g.translate(x, y, z);
  cb.batch.addGeometry(g, S.mat);
}

/** Blade signs climbing one edge of the building, plus lit boards between floors. */
function signTower(cb, F, h, rng, big) {
  const M = cb.mats, { S, horiz } = F;
  const w = big ? 1.25 : 0.85, sh = w * 4, u = (rng.chance(0.5) ? 1 : -1) * (F.len / 2 - 0.35), out = 0.2 + w / 2;
  const [x, z] = F.at(u, out);
  const top = Math.min(h - 0.5, big ? 27 : 14);
  let first = null;
  for (let y = 4.6 + sh / 2; y + sh / 2 < top; y += sh + 0.35) {
    if (!rng.chance(0.86)) continue;
    const idx = rng.int(0, BOXES.length - 1); first ??= idx;
    cb.batch.box(M.paint, x, y, z, horiz ? 0.24 : w + 0.1, sh + 0.1, horiz ? w + 0.1 : 0.24, 0x24262c);
    for (const s of [1, -1]) signQuad(cb, idx, w, sh, horiz ? s * Math.PI / 2 : (s > 0 ? 0 : Math.PI), x + (horiz ? s * 0.13 : 0), y, z + (horiz ? 0 : s * 0.13));
  }
  if (first !== null) {
    const c = new THREE.Color(BOXES[first].bg);
    cb.light(x + S.nx, 4.4, z + S.nz, c, 7, 10, 'neon');
    cb.pool(x + S.nx * 1.4, z + S.nz * 1.4, 3.6, c, 0.6, 'neon');
  }
  // slim light bands on some floors
  for (let y = 7.2; y < Math.min(h - 2, 24); y += 3.2) {
    if (!rng.chance(0.3)) continue;
    const c = new THREE.Color().setHSL(rng.pick([0.97, 0.08, 0.14, 0.5, 0.58, 0.82]), 0.8, 0.5);
    const [bx, bz] = F.at(-Math.sign(u) * F.len * 0.08, 0.1);
    cb.batch.box(M.bulbSoft, bx, y, bz, horiz ? F.len * 0.62 : 0.1, 0.16, horiz ? 0.1 : F.len * 0.62, c);
  }
}

function lantern(cb, mat, x, y, z, s = 1) {
  cb.batch.prim('sphere', mat, x, y, z, 0.42 * s, 0.56 * s, 0.42 * s);
  for (const k of [-1, 1]) cb.batch.prim('cyl', cb.mats.bark, x, y + k * 0.27 * s, z, 0.2 * s, 0.05, 0.2 * s, 0x14100e);
}
function lanternRow(cb, F, mat) {
  const n = Math.max(2, Math.floor(F.len / 1.5));
  for (let k = 0; k < n; k++) { const [x, z] = F.at((k + 0.5 - n / 2) * F.len / n, 0.42); lantern(cb, mat, x, 3.05, z, 0.8); }
  const [x, z] = F.at(0, 0.55), M = cb.mats;
  cb.batch.box(M.roof, x, 3.5, z, F.horiz ? F.len : 1.1, 0.1, F.horiz ? 1.1 : F.len, 0x2a2226);
  const [px, pz] = F.at(0, 1.4);
  cb.pool(px, pz, 4, 0xff5a2a, 0.7, 'neon'); cb.light(px, 2.6, pz, 0xff6a34, 7, 9, 'neon');
}
/** Strings of lanterns zig-zagging over the alley. */
function lanternStrings(cb, s, layout, mat) {
  const v = (x, y, z) => new THREE.Vector3(x, y, z), hw = s.road / 2 + 1.3;
  for (let z = -29; z < 18; z += 5) {
    const flip = Math.round((z + 29) / 5) % 2 ? 1 : -1;
    let prev = null;
    for (let k = 0; k <= 6; k++) {
      const t = k / 6, p = v(s.x + flip * (t * 2 - 1) * hw, 5.6 - Math.sin(t * Math.PI) * 0.7, z + t * 5);
      if (prev) cb.batch.beam(cb.mats.metal, prev, p, 0.02, 0x15120f);
      if (k > 0 && k < 6) lantern(cb, mat, p.x, p.y - 0.32, p.z, 0.75);
      prev = p;
    }
  }
}

function vending(cb, x, z, nx, nz, i) {
  const M = cb.mats, body = [0xe8eaee, 0xc8241c, 0x1c4ab8][i % 3], a = nx !== 0;
  cb.batch.box(M.paint, x, 1.05, z, a ? 0.72 : 1.0, 1.85, a ? 1.0 : 0.72, body);
  const fx = x + nx * 0.365, fz = z + nz * 0.365;
  cb.batch.box(M.bulbSoft, fx, 1.45, fz, a ? 0.02 : 0.86, 0.8, a ? 0.86 : 0.02, new THREE.Color(0.5, 0.56, 0.62));
  for (let r = 0; r < 3; r++) for (let k = 0; k < 6; k++) {
    const o = (k - 2.5) * 0.135, col = [0xd8281e, 0x1a7a3a, 0xf0c020, 0x2458c8, 0x8a4a1a, 0xf4f4f0][(k * 5 + r * 3 + i) % 6];
    cb.batch.prim('cyl6', M.paint, fx + nx * 0.03 + (a ? 0 : o), 1.2 + r * 0.25, fz + nz * 0.03 + (a ? o : 0), 0.085, 0.17, 0.085, col);
  }
  cb.batch.box(M.rubber, fx, 0.45, fz, a ? 0.02 : 0.6, 0.18, a ? 0.6 : 0.02, 0x101010);
  cb.light(x + nx * 0.9, 1.5, z + nz * 0.9, 0xe4f0ff, 4, 6, 'shop'); cb.pool(x + nx * 1.2, z + nz * 1.2, 2.4, 0xdcecff, 0.7, 'shop');
  cb.col.addRect(x - (a ? 0.4 : 0.52), z - (a ? 0.52 : 0.4), x + (a ? 0.4 : 0.52), z + (a ? 0.52 : 0.4));
}

/** Giant screens around the crossing, playing slow abstract loops: rain, waves, fish, city lights. */
function screens(cb, layout) {
  const A = layout.xs[1], C = layout.zs[2], M = cb.mats;
  const ex = A.road / 2 + A.walk - 0.2, ez = C.road / 2 + C.walk - 0.2; // just proud of the walls
  // [x, z, yaw, width, height, centre height, loop]
  const list = [
    [A.x - ex - 6.2, C.z - ez, 0, 11, 7, 13, 0], [A.x + ex + 6.4, C.z - ez, 0, 11.5, 13, 14.5, 1],
    [A.x - ex, C.z - ez - 6.2, Math.PI / 2, 10.5, 7, 13, 2], [A.x + ex, C.z - ez - 7, -Math.PI / 2, 12, 7, 11, 3],
    [A.x - ex, C.z + ez + 7, Math.PI / 2, 12, 7, 12, 1], [A.x + ex + 6.4, C.z + ez, Math.PI, 11.5, 7, 12, 2],
  ];
  const mat = cb.track(new THREE.ShaderMaterial({
    uniforms: { ...U }, fog: false,
    vertexShader: 'attribute float aKind; varying vec2 vUv; varying float vK; varying vec3 vW; void main(){ vUv = uv; vK = aKind; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `${GLSL_COMMON}
      varying vec2 vUv; varying float vK; varying vec3 vW;
      void main(){
        float t = uTime; float k = floor(mod(vK + floor(t / 16.0), 4.0) + 0.5);
        vec2 p = vUv; vec3 c;
        if (k < 0.5) { // neon rain falling into a pool
          c = mix(vec3(0.05, 0.02, 0.18), vec3(0.5, 0.08, 0.42), p.y);
          float col = floor(p.x * 34.0); float h = raHash12(vec2(col, 3.0));
          float y = fract(p.y + t * (0.25 + h * 0.4) + h * 7.0);
          c += mix(vec3(0.2, 0.9, 1.0), vec3(1.0, 0.4, 0.8), h) * smoothstep(0.82, 0.8, y) * smoothstep(0.55, 0.8, y) * smoothstep(0.5, 0.2, abs(fract(p.x * 34.0) - 0.5));
        } else if (k < 1.5) { // a sun setting over slow waves
          c = mix(vec3(1.0, 0.42, 0.2), vec3(0.32, 0.12, 0.5), smoothstep(0.3, 1.0, p.y));
          c = mix(c, vec3(1.0, 0.86, 0.45), smoothstep(0.2, 0.19, length((p - vec2(0.5, 0.52)) * vec2(1.4, 1.0))));
          for (int i = 0; i < 4; i++) { float f = float(i); float w = 0.36 - f * 0.09 + 0.025 * sin(p.x * (9.0 + f * 3.0) + t * (0.6 + f * 0.2) + f); c = mix(c, mix(vec3(0.1, 0.3, 0.62), vec3(0.03, 0.06, 0.26), f / 3.0), smoothstep(w, w - 0.012, p.y)); }
        } else if (k < 2.5) { // koi drifting by
          c = mix(vec3(0.0, 0.2, 0.3), vec3(0.0, 0.46, 0.5), p.y + 0.15 * sin(p.x * 6.0 + t * 0.4));
          for (int i = 0; i < 6; i++) { float f = float(i); vec2 q = vec2(fract(f * 0.37 + t * (0.03 + f * 0.006)) * 1.3 - 0.15, 0.15 + fract(f * 0.61) * 0.72 + 0.03 * sin(t + f * 2.0));
            vec2 d = p - q; d.y += 0.012 * sin(d.x * 50.0 + t * 5.0 + f); float w = 0.05 * smoothstep(0.1, 0.04, d.x) * smoothstep(-0.13, 0.03, d.x);
            vec3 fc = mix(vec3(1.0, 0.36, 0.1), vec3(1.0, 0.95, 0.9), step(0.5, fract(f * 0.5 + d.x * 9.0))); c = mix(c, fc, smoothstep(w, w - 0.012, abs(d.y)) * step(0.001, w)); }
        } else { // rings of colour spreading like ripples
          vec2 q = (p - 0.5) * vec2(1.6, 1.0); float r = length(q);
          c = (0.5 + 0.5 * cos(6.2831 * (r * 2.2 - t * 0.12 + vec3(0.0, 0.33, 0.6)))) * vec3(1.0, 0.6, 0.95);
          c *= 0.55 + 0.45 * smoothstep(0.3, 0.7, sin(r * 40.0 - t * 1.6) * 0.5 + 0.5);
        }
        float sw = smoothstep(0.0, 0.5, mod(t, 16.0)) * smoothstep(16.0, 15.5, mod(t, 16.0));
        float d = length(vW - cameraPosition);
        vec2 px = fract(vW.xy * 9.0 + vW.z * 9.0); float grid = mix(0.8 + 0.2 * step(0.2, px.x) * step(0.2, px.y), 0.95, smoothstep(12.0, 30.0, d));
        gl_FragColor = vec4(c * grid * (0.15 + 0.85 * sw) * mix(0.8, 1.25, uNight), 1.0);
      }`,
  }));
  for (const [x, z, yaw, w, h, y, kind] of list) {
    const g = cb.track(new THREE.PlaneGeometry(w, h));
    g.setAttribute('aKind', new THREE.BufferAttribute(new Float32Array(4).fill(kind), 1));
    const m = new THREE.Mesh(g, mat), nx = Math.sin(yaw), nz = Math.cos(yaw);
    m.position.set(x + nx * 0.16, y, z + nz * 0.16); m.rotation.y = yaw; cb.group.add(m);
    const flat = Math.abs(nz) > 0.5;
    cb.batch.box(M.paint, x, y, z, flat ? w + 0.5 : 0.3, h + 0.5, flat ? 0.3 : w + 0.5, 0x101116);
    const col = [0xff5ac0, 0xffa060, 0x30d0d8, 0xd070ff][kind];
    cb.pool(x + nx * 5, z + nz * 5, 9, col, 0.55, 'neon'); cb.light(x + nx * 4, 6, z + nz * 4, col, 16, 18, 'neon');
  }
}

/** Commuter line on a concrete viaduct along the northern street. */
function viaduct(cb, S, layout) {
  const M = cb.mats, y = 6.2, x0 = layout.bounds.minX - 80, x1 = layout.bounds.maxX + 80;
  const gaps = layout.xs.map((a) => [a.x - a.road / 2 - 1.5, a.x + a.road / 2 + 1.5]);
  for (let x = x0; x <= x1; x += 12) {
    if (gaps.some(([a, b]) => x > a && x < b)) continue;
    for (const z of [S.z - 4.5, S.z + 4.5]) { cb.batch.box(M.paint, x, y / 2, z, 0.9, y, 0.7, 0x7a7a7e); if (x > layout.bounds.minX && x < layout.bounds.maxX) cb.col.addBox(x, z, 0.5, 0.4); }
    cb.batch.box(M.paint, x, y - 0.3, S.z, 1.0, 0.7, 9.8, 0x7a7a7e);
    cb.batch.box(M.bulbSoft, x + 5, y - 0.12, S.z, 1.6, 0.07, 0.16, 0xf0f4ff);
    cb.light(x + 5, y - 0.6, S.z, 0xe8f0ff, 9, 12, 'street'); cb.pool(x + 5, S.z, 6.5, 0xe0eaff, 0.6, 'street');
  }
  cb.batch.box(M.paint, (x0 + x1) / 2, y + 0.3, S.z, x1 - x0, 0.6, 9.8, 0x85858a);
  for (const s of [-1, 1]) cb.batch.box(M.paint, (x0 + x1) / 2, y + 1.0, S.z + s * 4.8, x1 - x0, 0.9, 0.2, 0x92929a);
  for (let x = x0; x < x1; x += 36) for (const s of [-1, 1]) cb.batch.box(M.metal, x, y + 3.5, S.z + s * 4.6, 0.2, 6, 0.2, 0x4a4e54);
  for (const s of [-1, 1]) cb.batch.box(M.metal, (x0 + x1) / 2, y + 5.9, S.z + s * 2.2, x1 - x0, 0.04, 0.04, 0x15161a);
  cb.map('rail', [[x0, S.z - 3], [x1, S.z - 3], [x1, S.z + 3], [x0, S.z + 3]]);
  const body = cb.track(new THREE.MeshStandardMaterial({ color: 0xc4c8ce, roughness: 0.35, metalness: 0.55 }));
  const stripe = cb.track(new THREE.MeshBasicMaterial({ color: new THREE.Color(0.25, 0.85, 0.3) }));
  const win = cb.track(new THREE.MeshBasicMaterial({ color: new THREE.Color(2.1, 2.0, 1.75) }));
  const bG = cb.track(new THREE.BoxGeometry(17.6, 2.9, 2.8)), sG = cb.track(new THREE.BoxGeometry(17.6, 0.22, 2.84)), wG = cb.track(new THREE.BoxGeometry(2.5, 0.95, 2.86));
  const trains = [-1, 1].map((dir) => {
    const t = new THREE.Group();
    for (let c = 0; c < 7; c++) {
      const X = (c - 3) * 18.1;
      const b = new THREE.Mesh(bG, body); b.position.x = X; t.add(b);
      for (const o of [-0.75, 1.2]) { const s = new THREE.Mesh(sG, stripe); s.position.set(X, o, 0); t.add(s); }
    }
    const w = new THREE.InstancedMesh(wG, win, 35), m = new THREE.Matrix4();
    for (let i = 0; i < 35; i++) w.setMatrixAt(i, m.makeTranslation((Math.floor(i / 5) - 3) * 18.1 + (i % 5 - 2) * 3.3, 0.3, 0));
    w.frustumCulled = false; t.add(w);
    t.position.set(9999, y + 2.3, S.z + dir * 2.2); cb.group.add(t);
    return { g: t, dir, x: -dir * (dir > 0 ? 260 : 420), wait: 0, rang: false };
  });
  cb.animated.push({ update: (dt) => {
    for (const t of trains) {
      if (t.wait > 0) { t.wait -= dt; if (t.wait <= 0) { t.x = -t.dir * 330; t.rang = false; } continue; }
      t.x += t.dir * dt * 17; t.g.position.x = t.x;
      if (!t.rang && Math.abs(t.x) < 130) { t.rang = true; cb.onTrain?.(1.1); }
      if (t.x * t.dir > 330) t.wait = 14 + (t.dir > 0 ? 9 : 0);
    }
  } });
}

/** A red-and-white lattice tower, lit orange, far beyond the avenue. */
function latticeTower(cb, cx, cz, H) {
  const pos = [], col = [];
  const beam = (a, b, w, c) => {
    const d = new THREE.Vector3().subVectors(b, a), len = d.length();
    const g = new THREE.BoxGeometry(w, len, w).toNonIndexed();
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
    g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
    pos.push(...g.attributes.position.array); for (let i = 0; i < g.attributes.position.count; i++) col.push(c.r, c.g, c.b);
    g.dispose();
  };
  const red = new THREE.Color(1.5, 0.34, 0.08), white = new THREE.Color(1.5, 0.95, 0.6);
  const half = (y) => 34 * Math.pow(1 - y / H, 1.9) + 1.6;
  const N = 15;
  for (let i = 0; i < N; i++) {
    const y0 = H * 0.86 * i / N, y1 = H * 0.86 * (i + 1) / N, h0 = half(y0), h1 = half(y1), c = i % 5 === 4 ? white : red;
    const P = (h, y, k) => new THREE.Vector3(cx + [1, 1, -1, -1][k % 4] * h, y, cz + [1, -1, -1, 1][k % 4] * h);
    for (let k = 0; k < 4; k++) {
      beam(P(h0, y0, k), P(h1, y1, k), 2.1, c);
      beam(P(h0, y0, k), P(h1, y1, k + 1), 0.9, c); beam(P(h0, y0, k + 1), P(h1, y1, k), 0.9, c);
      beam(P(h1, y1, k), P(h1, y1, k + 1), 1.1, c);
    }
  }
  beam(new THREE.Vector3(cx, H * 0.4, cz), new THREE.Vector3(cx, H * 0.45, cz), 30, white);
  beam(new THREE.Vector3(cx, H * 0.7, cz), new THREE.Vector3(cx, H * 0.73, cz), 13, white);
  beam(new THREE.Vector3(cx, H * 0.86, cz), new THREE.Vector3(cx, H * 1.12, cz), 1.5, white);
  const g = cb.track(new THREE.BufferGeometry());
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const mat = cb.track(new THREE.ShaderMaterial({
    uniforms: { ...U, ...SkyU }, vertexColors: true, fog: false,
    vertexShader: 'varying vec3 vC; void main(){ vC = color; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 uHazeCol; uniform float uHaze, uNight; varying vec3 vC; void main(){ gl_FragColor = vec4(mix(vC * mix(0.45, 1.0, uNight), uHazeCol, uHaze * 0.5), 1.0); }',
  }));
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = -1; cb.group.add(m);
}
