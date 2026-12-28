// Iron covers in the roadway. Some of them breathe steam, as they do in wet cities.

export function addStreetCovers(cb, def) {
  cb.vents = cb.vents || [];
  const hash = (a, b) => { const h = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return h - Math.floor(h); };
  const share = def.steam ?? 0.35, b = cb.col.bounds, dark = 0x2b2c2f;
  for (const L of cb.lanes) {
    if (!L.kinds.includes('car')) continue;
    const lo = Math.min(L.from, L.to), hi = Math.max(L.from, L.to);
    for (let p = lo + 20; p < hi - 10; p += 46) {
      const at = p + hash(p, L.fixed) * 24;
      if (L.stops.some((s) => Math.abs(s.c - at) < s.hw + 5)) continue;
      const x = L.axis === 'x' ? at : L.fixed + 0.4, z = L.axis === 'x' ? L.fixed + 0.4 : at;
      if (b && (x < b.minX || x > b.maxX || z < b.minZ || z > b.maxZ)) continue;
      const y = L.y + 0.012;
      cb.batch.prim('cyl', cb.mats.metal, x, y, z, 0.78, 0.02, 0.78, dark);
      cb.batch.prim('cyl', cb.mats.metal, x, y + 0.006, z, 0.6, 0.02, 0.6, 0x3a3b3e);
      for (let k = -2; k <= 2; k++) cb.batch.box(cb.mats.metal, x + k * 0.1, y + 0.012, z, 0.035, 0.016, 0.46 - Math.abs(k) * 0.08, dark);
      if (hash(at, L.fixed + 3) < share) cb.vents.push({ x, y, z, a: 0.6 + hash(z, x) * 0.5 });
    }
  }
}
