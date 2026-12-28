// The same noise the wet-ground shader uses, so people can see the puddles you see and step around them.
const fr = Math.fround, fract = (v) => fr(v - Math.floor(v));
function hash12(x, y) {
  let a = fract(fr(x * 0.1031)), b = fract(fr(y * 0.1031)), c = a;
  const d = fr(a * fr(b + 33.33) + b * fr(c + 33.33) + c * fr(a + 33.33));
  a = fr(a + d); b = fr(b + d); c = fr(c + d);
  return fract(fr(fr(a + b) * c));
}
function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g);
  const a = hash12(i, j), b = hash12(i + 1, j), c = hash12(i, j + 1), d = hash12(i + 1, j + 1);
  return (a + (b - a) * f) * (1 - g) + (c + (d - c) * f) * g;
}
function fbm(x, y) { let a = 0.5, s = 0; for (let i = 0; i < 4; i++) { s += a * noise(x, y); x = x * 2.03 + 17.1; y = y * 2.03 + 17.1; a *= 0.5; } return s; }
/** Is there standing water here? amount: the puddle setting times the surface's puddle scale. */
export function isPuddle(x, z, amount) {
  return fbm(x * 0.11 + 3, z * 0.11 + 3) * 0.7 + noise(x * 0.6, z * 0.6) * 0.3 > 0.78 - 0.4 * amount + 0.02;
}
