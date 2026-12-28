// Pedestrians: articulated, instanced people (and the odd dog) walking the sidewalk graph.
// Each body part is one InstancedMesh, so a full rush-hour crowd costs only ~20 draw calls.
// Movement is motion capture (see gait.js); this file decides where people go and what they pay attention to.
import * as THREE from 'three';
import { RNG } from '../core/rng.js';
import { patchWash } from '../render/shared.js';
import { buildPartGeos } from './people.js';
import { walks, idles, addPose, blendFor, CH, C } from './gait.js';
import { isPuddle } from './puddles.js';

const SKIN = ['#f1d3bd', '#e5b896', '#c98e68', '#a86f4c', '#8a5537', '#5e3a26', '#f3cfb0', '#d9a37f'];
const HAIR = ['#141110', '#2a1d16', '#3e2a1e', '#5a3c26', '#8a5a34', '#b88a52', '#d9c08a', '#8d8a86', '#c4c0bb', '#6b2b1e'];
const COATS = ['#1f2a3a', '#2b2b2e', '#a8835a', '#4a4f36', '#5c1f2a', '#3a3f45', '#8a6a2a', '#22352b', '#6a6e74', '#7a3b2e', '#384a63', '#c9b79a', '#1a1a1c', '#5a4a6a', '#9a3a3a', '#d8d2c4'];
const PANTS = ['#1c2433', '#121214', '#3a3a3e', '#2c3a52', '#5a4e3c', '#2a2420', '#40362a', '#4a4a50'];
const SHOES = ['#141210', '#1c1a1a', '#3a2416', '#d8d6d0', '#141210', '#5a3a22', '#26303c'];
const UMB = ['#141416', '#141416', '#141416', '#1c2a44', '#7a1820', '#2a3a2a', '#d8d0bf', '#e0b020', '#3a2a4a', '#1a3a4a', '#b8405a', '#2f6aa8'];
const WAGASA = ['#b8302a', '#2b3a6a', '#c88a3a', '#1c1c1c', '#8a2a4a', '#3a5a3a'];

const _m = new THREE.Matrix4(), _root = new THREE.Matrix4(), _tmp = new THREE.Matrix4(), _tmp2 = new THREE.Matrix4();
const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3();
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
const _pose = new Float32Array(CH), _mix = {}, _pel = new THREE.Matrix4(), _chest = new THREE.Matrix4(), _head = new THREE.Matrix4(), _umb = new THREE.Matrix4();
const _th = [new THREE.Vector3(), new THREE.Vector3()], _sh = [new THREE.Vector3(), new THREE.Vector3()], _ua = new THREE.Vector3(), _fa = new THREE.Vector3();
const dir = (F, o, out, v) => v.set(F[o] + out, F[o + 1], F[o + 2]).normalize();
/** Position plus pitch, yaw, roll. */
function basis(x, y, z, rx, ry, rz, out) { _e.set(rx, ry, rz, 'YXZ'); return out.makeRotationFromEuler(_e).setPosition(x, y, z); }
/** A limb whose geometry hangs down -Y, pointed along d from its joint; its front keeps facing forward. */
function aim(x, y, z, d, out) {
  const e = out.elements, zy = d.z, zz = -d.y, l = Math.hypot(zy, zz) || 1; // z = X × (-d)
  const Zy = zy / l, Zz = zz / l, X = d.x;
  e[4] = -X; e[5] = -d.y; e[6] = -d.z; e[7] = 0; e[8] = 0; e[9] = Zy; e[10] = Zz; e[11] = 0;
  e[0] = e[5] * Zz - e[6] * Zy; e[1] = -e[4] * Zz; e[2] = e[4] * Zy; e[3] = 0; // x = y × z
  e[12] = x; e[13] = y; e[14] = z; e[15] = 1; return out;
}
function local(x, y, z, rx = 0, ry = 0, rz = 0, s = 1, out = _tmp) {
  _e.set(rx, ry, rz, 'YXZ'); _q.setFromEuler(_e);
  return out.compose(_v.set(x, y, z), _q, _s.set(s, s, s));
}

export class Crowd {
  constructor(scene, max, opts = {}) {
    this.scene = scene;
    this.max = max;
    this.agents = [];
    this.active = 0;
    this.graph = null;
    this.group = new THREE.Group();
    scene.add(this.group);
    const geos = buildPartGeos();
    this.geos = geos;
    const mat = patchWash(new THREE.MeshStandardMaterial({ roughness: 0.8, metalness: 0.0, vertexColors: true }), 0.03, { detail: { scale: [60, 60, 60], amp: 0.0015, local: true, tint: 0.16 } });
    const skinMat = patchWash(new THREE.MeshStandardMaterial({ roughness: 0.55, metalness: 0.0, vertexColors: true }), 0.03, { sss: 'skin' });
    const umbMat = patchWash(new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.1, side: THREE.DoubleSide, vertexColors: true }), 0.12, { sss: 'cloth' });
    this.skinMat = skinMat; this.mat = mat; this.umbMat = umbMat;
    const mk = (name, g, count, m = mat) => {
      const im = new THREE.InstancedMesh(g, m, count);
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      im.frustumCulled = false;
      im.name = 'ped-' + name;
      im.setColorAt(0, new THREE.Color(1, 1, 1));
      for (let i = 0; i < count; i++) im.setMatrixAt(i, ZERO);
      this.group.add(im);
      return im;
    };
    const N = max;
    this.M = {
      torso: mk('torso', geos.torso, N), coat: mk('coat', geos.coat, N), head: mk('head', geos.head, N, skinMat), neck: mk('neck', geos.neck, N, skinMat),
      hair0: mk('hair0', geos.hairShort, N), hair1: mk('hair1', geos.hairL, N), hair2: mk('hair2', geos.bun, N), hair3: mk('hair3', geos.cap, N),
      uArm: mk('uarm', geos.upperArm, N * 2), fArm: mk('farm', geos.foreArm, N * 2), thigh: mk('thigh', geos.thigh, N * 2), shin: mk('shin', geos.shin, N * 2), hand: mk('hand', geos.hand, N * 2, skinMat), shoe: mk('shoe', geos.shoe, N * 2),
      umb: mk('umb', geos.umbrella, N, umbMat), shaft: mk('shaft', geos.shaft, N), folded: mk('folded', geos.folded, N), phone: mk('phone', geos.phone, N, this.screenMat = new THREE.MeshBasicMaterial({ vertexColors: true })), bag: mk('bag', geos.bag, N),
      dogBody: mk('dogb', geos.dogBody, N * 2), dogHead: mk('dogh', geos.dogHead, N * 2), dogLeg: mk('dogl', geos.dogLeg, N * 8), dogTail: mk('dogt', geos.dogTail, N * 2),
      phones: mk('phones', geos.phones, N),
    };
    // leashes
    this.leashGeo = new THREE.BufferGeometry();
    this.leashGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 12), 3));
    this.leash = new THREE.LineSegments(this.leashGeo, new THREE.LineBasicMaterial({ color: 0x222222 }));
    this.leash.frustumCulled = false;
    this.group.add(this.leash);
    this.rng = new RNG(99);
    this.style = opts.style || 'city';
    for (let i = 0; i < N; i++) this.agents.push(this.makeAgent(i));
  }

  makeAgent(i) {
    const r = this.rng;
    const female = r.chance(0.5);
    const a = {
      i, alive: false, edge: null, from: 0, to: 0, s: 0, lat: 0, latPref: 0, latT: 0,
      speed: 1.3, base: r.range(1.05, 1.5), phase: r.f(), style: r.weighted([[1, female ? 1 : 1.5], [2, 2], [3, 2], [4, 2.5], [5, 2.5], [6, 2.5], [7, 2.5], [8, 2]]), idle: r.int ? r.int(0, 2) : i % 3, breath: r.f() * 6.28,
      offX: 0, offZ: 0, gs: 0, holdW: 0, phoneW: 0, lookYaw: 0, lookPitch: 0, lookT: r.f() * 4, lookWant: 0, lookP: 0, swX: 0, swZ: 0, swVX: 0, swVZ: 0, umX: 0, umZ: 0, umVX: 0, umVZ: 0, lastV: 0, fresh: true, mode: 'walk', timer: 0,
      h: female ? r.range(0.9, 1.0) : r.range(0.96, 1.08), w: r.range(0.92, 1.15),
      hair: female ? r.weighted([[1, 4], [2, 2], [0, 1], [3, 1]]) : r.weighted([[0, 6], [3, 2], [1, 0.5]]),
      coatLong: r.chance(female ? 0.45 : 0.3), bag: r.chance(0.3), umbrellaOwner: r.f(), dog: false,
      leader: null, followers: [], gOff: 0, x: 0, z: 0, y: 0.15, yaw: 0, look: 0, idlePose: r.f(),
      prevX: 0, prevZ: 0, vis: true, armSwing: r.range(0.25, 0.45), lean: 0, hurry: 0, umbTilt: r.range(-0.15, 0.15),
    };
    this.paint(a);
    return a;
  }
  paint(a) {
    const r = this.rng;
    const M = this.M; const c = new THREE.Color();
    const kyoto = this.style === 'kyoto', miami = this.style === 'miami';
    const coat = c.set(miami && r.chance(0.5) ? r.pick(['#e8c8a8', '#a8d8e8', '#f0a8b8', '#f4f1ea', '#88c0a0']) : r.pick(COATS)).offsetHSL(0, r.range(-0.05, 0.05), r.range(-0.05, 0.05)).clone();
    M.torso.setColorAt(a.i, coat); M.coat.setColorAt(a.i, coat);
    for (let k = 0; k < 2; k++) M.uArm.setColorAt(a.i * 2 + k, coat);
    const skin = c.set(r.pick(SKIN)).clone();
    M.head.setColorAt(a.i, skin); M.neck.setColorAt(a.i, skin);
    for (let k = 0; k < 2; k++) M.fArm.setColorAt(a.i * 2 + k, a.coatLong || r.chance(0.7) ? coat : skin);
    for (let k = 0; k < 2; k++) M.hand.setColorAt(a.i * 2 + k, skin);
    const pants = c.set(r.pick(PANTS)).clone();
    const shoe = c.set(SHOES[a.i % SHOES.length]).clone();
    for (let k = 0; k < 2; k++) M.shoe.setColorAt(a.i * 2 + k, shoe);
    for (let k = 0; k < 2; k++) { M.thigh.setColorAt(a.i * 2 + k, pants); M.shin.setColorAt(a.i * 2 + k, pants); }
    const hair = c.set(a.hair === 3 ? r.pick(['#1f2a3a', '#7a1f24', '#2b2b2b', '#c9b79a', '#3a5a3a', '#d8a020']) : r.pick(HAIR)).clone();
    for (let k = 0; k < 4; k++) M['hair' + k].setColorAt(a.i, hair);
    const umb = c.set(kyoto && r.chance(0.6) ? r.pick(WAGASA) : r.pick(UMB)).clone();
    M.umb.setColorAt(a.i, umb); M.folded.setColorAt(a.i, umb);
    M.shaft.setColorAt(a.i, new THREE.Color(0x222222));
    M.bag.setColorAt(a.i, c.set(r.pick(['#3a2a1e', '#1a1a1a', '#6a4a2a', '#8a2a2a', '#2a3a4a'])).clone());
    const dog = c.set(r.pick(['#d8b880', '#3a2a1e', '#f0ead8', '#1a1a1a', '#a8683a', '#8a8a8a'])).clone();
    const dog2 = c.set(r.pick(['#f0ead8', '#3a2a1e', '#d8b880', '#6a6a6a'])).clone();
    for (const [slot, col] of [[a.i, dog], [a.i + this.max, dog2]]) {
      M.dogBody.setColorAt(slot, col); M.dogHead.setColorAt(slot, col); M.dogTail.setColorAt(slot, col);
      for (let k = 0; k < 4; k++) M.dogLeg.setColorAt(slot * 4 + k, col);
    }
    M.phones.setColorAt(a.i, c.set(r.pick(['#1a1a1a', '#e8e8e8', '#2a4a8a', '#c83a5a', '#d8c8a8'])).clone());
    a.phones = r.chance(0.22); M.phone.setColorAt(a.i, new THREE.Color(0.55, 0.75, 1.1));
  }

  setGraph(graph, signals, style) {
    this.graph = graph; this.signals = signals;
    if (style && style !== this.style) { this.style = style; for (const a of this.agents) this.paint(a); this.flagColors(); }
    for (const a of this.agents) { a.alive = false; a.leader = null; a.followers = []; }
    this.active = 0;
    this.exits = graph.nodes.filter((n) => n.exit && n.edges.length);
    this.walkEdges = graph.edges.filter((e) => !e.dead && e.kind === 'walk');
    // a busy spot (such as a big crossing) keeps a crowd of its own
    const hub = graph.hub;
    this.hubEdges = hub ? this.walkEdges.filter((e) => this.hubDist(e) < hub.r) : [];
    for (const a of this.agents) a.regular = this.hubEdges.length > 0 && a.i % 5 < 3; // these stay around it
  }
  flagColors() { for (const k in this.M) if (this.M[k].instanceColor) this.M[k].instanceColor.needsUpdate = true; }

  /** Set desired population (0..max). Groups and dogs follow city-life settings. */
  setPopulation(n, s) {
    n = Math.max(0, Math.min(this.max, Math.round(n)));
    this.settings = s;
    if (!this.graph || !this.walkEdges.length) return;
    const r = this.rng;
    // spawn
    let alive = this.agents.filter((a) => a.alive).length;
    for (const a of this.agents) {
      if (alive >= n) break;
      if (a.alive) continue;
      this.spawn(a);
      alive++;
      // groups
      if (r.f() < s.groups * 0.5 && alive < n - 1) {
        const size = r.chance(0.7) ? 1 : 2;
        for (let k = 0; k < size && alive < n; k++) {
          const f = this.agents.find((b) => !b.alive && b !== a);
          if (!f) break;
          f.alive = true; f.fresh = true; f.leader = a; f.gOff = k === 0 ? -0.6 : 0.6; f.dog = false; f.mode = a.mode;
          a.followers.push(f);
          alive++;
        }
      } else if (s.dogs && a.mode === 'walk' && r.chance(0.09)) { a.dog = true; a.dogs = r.chance(0.3) ? 2 : 1; }
    }
    // despawn extras (followers go with leaders)
    if (alive > n) {
      for (let i = this.agents.length - 1; i >= 0 && alive > n; i--) {
        const a = this.agents[i];
        if (!a.alive || a.leader) continue;
        alive -= 1 + a.followers.length;
        this.kill(a);
      }
    }
    if (!s.dogs) for (const a of this.agents) a.dog = false;
    this.active = alive;
  }
  kill(a) {
    a.alive = false;
    for (const f of a.followers) { f.alive = false; f.leader = null; this.hide(f); }
    a.followers = [];
    this.hide(a);
  }
  hide(a) {
    const M = this.M;
    for (const k of ['torso', 'coat', 'head', 'neck', 'hair0', 'hair1', 'hair2', 'hair3', 'umb', 'shaft', 'folded', 'bag', 'dogBody', 'dogHead', 'dogTail', 'phones', 'phone']) M[k].setMatrixAt(a.i, ZERO);
    for (const k of ['dogBody', 'dogHead', 'dogTail']) M[k].setMatrixAt(a.i + this.max, ZERO);
    for (let k = 0; k < 4; k++) M.dogLeg.setMatrixAt((a.i + this.max) * 4 + k, ZERO);
    for (let k = 0; k < 2; k++) for (const p of ['uArm', 'fArm', 'thigh', 'shin', 'hand', 'shoe']) M[p].setMatrixAt(a.i * 2 + k, ZERO);
    for (let k = 0; k < 4; k++) M.dogLeg.setMatrixAt(a.i * 4 + k, ZERO);
    const arr = this.leashGeo.attributes.position.array; arr.fill(0, a.i * 6, a.i * 6 + 6); arr.fill(0, (a.i + this.max) * 6, (a.i + this.max) * 6 + 6);
  }
  spawn(a, atExit = false, avoid = null) {
    const r = this.rng; const G = this.graph;
    let e;
    if (atExit && this.exits.length) {
      for (let tries = 0; tries < 6; tries++) {
        const n = r.pick(this.exits);
        if (avoid && Math.hypot(n.x - avoid.x, n.z - avoid.z) < 30) continue;
        const eid = n.edges.find((id) => !G.edges[id].dead);
        if (eid === undefined) continue;
        e = G.edges[eid];
        a.from = n.id; a.to = G.other(e, n.id); a.s = 0.2;
        break;
      }
    }
    if (!e) {
      e = r.pick(a.regular ? this.hubEdges : this.walkEdges);
      if (r.chance(0.5)) { a.from = e.a; a.to = e.b; } else { a.from = e.b; a.to = e.a; }
      a.s = r.f() * e.len;
    }
    a.edge = e; a.alive = true; a.leader = null; a.followers = []; a.fresh = true; a.lastFree = undefined;
    a.mode = 'walk'; a.timer = 0;
    a.base = Math.max(0.85, Math.min(1.65, walks[a.style].v * r.range(0.95, 1.2))); // each at the pace their own walk was recorded at
    a.latPref = r.range(0.15, 0.95);
    a.lat = this.latFor(a, a.latPref);
    // never start inside a lamp post, tree pit, stoop or table
    for (let tries = 0; tries < 8; tries++) {
      const [lo, hi] = this.band(a);
      const l = this.freeLat(a, a.lat, lo, hi);
      if (l !== null) { a.lat = l; break; }
      a.s = r.f() * e.len;
    }
    a.avoidT = 0;
    a.dog = false;
    // some people simply stand around (waiting, chatting, sheltering)
    if (!atExit && r.chance(0.12) && e.kind === 'walk' && e.browse) {
      const [lo, hi] = this.band(a);
      const l = this.freeLat(a, this.towardBld(a) > 0 ? hi : lo, lo, hi, a.s, 0.35);
      if (l !== null) { a.mode = 'stand'; a.timer = r.range(20, 90); a.latPref = 1.0; a.standLat = l; }
    }
  }
  /** World position for a lateral offset at the agent's current spot on its edge. */
  posAt(a, lat, s = a.s) {
    const A = this.graph.nodes[a.from], B = this.graph.nodes[a.to], e = a.edge;
    const dx = (B.x - A.x) / e.len, dz = (B.z - A.z) / e.len;
    return [A.x + dx * s - dz * lat, A.z + dz * s + dx * lat];
  }
  /** Nearest lateral offset to `want` (within lo..hi, slightly widened) where nothing solid is in the way. */
  freeLat(a, want, lo, hi, s = a.s, r = 0.3) {
    if (!this.col) return want;
    const ok = (l) => { const [x, z] = this.posAt(a, l, s); return !this.col.blocked(x, z, r); };
    if (ok(want)) return want;
    for (let d = 0.2; d <= 2.6; d += 0.2) {
      for (const l of [want + d, want - d]) if (l >= lo - 0.7 && l <= hi + 0.7 && ok(l)) return l;
    }
    return null;
  }
  /** Map a 0..1 preference (0 = left edge of band, 1 = right/building edge) to a lateral offset. */
  band(a) {
    const e = a.edge;
    if (e.kind === 'cross') return [-1.0, 1.0];
    if (!e.browse) return [-(e.width / 2 - 0.5), e.width / 2 - 0.5];
    // world normal from centreline toward buildings is browse; lateral axis is "right" of travel
    const A = this.graph.nodes[a.from], B = this.graph.nodes[a.to];
    const dx = (B.x - A.x) / e.len, dz = (B.z - A.z) / e.len;
    const rx = -dz, rz = dx; // right vector
    const towardBld = rx * e.browse.nx + rz * e.browse.nz; // +1 if right side is building side
    const bldClear = this.bldClear ?? 1.6, curbClear = 1.45;
    const hw = e.width / 2;
    const lo = -(hw - curbClear), hi = hw - bldClear; // offsets along building normal (negative = toward curb)
    return towardBld > 0 ? [lo, hi] : [-hi, -lo];
  }
  latFor(a, pref) { const [lo, hi] = this.band(a); return lo + (hi - lo) * Math.max(0, Math.min(1, pref)); }

  hubDist(e) {
    const A = this.graph.nodes[e.a], B = this.graph.nodes[e.b], h = this.graph.hub;
    return Math.hypot((A.x + B.x) / 2 - h.x, (A.z + B.z) / 2 - h.z);
  }
  nextEdge(a) {
    const G = this.graph; const r = this.rng;
    const node = G.nodes[a.to];
    if (node.exit && r.chance(0.85)) return 'exit';
    const options = node.edges.map((id) => G.edges[id]).filter((e) => !e.dead && e !== a.edge);
    if (!options.length) return a.edge;
    if (a.regular) {
      const h = G.hub;
      if (Math.hypot(node.x - h.x, node.z - h.z) > h.r) return a.edge; // far enough: stroll back
      const over = options.filter((e) => e.kind === 'cross' && this.hubDist(e) < h.r * 0.6);
      if (over.length && a.edge.kind !== 'cross' && r.chance(0.85)) return r.weighted(over.map((e) => [e, e.axis === 'd' ? 1.6 : 1]));
      if (over.length && a.edge.kind === 'cross' && r.chance(0.35)) return r.pick(over);
    }
    // prefer continuing straight-ish and sidewalks over crossings
    const weights = options.map((e) => {
      const o = G.nodes[G.other(e, node.id)];
      const A = G.nodes[a.from];
      const d1x = node.x - A.x, d1z = node.z - A.z, d2x = o.x - node.x, d2z = o.z - node.z;
      const straight = (d1x * d2x + d1z * d2z) / (Math.hypot(d1x, d1z) * Math.hypot(d2x, d2z) + 1e-6);
      return [e, (e.kind === 'cross' ? 0.6 : 1.0) * (1.2 + straight)];
    });
    return r.weighted(weights);
  }

  update(dt, t, ctx) {
    if (!this.graph) return;
    const s = this.settings || {};
    const G = this.graph;
    const camX = ctx.cam.x, camZ = ctx.cam.z;
    this.near = null;
    const rainy = ctx.rain > 0.07;
    const speedMul = s.pedSpeed ?? 1;
    const frame = (this.frame = (this.frame || 0) + 1);
    // simple spatial hash for avoidance
    const hash = new Map();
    for (const a of this.agents) {
      if (!a.alive) continue;
      const k = (Math.floor(a.x / 3) * 7919) ^ Math.floor(a.z / 3);
      let arr = hash.get(k); if (!arr) hash.set(k, arr = []); arr.push(a);
    }
    const near = (x, z) => {
      const out = [];
      const gx = Math.floor(x / 3), gz = Math.floor(z / 3);
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const arr = hash.get(((gx + i) * 7919) ^ (gz + j)); if (arr) out.push(...arr); }
      return out;
    };
    this.near = near;
    for (const a of this.agents) {
      if (!a.alive) continue;
      if (a.leader) continue; // followers updated with leader
      if (ctx.frozen) { this.pose(a, 0, t, ctx, rainy); for (const f of a.followers) this.pose(f, 0, t, ctx, rainy); continue; }
      const e = a.edge;
      const A = G.nodes[a.from], B = G.nodes[a.to];
      const dx = (B.x - A.x) / e.len, dz = (B.z - A.z) / e.len;
      let want = a.base * speedMul * (rainy && !this.hasUmb(a, s) ? 1.18 : 1);
      if (a.followers.length) want = Math.min(want, 1.25 * speedMul);
      want *= 1 + 0.07 * Math.sin(t * 0.31 + a.i * 1.7); // nobody holds one exact pace
      if (a.mode === 'walk') {
        // avoidance: slow for someone ahead in our lane; drift laterally for oncoming walkers and the player
        let latPush = 0;
        for (const b of near(a.x, a.z)) {
          if (b === a || b.leader === a || a.leader === b) continue;
          const ox = b.x - a.x, oz = b.z - a.z;
          const ahead = ox * dx + oz * dz;
          if (ahead <= 0 || ahead > 2.4) continue;
          const side = ox * -dz + oz * dx;
          if (Math.abs(side) > 0.75) continue;
          const sameDir = (b.edge === e && b.from === a.from) ? 1 : 0;
          if (sameDir && b.mode === 'walk') want = Math.min(want, b.speed * 0.95 + (ahead > 1.2 ? 0.2 : -0.2));
          else if (b.mode !== 'walk' && ahead < 1.6) latPush += side > 0 ? -0.8 : 0.8;
          else latPush += side > 0 ? -0.6 : 0.6;
        }
        const px = ctx.player.x - a.x, pz = ctx.player.z - a.z;
        const pAhead = px * dx + pz * dz, pSide = px * -dz + pz * dx;
        if (pAhead > -0.3 && pAhead < 2.6 && Math.abs(pSide) < 1.0) {
          latPush += pSide > 0 ? -1.2 : 1.2;
          if (pAhead < 1.0 && Math.abs(pSide) < 0.5) want *= 0.2;
        }
        const [lo, hi] = this.band(a);
        // steer around solid things on the pavement (carts, posts, tree pits, tables)
        if (this.col && e.kind === 'walk' && (frame + a.i) % 4 === 0) {
          const look = Math.min(e.len, a.s + 1.6);
          const bx = A.x + dx * look, bz = A.z + dz * look;
          const wet = ctx.puddles > 0.05 ? ctx.puddles * 0.6 : 0;
          const probe = (lat) => this.col.blocked(bx - dz * lat, bz + dx * lat, 0.32);
          const pool = (lat) => wet > 0 && isPuddle(bx - dz * lat, bz + dx * lat, wet);
          if (probe(a.lat)) {
            let best = null;
            for (const d of [0.5, -0.5, 1.0, -1.0, 1.5, -1.5, 2.0, -2.0]) { const l = a.lat + d; if (l >= lo - 0.6 && l <= hi + 0.6 && !probe(l)) { best = l; break; } }
            a.avoid = best ?? a.lat; a.avoidT = 1.6;
            if (best === null) want = Math.min(want, 0.3);
          } else if (a.avoidT < 0.5 && !a.regular && pool(a.lat)) {
            // a puddle ahead: go round it if there is dry pavement, otherwise just walk through
            for (const d of [0.45, -0.45, 0.9, -0.9, 1.35, -1.35]) { const l = a.lat + d; if (l >= lo - 0.2 && l <= hi + 0.2 && !probe(l) && !pool(l)) { a.avoid = l; a.avoidT = 1.5; break; } }
          }
          // already brushing something? slide straight to the nearest free spot
          const here = this.freeLat(a, a.lat, lo, hi, a.s, 0.26);
          if (here !== null && Math.abs(here - a.lat) > 0.01) { a.lat = here; a.avoid = here; a.avoidT = Math.max(a.avoidT, 0.8); }
        }
        if (a.avoidT > 0) { a.avoidT -= dt; latPush += a.avoid - this.latFor(a, a.latPref); }
        const target = Math.max(lo - 0.6, Math.min(hi + 0.6, this.latFor(a, a.latPref) + latPush));
        a.lat += (target - a.lat) * Math.min(1, dt * 1.6);
        a.speed += Math.max(-2.6 * dt, Math.min(1.1 * dt, (want - a.speed) * Math.min(1, dt * 3))); // people pick up speed gradually, and stop quicker
        a.s += a.speed * dt;
        // browse shop windows
        if (e.browse && a.s > 2 && a.s < e.len - 3 && !a.followers.length && this.rng.f() < dt * 0.025) {
          const l = this.freeLat(a, this.towardBld(a) > 0 ? hi : lo, lo, hi, a.s + 0.6, 0.35);
          if (l !== null) { a.mode = 'browse'; a.timer = this.rng.range(3, 9); a.standLat = l; }
        }
        if (a.s >= e.len) {
          const nxt = this.nextEdge(a);
          if (nxt === 'exit') {
            // leave the neighbourhood and re-enter elsewhere, out of sight if possible
            const far = Math.hypot(B.x - camX, B.z - camZ) > 25;
            if (far) { const fl = a.followers; this.spawn(a, true, ctx.cam); for (const f of fl) { f.leader = a; a.followers.push(f); } }
            else { const tmp = a.from; a.from = a.to; a.to = tmp; a.s = 0; }
          } else {
            const over = a.s - e.len;
            const nf = a.to, nt = G.other(nxt, a.to);
            if (nxt.kind === 'cross' && !this.signals.canWalk(nxt.axis, nxt.len / Math.max(0.8, a.speed) + 1.5)) {
              a.mode = 'wait'; a.s = e.len; a.pending = nxt;
            } else {
              a.edge = nxt; a.from = nf; a.to = nt; a.s = Math.min(over, 0.5);
            }
          }
        }
      } else if (a.mode === 'wait') {
        a.speed = 0;
        const nxt = a.pending;
        if (nxt && this.signals.canWalk(nxt.axis, nxt.len / 1.1 + 1)) {
          a.edge = nxt; a.from = a.to; a.to = G.other(nxt, a.from); a.s = 0; a.mode = 'walk'; a.pending = null;
        }
      } else if (a.mode === 'browse' || a.mode === 'stand') {
        a.speed = Math.max(0, a.speed - dt * 3);
        a.s += a.speed * dt;
        const [lo, hi] = this.band(a);
        const bSide = a.standLat ?? (this.towardBld(a) > 0 ? hi : lo);
        a.lat += (bSide - a.lat) * Math.min(1, dt * 1.2);
        a.timer -= dt;
        if (a.timer <= 0) a.mode = 'walk';
        if (a.s >= a.edge.len) a.s = a.edge.len - 0.01;
      }
      this.pose(a, dt, t, ctx, rainy, frame);
      for (let k = 0; k < a.followers.length; k++) {
        const f = a.followers[k];
        f.edge = a.edge; f.from = a.from; f.to = a.to; f.mode = a.mode === 'browse' ? 'browse' : a.mode;
        f.s = Math.max(0, a.s - 0.15 * (k + 1));
        const [lo, hi] = this.band(f);
        const wantF = Math.max(lo, Math.min(hi, a.lat + f.gOff));
        const freeF = (frame + f.i) % 3 === 0 || f.lastFree === undefined ? this.freeLat(f, wantF, lo, hi, f.s, 0.26) : f.lastFree;
        f.lastFree = freeF;
        const tgtF = freeF ?? a.lat;
        f.lat = f.lat === undefined || Math.abs(f.lat - tgtF) > 2.5 ? tgtF : f.lat + (tgtF - f.lat) * Math.min(1, (dt || 0.016) * 4);
        f.speed = a.speed;
        this.pose(f, dt, t, ctx, rainy, frame, a);
      }
    }
    // only draw the instance slots in use (hidden spare slots still cost vertex work otherwise)
    let used = 0, twoDogs = false;
    for (const a of this.agents) if (a.alive) { used = Math.max(used, a.i + 1); if (a.dog && a.dogs === 2) twoDogs = true; }
    const N = this.max;
    for (const k in this.M) {
      const im = this.M[k]; const cap = im.instanceMatrix.count; const mult = cap / N;
      const isDog = k.startsWith('dog');
      im.count = isDog ? (twoDogs ? cap : Math.min(cap, used * mult / 2)) : Math.min(cap, used * mult);
      im.instanceMatrix.needsUpdate = true;
    }
    this.leashGeo.attributes.position.needsUpdate = true;
  }
  towardBld(a) {
    const e = a.edge; if (!e.browse) return 0;
    const A = this.graph.nodes[a.from], B = this.graph.nodes[a.to];
    const dx = (B.x - A.x) / e.len, dz = (B.z - A.z) / e.len;
    return -dz * e.browse.nx + dx * e.browse.nz;
  }
  hasUmb(a, s) { return a.umbrellaOwner < (s.umbrellaPct ?? 0.8); }

  pose(a, dt, t, ctx, rainy, frame = 0, leader = null) {
    const G = this.graph; const e = a.edge;
    const A = G.nodes[a.from], B = G.nodes[a.to];
    const dx = (B.x - A.x) / e.len, dz = (B.z - A.z) / e.len;
    // walking round a corner changes which line you follow: carry the difference and let it fade, never jump
    let x = A.x + dx * a.s - dz * a.lat, z = A.z + dz * a.s + dx * a.lat;
    const key = a.from * 4096 + a.to;
    if (a.fresh || !dt) { if (a.fresh) { a.offX = a.offZ = 0; a.gs = a.speed; a.yaw = Math.atan2(dx, dz); } }
    else if (key !== a.edgeKey) { a.offX = a.x - x; a.offZ = a.z - z; if (Math.hypot(a.offX, a.offZ) > 4) a.offX = a.offZ = 0; }
    a.edgeKey = key;
    const fade = Math.exp(-(dt || 0) * 1.5); a.offX *= fade; a.offZ *= fade; x += a.offX; z += a.offZ;
    const y = e.kind === 'cross' ? ((a.s < 1.1 || a.s > e.len - 1.1) ? 0.15 : 0.0) : (e.y ?? 0.15);
    if (a.fresh) a.y = y;
    a.y += (y - a.y) * Math.min(1, dt * 9);
    const vx = dt && !a.fresh ? (x - a.x) / dt : 0, vz = dt && !a.fresh ? (z - a.z) / dt : 0, moved = Math.min(2.2, Math.hypot(vx, vz));
    if (dt) a.gs += ((a.fresh ? a.speed : moved) - a.gs) * Math.min(1, dt * 7);
    a.prevX = a.x; a.prevZ = a.z; a.x = x; a.z = z; a.fresh = false;
    // face the way you are really moving; when standing, face whatever holds your attention
    let yaw = moved > 0.35 ? Math.atan2(vx, vz) : a.yaw;
    const still = a.mode !== 'walk' && a.gs < 0.4, mate = leader || a.followers[0];
    const talking = still && mate && a.mode !== 'browse' && Math.hypot(mate.x - x, mate.z - z) < 1.6;
    if (still) {
      if (talking) yaw = Math.atan2(mate.x - x, mate.z - z);
      else if (a.mode === 'browse' && e.browse) yaw = Math.atan2(e.browse.nx, e.browse.nz);
      else if (a.mode === 'stand' && e.browse) yaw = Math.atan2(-e.browse.nx, -e.browse.nz) + Math.sin(t * 0.13 + a.i) * 0.4;
      else yaw = Math.atan2(dx, dz);
    }
    let dy = yaw - a.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2;
    const turn = Math.max(-2.6, Math.min(2.6, dy * 4)); // turning takes a moment
    a.yaw += turn * (dt || 0);
    const mix = blendFor(a.style, a.gs, _mix), h = a.h;
    a.phase = (a.phase + (dt || 0) * a.gs / (mix.stride * h)) % 1;
    const dist = Math.hypot(x - ctx.cam.x, z - ctx.cam.z);
    const visible = dist < (ctx.viewDist || 110) && !ctx.hidePeople;
    if (!visible) { if (a.vis) { this.hide(a); a.vis = false; } return; }
    // throttle distant updates
    if (dist > 55 && frame % 3 !== a.i % 3 && a.vis) return;
    a.vis = true;
    const s = this.settings || {}, step = Math.min(dt || 0, 0.05);
    const umbOpen = rainy && this.hasUmb(a, s);
    const carry = !rainy && this.hasUmb(a, s) && a.umbrellaOwner < 0.4;
    const walking = a.gs > 0.15, ph = a.phase * Math.PI * 2;
    // ---- recorded motion: own walk, blended towards slower or brisker, and into a recorded idle
    const F = _pose; F.fill(0);
    if (mix.idle < 0.999) { addPose(walks[a.style], a.phase, (1 - mix.idle) * (1 - mix.w), F); if (mix.w > 0) addPose(walks[mix.b], a.phase, (1 - mix.idle) * mix.w, F); }
    if (mix.idle > 0.001) { const clip = idles[talking ? (leader ? 4 : 3) : a.idle]; addPose(clip, t / clip.secs + a.i * 0.37, mix.idle, F); }
    // ---- attention: glance at company, shop windows, passers-by and you
    a.lookT -= step;
    if (a.lookT <= 0) {
      a.lookT = 0.9 + this.rng.f() * 3.2; a.lookWant = 0; a.lookP = 0;
      const toward = (ox, oz, up = 0) => { let l = Math.atan2(ox, oz) - a.yaw; while (l > Math.PI) l -= Math.PI * 2; while (l < -Math.PI) l += Math.PI * 2; if (Math.abs(l) > 1.9) return false; a.lookWant = Math.max(-1.15, Math.min(1.15, l)); a.lookP = up; return true; };
      const px = ctx.player.x - x, pz = ctx.player.z - z, r = this.rng.f();
      if (mate && r < 0.55) toward(mate.x - x, mate.z - z);
      else if (Math.hypot(px, pz) < 6 && r < 0.7) toward(px, pz);
      else if (e.browse && a.mode !== 'browse' && r < 0.4) toward(e.browse.nx + dx, e.browse.nz + dz, 0.05);
      else if (r < 0.62 && dist < 30 && this.near) { for (const b of this.near(x, z)) if (b !== a && b !== mate && Math.hypot(b.x - x, b.z - z) < 4 && toward(b.x - x, b.z - z)) break; }
      else if (r > 0.88) { a.lookWant = this.rng.range(-0.7, 0.7); a.lookP = this.rng.range(-0.12, 0.22); }
      if (a.mode === 'browse') { a.lookWant *= 0.6; a.lookP = this.rng.range(0, 0.3); }
    }
    const onPhone = !umbOpen && !mate && a.idlePose > 0.78 || (a.mode === 'stand' && a.idlePose > 0.55 && !talking);
    const ease = 1 - Math.exp(-step * 5), slow = 1 - Math.exp(-step * 3);
    a.phoneW += ((onPhone ? 1 : 0) - a.phoneW) * slow; a.holdW += ((umbOpen ? 1 : 0) - a.holdW) * slow;
    a.lookYaw += ((onPhone ? a.lookWant * 0.15 : a.lookWant) - a.lookYaw) * ease; a.lookPitch += ((onPhone ? 0.42 : a.lookP) - a.lookPitch) * ease;
    // ---- skeleton
    const HX = 0.088 * a.w, hipX = F[C.offX], hipZ = F[C.offZ];
    const lean = Math.max(-0.08, Math.min(0.08, (a.gs - a.lastV) * 0.9)) + (rainy && !umbOpen && !onPhone ? 0.1 : 0); a.lastV += (a.gs - a.lastV) * ease;
    const pelvis = basis(0, 0, 0, F[C.hips + 1] + lean * 0.4, F[C.hips], F[C.hips + 2] - turn * 0.02, _pel).elements;
    // plant the lower foot: the hips ride at whatever height the recorded legs give them
    let low = 0;
    for (let k = 0; k < 2; k++) {
      const o = C.side[k], sx = k ? -HX : HX;
      dir(F, o + C.thigh, 0, _th[k]); dir(F, o + C.shin, 0, _sh[k]);
      const jy = pelvis[1] * sx, pitch = F[o + C.foot], cp = Math.cos(pitch), sp = Math.sin(pitch);
      const ankle = jy + _th[k].y * 0.44 + _sh[k].y * 0.41;
      low = Math.min(low, ankle - 0.08 * cp - Math.max(0.194 * sp, -0.078 * sp));
    }
    a.breath += step * (1.3 + a.gs * 0.8);
    const hy = -low, hxw = hipX;
    local(x, a.y, z, 0, a.yaw, 0, h, _root);
    const M = this.M, i = a.i;
    const put = (mesh, idx, mat) => { _m.multiplyMatrices(_root, mat); mesh.setMatrixAt(idx, _m); };
    for (let k = 0; k < 2; k++) {
      const o = C.side[k], sx = k ? -HX : HX, T = _th[k], S = _sh[k];
      const jx = hxw + pelvis[0] * sx, jy = hy + pelvis[1] * sx, jz = hipZ + pelvis[2] * sx;
      put(M.thigh, i * 2 + k, aim(jx, jy, jz, T, _tmp));
      const kx = jx + T.x * 0.44, ky = jy + T.y * 0.44, kz = jz + T.z * 0.44;
      put(M.shin, i * 2 + k, aim(kx, ky, kz, S, _tmp));
      put(M.shoe, i * 2 + k, basis(kx + S.x * 0.41, ky + S.y * 0.41, kz + S.z * 0.41, F[o + C.foot], F[o + C.foot + 1] * 0.7, 0, _tmp));
    }
    // chest rides on the hips; long coats swing a beat behind and open with the stride
    const chestM = basis(hxw, hy, hipZ, F[C.chest + 1] + lean, F[C.chest] + a.lookYaw * 0.18, F[C.chest + 2] - turn * 0.035, _chest);
    _tmp.copy(chestM); const br = 1 + Math.sin(a.breath) * 0.008; _tmp.scale(_v.set(a.w, 1, a.w * br)); put(M.torso, i, _tmp);
    const ax = (F[C.hips + 2] * 2.2 - a.swX), az = ((_th[0].z + _th[1].z) * 0.35 - a.gs * 0.05 - a.swZ);
    a.swVX += (ax * 60 - a.swVX * 7) * step; a.swVZ += (az * 60 - a.swVZ * 7) * step; a.swX += a.swVX * step; a.swZ += a.swVZ * step;
    if (a.coatLong) {
      basis(hxw, hy + 0.02, hipZ, -a.swZ + lean * 0.3, F[C.hips], a.swX, _tmp);
      const open = Math.max(Math.abs(_th[0].z), Math.abs(_th[1].z)); _tmp.scale(_v.set(a.w, 1, a.w * (1 + open * 1.25))); put(M.coat, i, _tmp);
    } else M.coat.setMatrixAt(i, ZERO);
    // head
    const nod = a.phones && ctx.beat !== undefined ? Math.max(0, Math.sin(ctx.beat * Math.PI * 2 + a.i)) * 0.09 : 0;
    _v.set(0, 0.565, 0.0).applyMatrix4(chestM); const nx = _v.x, ny = _v.y, nz = _v.z;
    put(M.neck, i, basis(nx, ny + 0.02, nz, 0.12 + a.lookPitch * 0.4, a.lookYaw * 0.5, 0, _tmp));
    const headM = basis(nx + Math.sin(a.lookYaw) * 0.012, ny + 0.135, nz + 0.018 + a.lookPitch * 0.05, F[C.head + 1] * 0.7 + a.lookPitch + nod, F[C.head] * 0.7 + a.lookYaw, F[C.head + 2] * 0.8, _head);
    put(M.head, i, headM);
    for (let k = 0; k < 4; k++) { if (k === a.hair) put(M['hair' + k], i, headM); else M['hair' + k].setMatrixAt(i, ZERO); }
    if (a.phones) put(M.phones, i, headM); else M.phones.setMatrixAt(i, ZERO);
    // arms: recorded swing, or holding an umbrella (right) or a phone (left)
    for (let k = 0; k < 2; k++) {
      const o = C.side[k], sgn = k ? -1 : 1, U = _ua, E = _fa;
      dir(F, o + C.uArm, sgn * 0.09, U); dir(F, o + C.fArm, sgn * 0.05, E);
      const hold = k ? a.holdW : a.phoneW;
      if (hold > 0.001) {
        const give = 0.22; // a held arm still moves a little with the body
        if (k) { U.lerp(_v.set(-0.2 + U.x * give, -0.93, 0.3 + U.z * give), hold).normalize(); E.lerp(_v.set(0.2, 0.62, 0.76 + E.z * give * 0.5), hold).normalize(); }
        else { U.lerp(_v.set(0.14, -0.92, 0.32 + U.z * give), hold).normalize(); E.lerp(_v.set(-0.42, 0.5, 0.74), hold).normalize(); }
      }
      _v.set(sgn * 0.182 * a.w, 0.462, 0).applyMatrix4(chestM); const sx = _v.x, sy = _v.y, sz = _v.z;
      put(M.uArm, i * 2 + k, aim(sx, sy, sz, U, _tmp));
      const ex = sx + U.x * 0.3, ey = sy + U.y * 0.3, ez = sz + U.z * 0.3;
      aim(ex, ey, ez, E, _tmp); put(M.fArm, i * 2 + k, _tmp); put(M.hand, i * 2 + k, _tmp);
      const gx = ex + E.x * 0.32, gy = ey + E.y * 0.32, gz = ez + E.z * 0.32; // what the hand holds
      if (!k) { if (a.phoneW > 0.5) put(M.phone, i, basis(gx - 0.02, gy + 0.05, gz + 0.02, -0.7, Math.PI + 0.25, 0, _tmp)); else M.phone.setMatrixAt(i, ZERO); continue; }
      if (umbOpen && a.holdW > 0.4) {
        // the canopy has weight: it trails the hand and rights itself
        const tx = -0.24 - a.umbTilt * 0.3 + (gz - 0.3) * 0.5 - a.gs * -0.03, tz = -0.13 + (gx + 0.12) * 0.5 + turn * 0.03, gust = Math.sin(t * 1.3 + a.i) * 0.02 + Math.sin(t * 3.1 + a.i * 2.3) * 0.008;
        a.umVX += ((tx + gust - a.umX) * 70 - a.umVX * 9) * step; a.umVZ += ((tz - gust - a.umZ) * 70 - a.umVZ * 9) * step; a.umX += a.umVX * step; a.umZ += a.umVZ * step;
        const grow = Math.min(1, (a.holdW - 0.4) / 0.5);
        const um = basis(gx, gy - 0.05, gz, a.umX, 0, a.umZ, _umb); put(M.shaft, i, um);
        _tmp.makeTranslation(0, 0.7, 0); _tmp2.multiplyMatrices(um, _tmp); _tmp2.scale(_v.set(0.25 + 0.75 * grow, 1.25 - 0.25 * grow, 0.25 + 0.75 * grow)); put(M.umb, i, _tmp2);
        M.folded.setMatrixAt(i, ZERO);
      } else {
        a.umX = -0.2; a.umZ = -0.1; M.umb.setMatrixAt(i, ZERO); M.shaft.setMatrixAt(i, ZERO);
        if (carry) put(M.folded, i, basis(gx, gy, gz, 0.25 + E.z * 0.3, 0, 0, _tmp)); else M.folded.setMatrixAt(i, ZERO);
      }
    }
    if (a.bag) { _v.set(0.192 * a.w, 0.5, -0.02).applyMatrix4(chestM); put(M.bag, i, basis(_v.x, _v.y, _v.z, F[C.chest + 1] - a.swZ * 0.5, F[C.chest], 0.1 + a.swX * 0.4, _tmp)); } else M.bag.setMatrixAt(i, ZERO);
    // dogs (some walkers have two)
    const N = this.max;
    for (let d = 0; d < 2; d++) {
      const slot = i + d * N;
      if (a.dog && !leader && d < (a.dogs || 1)) {
        const dxs = Math.sin(a.yaw), dzs = Math.cos(a.yaw);
        const rx = dzs, rz = -dxs; // right of facing
        const side = d === 0 ? 0.45 : -0.15, ahead = d === 0 ? 0.9 : 1.35;
        const ddx = x + dxs * ahead + rx * side, ddz = z + dzs * ahead + rz * side;
        const dph = ph * 1.9 + d * 1.3;
        const dRoot = local(ddx, a.y + 0.295 * (d ? 0.8 : 1) + (walking ? Math.abs(Math.sin(dph)) * 0.02 : 0), ddz, 0, a.yaw - Math.PI / 2 + (d ? Math.sin(t * 0.7 + i) * 0.25 : 0), 0, d ? 0.8 : 1, new THREE.Matrix4());
        M.dogBody.setMatrixAt(slot, dRoot);
        M.dogHead.setMatrixAt(slot, new THREE.Matrix4().multiplyMatrices(dRoot, local(0.33, 0.17, 0, 0, 0, Math.sin(t * 2 + i + d) * 0.1, 1, _tmp)));
        M.dogTail.setMatrixAt(slot, new THREE.Matrix4().multiplyMatrices(dRoot, local(-0.26, 0.04, 0, Math.sin(t * 9 + i + d * 2) * 0.5, 0, -0.9, 1, _tmp)));
        const legs = [[0.17, 0.06, 0], [0.17, -0.06, Math.PI], [-0.19, 0.06, Math.PI], [-0.19, -0.06, 0]];
        legs.forEach(([lx, lz, o], k) => {
          const sw = walking ? Math.sin(dph + o) * 0.42 : 0;
          M.dogLeg.setMatrixAt(slot * 4 + k, new THREE.Matrix4().multiplyMatrices(dRoot, local(lx, -0.06, lz, 0, 0, sw, 1, _tmp)));
        });
        // leash from left hand to collar
        const arr = this.leashGeo.attributes.position.array;
        const lh = new THREE.Vector3().setFromMatrixPosition(_m.multiplyMatrices(_root, local(0.25, 0.75, 0.15, 0, 0, 0, 1, _tmp)));
        const col = new THREE.Vector3().setFromMatrixPosition(new THREE.Matrix4().multiplyMatrices(dRoot, local(0.24, 0.08, 0, 0, 0, 0, 1, _tmp)));
        arr.set([lh.x, lh.y, lh.z, col.x, col.y, col.z], slot * 6);
      } else {
        M.dogBody.setMatrixAt(slot, ZERO); M.dogHead.setMatrixAt(slot, ZERO); M.dogTail.setMatrixAt(slot, ZERO);
        for (let k = 0; k < 4; k++) M.dogLeg.setMatrixAt(slot * 4 + k, ZERO);
        const arr = this.leashGeo.attributes.position.array; if (arr[slot * 6 + 1] !== 0) arr.fill(0, slot * 6, slot * 6 + 6);
      }
    }
  }
  /** People currently on (or waiting at) a crosswalk — turning cars yield to them. */
  crossing() {
    const out = this._cross || (this._cross = []);
    out.length = 0;
    for (const a of this.agents) if (a.alive && (a.edge?.kind === 'cross' || a.mode === 'wait')) out.push(a);
    return out;
  }
  /** People near a point (for the stroll and audio). */
  countNear(x, z, r) { let n = 0; for (const a of this.agents) if (a.alive && Math.abs(a.x - x) < r && Math.abs(a.z - z) < r) n++; return n; }
  blockedAhead(x, z, dx, dz, dist = 1.6) {
    for (const a of this.agents) {
      if (!a.alive) continue;
      const ox = a.x - x, oz = a.z - z;
      const ahead = ox * dx + oz * dz;
      if (ahead > 0.2 && ahead < dist && Math.abs(ox * -dz + oz * dx) < 0.55) return true;
    }
    return false;
  }
  setVisible(v) { this.group.visible = v; }
  dispose() { this.scene.remove(this.group); for (const k in this.M) { this.M[k].geometry.dispose(); this.M[k].dispose(); } this.mat.dispose(); this.screenMat.dispose(); this.umbMat.dispose(); this.skinMat.dispose(); }
}
