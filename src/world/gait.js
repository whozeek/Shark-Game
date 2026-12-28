// Plays the recorded walks: picks a personal style, blends it towards a slower or brisker walk with
// speed and into a recorded idle when standing, and keeps the feet on the ground.
import { CH, SCALE, WALKS, IDLES } from './gaits.js';

const decode = (c) => {
  const raw = atob(c.d), out = new Float32Array(raw.length);
  for (let i = 0; i < raw.length; i++) { const b = raw.charCodeAt(i); out[i] = (b > 127 ? b - 256 : b) / SCALE[i % CH]; }
  return { ...c, d: out };
};
export const walks = WALKS.map(decode), idles = IDLES.map(decode);
export { CH };
export const SLOWEST = 0, BRISK = walks.length - 1;
/** Channel offsets. One side is 14 channels: thigh(3) shin(3) foot pitch+yaw(2) upper arm(3) forearm(3). */
export const C = { offX: 0, offZ: 1, hips: 2, chest: 5, head: 8, side: [11, 25], thigh: 0, shin: 3, foot: 6, uArm: 8, fArm: 11 };

/** Add clip pose at phase (0..1) into out, weighted. */
export function addPose(clip, phase, w, out) {
  const f = (phase - Math.floor(phase)) * clip.n, i = Math.floor(f) % clip.n, j = (i + 1) % clip.n, k = f - Math.floor(f), d = clip.d;
  const a = i * CH, b = j * CH, wa = w * (1 - k), wb = w * k;
  for (let c = 0; c < CH; c++) out[c] += d[a + c] * wa + d[b + c] * wb;
}

/** Which clips play at this speed: fills mix = { a, b, w, idle, stride }. */
export function blendFor(style, speed, mix) {
  const s = walks[style];
  let b = style, w = 0;
  if (speed > s.v && style !== BRISK) { b = BRISK; w = Math.min(1, (speed - s.v) / (walks[BRISK].v - s.v)); }
  else if (speed < s.v && style !== SLOWEST) { b = SLOWEST; w = Math.min(0.75, (s.v - speed) / Math.max(0.2, s.v) * 1.5); }
  mix.b = b; mix.w = w;
  mix.stride = s.stride + (walks[b].stride - s.stride) * w;
  const k = Math.max(0, Math.min(1, (speed - 0.06) / 0.5)); mix.idle = 1 - k * k * (3 - 2 * k);
  // short steps while starting and stopping; the legs swing less there, so the ground speed still matches
  mix.stride *= 0.35 + 0.65 * (1 - mix.idle);
  return mix;
}
