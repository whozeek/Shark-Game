# Procedural soundtrack for "Porch Light": rain, drips, thunder, chimes, creaks, felt piano.
import json, sys
import numpy as np
import scipy.signal as ss
from scipy.io import wavfile

SR = 48000
tl = json.load(open(sys.argv[1] if len(sys.argv) > 1 else 'timeline.json'))
DUR = float(tl['DUR'])
N = int(SR * DUR)
T = np.arange(N) / SR
rng = np.random.default_rng(20261126)

# ---------- exact port of the visual noise (lib.js) so audio follows the same wind ----------
def hashi(n):
    n &= 0xFFFFFFFF
    n = ((n ^ (n >> 16)) * 0x7feb352d) & 0xFFFFFFFF
    n = ((n ^ (n >> 15)) * 0x846ca68b) & 0xFFFFFFFF
    return n ^ (n >> 16)
def h2(a, b): return hashi((a & 0xFFFFFFFF) ^ hashi(b + 0x9e3779b9)) / 4294967296.0
def n1(x, seed):
    i = int(np.floor(x)); f = x - i; u = f * f * (3 - 2 * f)
    return (h2(i, seed) + (h2(i + 1, seed) - h2(i, seed)) * u) * 2 - 1
def fbm1(x, seed, octs=3):
    a, amp, fr, norm = 0.0, 0.5, 1.0, 0.0
    for i in range(octs):
        a += amp * n1(x * fr, seed + i * 17); norm += amp; amp *= 0.5; fr *= 2.07
    return a / norm
ctl_t = np.arange(0, DUR + 0.02, 0.01)
gust_c = np.clip(np.array([0.5 + 0.7 * fbm1(x * 0.18, 71, 3) for x in ctl_t]), 0, 1)
GUST = np.interp(T, ctl_t, gust_c)

def sos(kind, f, order=2):
    return ss.butter(order, f, btype=kind, fs=SR, output='sos')
def bp(x, lo, hi, o=2): return ss.sosfilt(sos('band', [lo, hi], o), x)
def lp(x, f, o=2): return ss.sosfilt(sos('low', f, o), x)
def hp(x, f, o=2): return ss.sosfilt(sos('high', f, o), x)
def env_interp(points):
    pts = np.array(points, dtype=float)
    return np.interp(T, pts[:, 0], pts[:, 1])
def add_at(buf, t0, sig, gain=1.0):
    i0 = int(t0 * SR)
    if i0 >= buf.shape[-1] or i0 + sig.shape[-1] <= 0: return
    s0 = max(0, -i0); i0 = max(0, i0)
    n = min(sig.shape[-1] - s0, buf.shape[-1] - i0)
    buf[..., i0:i0 + n] += gain * sig[..., s0:s0 + n]
def pan(sig, p):  # p in [-1,1]
    a = (p + 1) * np.pi / 4
    return np.stack([sig * np.cos(a), sig * np.sin(a)])

# ---------- camera-driven mix ----------
cams = np.array([[c[0], c[1], c[2], c[3]] for c in tl['cams']])
shot_ids = [c[4] for c in tl['cams']]
cz = np.interp(T, cams[:, 0], cams[:, 3])
cx = np.interp(T, cams[:, 0], cams[:, 1])
close = np.clip((cz + 16) / 28.0, 0, 1)        # 0 wide .. 1 at porch
def shot_mask(sid, ramp=0.05):
    m = np.zeros(N)
    for s in tl['SHOTS']:
        if s['id'] == sid: m[(T >= s['t0']) & (T < s['t1'])] = 1
    return lp(m, 8, 1)
mC = shot_mask('C'); mD = shot_mask('D'); mB = shot_mask('B')

out = np.zeros((2, N))

# ---------- rain bed ----------
print('rain bed')
w = rng.standard_normal((2, N))
w[1] = 0.55 * w[0] + 0.835 * w[1]   # partial correlation for width
hiss = bp(w, 2200, 11000) * 0.32 + bp(w, 500, 2200) * 0.30 + bp(w, 120, 500) * 0.22
gmod = 0.75 + 0.45 * GUST
out += hiss * gmod * 0.13
# patter: dense tiny impacts
def impacts(rate, lo, hi, klen, gain, amp_shape=1.0):
    imp = np.zeros((2, N))
    for ch in range(2):
        mask = rng.random(N) < rate / SR
        idx = np.nonzero(mask)[0]
        imp[ch, idx] = rng.exponential(1.0, len(idx)) ** amp_shape * rng.choice([-1, 1], len(idx))
    k = rng.standard_normal(klen) * np.exp(-np.arange(klen) / (klen / 5))
    sig = ss.fftconvolve(imp, k[None, :], axes=1)[:, :N]
    return bp(sig, lo, hi) * gain
out += impacts(2600, 1800, 9000, 96, 0.05, 1.3) * gmod
roof = impacts(900, 600, 3200, 160, 0.06, 1.2)
out += roof * (0.25 + 0.75 * close ** 1.5) * gmod
# heavier near plops (drops on leaves/ground near camera)
def droplet(f0, ratio, sweep, dec, n=None):
    n = n or int(SR * (dec * 6 + 0.01))
    t = np.arange(n) / SR
    f = f0 * (1 + (ratio - 1) * (1 - np.exp(-t / sweep)))
    ph = 2 * np.pi * np.cumsum(f) / SR
    e = np.exp(-t / dec) * (1 - np.exp(-t / 0.0006))
    return np.sin(ph) * e
for i in range(int(DUR * 22)):
    t0 = rng.uniform(0, DUR)
    s = droplet(rng.uniform(1200, 3800), rng.uniform(1.3, 2.0), rng.uniform(0.003, 0.012), rng.uniform(0.004, 0.012))
    add_at(out, t0, pan(s, rng.uniform(-0.9, 0.9)), rng.uniform(0.004, 0.02))

# ---------- drips off the roof edge / into puddles ----------
print('drips')
lvl_drip = 0.15 + 0.85 * close ** 2.2 + 0.6 * mC
for i in range(int(DUR * 16)):
    t0 = rng.uniform(0, DUR)
    i0 = min(N - 1, int(t0 * SR))
    g = lvl_drip[i0]
    if rng.random() < 0.5:   # plink into puddle
        f0 = rng.uniform(500, 1500) if mC[i0] > 0.5 else rng.uniform(700, 2200)
        s = droplet(f0, rng.uniform(1.6, 2.4), rng.uniform(0.004, 0.012), rng.uniform(0.012, 0.035))
        s += bp(rng.standard_normal(len(s)), 1500, 6000) * np.exp(-np.arange(len(s)) / (SR * 0.002)) * 0.4
        gain = rng.uniform(0.006, 0.028) * g
    else:                    # splat on wood step / leaves
        n = int(SR * 0.05); tt = np.arange(n) / SR
        s = bp(rng.standard_normal(n), 400, 3500) * np.exp(-tt / 0.008) + 0.5 * np.sin(2 * np.pi * rng.uniform(600, 900) * tt) * np.exp(-tt / 0.012)
        gain = rng.uniform(0.004, 0.016) * g
    add_at(out, t0, pan(s, np.clip(rng.normal(0, 0.45), -1, 1)), gain)

# ---------- wind ----------
print('wind')
bn = np.cumsum(rng.standard_normal((2, N)), axis=1); bn = hp(bn, 20, 1)
wind = bp(bn, 60, 420) * 1.0
wind /= np.max(np.abs(wind)) + 1e-9
out += wind * (0.02 + 0.05 * GUST ** 2) * (1 - 0.5 * close)

# ---------- thunder ----------
print('thunder')
def thunder(dur, strength, close_strike, side):
    n = int(SR * dur); t = np.arange(n) / SR
    b = np.cumsum(rng.standard_normal(n)); b = hp(b, 12, 1)
    rum = lp(b, 160 if not close_strike else 260, 2)
    rum /= np.max(np.abs(rum)) + 1e-9
    env = np.zeros(n)
    nb = 7 if close_strike else 5
    for k in range(nb):
        t0 = rng.uniform(0, dur * 0.45) if k else 0.0
        a = rng.uniform(0.4, 1.0) * (1.0 if k == 0 else 0.8)
        tau = rng.uniform(0.6, 1.8)
        att = 0.02 if close_strike and k == 0 else rng.uniform(0.15, 0.45)
        e = np.where(t >= t0, (1 - np.exp(-(t - t0) / att)) * np.exp(-(t - t0) / tau), 0)
        env += a * e
    env /= env.max()
    sig = rum * env * (1.0 - np.clip((t - (dur - 1.0)) / 1.0, 0, 1))
    sub_ = lp(b, 55, 2); sub_ /= np.max(np.abs(sub_)) + 1e-9
    sig += 0.6 * sub_ * env
    if close_strike:
        crack = hp(rng.standard_normal(n), 900, 2) * np.exp(-t / 0.035) * (1 - np.exp(-t / 0.001))
        rip = bp(rng.standard_normal(n), 250, 2500) * np.exp(-t / 0.35)
        sig = sig + crack * 0.55 + rip * 0.35
    sig *= strength
    L = sig * (0.5 + 0.35 * -side); R = sig * (0.5 + 0.35 * side)
    # slight stereo decorrelation
    R = np.roll(R, int(SR * 0.004))
    return np.stack([L, R])
for ev, sx in zip(tl['LIGHTNING'], [0.23, 0.78, 0.4, 0.6, 0.3, 0.7]):
    closeS = ev['delay'] < 0.6
    dur = 7.5 if closeS else 6.0
    g = 3.4 if closeS else 0.72 * ev['strength'] ** 0.7 + 0.18
    add_at(out, ev['t'] + ev['delay'], thunder(dur, g, closeS, (sx - 0.5) * 2))
# rolling distant thunder after the fade (tail into black)
add_at(out, 74.4, thunder(3.6, 0.7, False, -0.2))

# ---------- lamp power flicker buzz ----------
t0 = 34.62; n = int(SR * 0.95); tt = np.arange(n) / SR
gate = np.repeat([0.25, 0.9, 0.15, 0.6, 1.0, 0.4, 0.95, 0.7, 1, 0.85, 1, 0.92, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1], int(SR / 24))[:n]
gate = np.pad(gate, (0, max(0, n - len(gate))), constant_values=1)[:n]
buzz = np.sign(np.sin(2 * np.pi * 120 * tt)) * 0.3 + np.sin(2 * np.pi * 240 * tt) * 0.3
buzz = bp(buzz, 100, 3000) * np.abs(np.diff(np.concatenate([[1], gate]))) * 0 + bp(buzz, 100, 2500) * (1 - gate) * 0.6
crk = (rng.random(n) < 0.004) * rng.standard_normal(n); crk = bp(crk, 1500, 8000) * (1 - gate)
add_at(out, t0, pan(buzz * 0.05 + crk * 0.25, 0.1), 0.6)

# ---------- wind chimes ----------
print('chimes')
chime_f = [932.33, 1046.5, 1244.5, 1396.9, 1568.0]  # Bb5 C6 Eb6 F6 G6
def chime(f, v):
    n = int(SR * 4.0); t = np.arange(n) / SR
    s = np.zeros(n)
    for r, a, d in [(1, 1, 3.2), (2.76, 0.55, 1.6), (5.40, 0.3, 0.8), (8.93, 0.18, 0.35)]:
        s += a * np.sin(2 * np.pi * f * r * t + rng.uniform(0, 6)) * np.exp(-t / d)
    s *= (1 - np.exp(-t / 0.0015))
    return s * v
tt = 0.0
while tt < DUR:
    rate = 0.08 + 2.2 * max(0.0, GUST[min(N - 1, int(tt * SR))] - 0.5) ** 2
    tt += rng.exponential(1 / rate)
    if tt >= DUR: break
    i0 = min(N - 1, int(tt * SR))
    lvl = 0.016 * (1.0 - 0.6 * mD[i0])
    add_at(out, tt, pan(chime(rng.choice(chime_f), rng.uniform(0.4, 1.0)), -0.65), lvl)

# ---------- rocking chair creaks ----------
print('creaks')
def creak(dur, v):
    n = int(SR * dur); t = np.arange(n) / SR
    imp = np.zeros(n)
    pos = 0.0
    while pos < dur:
        f = 140 + 120 * np.sin(np.pi * pos / dur) + rng.normal(0, 18)
        pos += 1 / max(60, f)
        if pos < dur: imp[int(pos * SR)] = rng.uniform(0.6, 1.0)
    s = bp(imp, 300, 420, 2) * 1.0 + bp(imp, 850, 1000, 2) * 0.7 + bp(imp, 1700, 2000, 2) * 0.4
    e = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 1.5
    return s * e * v
k = 0
while True:
    tk = 3.9 * (0.25 + 0.5 * k) + rng.normal(0, 0.05); k += 1
    if tk > DUR: break
    if rng.random() < 0.35: continue
    i0 = min(N - 1, int(tk * SR))
    lvl = (0.02 + 0.08 * close[i0] ** 3) * (1 + 0.5 * mD[i0])
    add_at(out, tk - 0.1, pan(creak(rng.uniform(0.18, 0.32), 1.0), 0.35 if mD[i0] > 0.5 else 0.15), lvl * 0.5)

# ---------- contented exhale ----------
for e in tl['EVENTS']['exhale']:
    n = int(SR * 1.8); tt = np.arange(n) / SR
    br = bp(rng.standard_normal(n), 350, 2200) * (1 - np.exp(-tt / 0.15)) * np.exp(-tt / 0.6)
    add_at(out, e['t'], pan(br, 0.3), 0.012)

# ---------- felt piano score ----------
print('piano')
def mtof(m): return 440.0 * 2 ** ((m - 69) / 12)
def piano_note(m, v, dur):
    f = mtof(m)
    rel = 0.35
    n = int(SR * (dur + rel + 0.05)); t = np.arange(n) / SR
    s = np.zeros(n)
    B = 0.00035
    T0 = 9.0 * (f / 261.6) ** -0.65
    for p in range(1, 11):
        fp = f * p * np.sqrt(1 + B * p * p)
        if fp > 9000: break
        a = (1 / p ** 1.15) * np.exp(-(p - 1) * (0.55 - 0.4 * v))
        t1 = T0 * 0.18 / (1 + 0.4 * p); t2 = T0 / (1 + 0.35 * p)
        e = 0.65 * np.exp(-t / t1) + 0.35 * np.exp(-t / t2)
        for det in (-0.9, 0.9):
            s += a * e * np.sin(2 * np.pi * fp * (1 + det * 0.0006 / p ** 0.2) * t + rng.uniform(0, 6.28)) * 0.5
    # hammer thump
    s += lp(rng.standard_normal(n), 1800) * np.exp(-t / 0.006) * 0.08 * v
    # damper release
    rel_env = np.clip(1 - (t - dur) / rel, 0, 1)
    s *= rel_env * (1 - np.exp(-t / 0.0025))
    return s * v
BPM = 64; beat = 60 / BPM; bar = 4 * beat; start = 12.6
CH = {
    'Ebmaj9': ([39, 46], [55, 62, 65, 70]), 'Cm7': ([36, 43], [63, 67, 70, 74]), 'Abmaj7': ([44, 51], [60, 63, 67, 72]),
    'Bbsus': ([46, 53], [63, 65, 70, 72]), 'Bb': ([46, 53], [62, 65, 70, 74]), 'Gm7': ([43, 50], [62, 65, 70, 74]),
    'Eb/G': ([43, 51], [58, 62, 67, 70]), 'Fm7': ([41, 48], [56, 63, 68, 72]), 'Bb7sus': ([46, 53], [56, 63, 65, 70]),
    'Cm9': ([36, 43], [63, 67, 70, 74]), 'Abmaj9': ([44, 51], [55, 60, 63, 70]), 'Ebadd9': ([39, 46], [55, 63, 67, 70, 77]),
}
prog = ['Ebmaj9', 'Cm7', 'Abmaj7', 'Bbsus', 'Ebmaj9', 'Gm7', 'Abmaj7', 'Bbsus',
        'Cm9', 'Abmaj7', 'Eb/G', 'Fm7', 'Abmaj7', 'Bbsus', 'Cm7', 'Abmaj9']
melody = {
    4: [(0, 79, 1.5), (1.5, 77, 0.5), (2, 75, 2)], 5: [(0.5, 74, 1), (1.5, 77, 1), (2.5, 70, 1.5)],
    6: [(0, 72, 1), (1, 75, 1), (2, 79, 2)], 7: [(0, 77, 2), (2, 75, 1), (3, 74, 1)],
    8: [(0, 75, 1.5), (1.5, 74, 0.5), (2, 72, 2)], 9: [(0.5, 75, 1), (1.5, 72, 1), (2.5, 67, 1.5)],
    10: [(0, 70, 1), (1, 74, 1), (2, 75, 2)], 11: [(0, 72, 1), (1, 75, 1), (2, 77, 1), (3, 74, 1)],
    12: [(0, 75, 3)], 13: [(0, 74, 1), (1, 77, 2.5)], 14: [(0, 75, 1), (1, 67, 3)], 15: [(0, 70, 2), (2, 72, 2)],
}
mus = np.zeros(N)
def hum(): return rng.normal(0, 0.012)
for bi, name in enumerate(prog):
    b0 = start + bi * bar
    lh, rh = CH[name]
    soft = 0.75 if bi < 4 else (1.0 if bi < 12 else 0.85)
    mus_add = lambda t0, m, v, d: add_at(mus, t0 + hum(), piano_note(m, v * soft * rng.uniform(0.92, 1.05), d))
    mus_add(b0, lh[0], 0.55, bar * 0.98)
    mus_add(b0 + beat * 1.0, lh[1], 0.36, bar * 0.72)
    if name == 'Bbsus':
        mus_add(b0 + beat * 2.0, 46, 0.3, bar * 0.48)
    pattern = [0.5, 1.5, 2.0, 2.5, 3.5] if bi % 2 == 0 else [0.5, 1.0, 2.0, 3.0, 3.5]
    for j, bt in enumerate(pattern):
        note = rh[j % len(rh)]
        if name == 'Bbsus' and bt >= 2.0: note = CH['Bb'][1][j % 4]
        mus_add(b0 + bt * beat, note, 0.26 + 0.06 * (j == 0), bar - bt * beat)
    for (bt, m, d) in melody.get(bi, []):
        mus_add(b0 + bt * beat, m, 0.42, d * beat * 1.1)
# final chord
lh, rh = CH['Ebadd9']; b0 = start + 16 * bar
for m in lh: add_at(mus, b0 + hum(), piano_note(m, 0.5, 5.0))
for i, m in enumerate(rh): add_at(mus, b0 + 0.06 * i + hum(), piano_note(m, 0.32, 4.8))
mus = lp(mus, 3200, 2)   # felt-damped
mus /= np.max(np.abs(mus)) + 1e-9
# ducking under the close thunder and shaping
duck = env_interp([[0, 1], [34.55, 1], [34.75, 0.28], [36.2, 0.35], [37.8, 1], [DUR, 1]])
mus *= duck
# stereo piano: spread by pitch-ish via short delays
musS = np.stack([mus, np.roll(mus, int(SR * 0.0007))])
# reverb
print('reverb')
def ir(sec, decay, lpf):
    n = int(SR * sec); t = np.arange(n) / SR
    r = rng.standard_normal((2, n)) * np.exp(-t / decay)
    r = lp(r, lpf, 1)
    r[:, :int(SR * 0.018)] = 0
    return r / np.sqrt(np.sum(r ** 2) / 2)
IR_big = ir(3.6, 0.55, 5200)
wet = ss.fftconvolve(musS, IR_big, axes=1)[:, :N]
musS = musS * 0.72 + wet * 0.42
out += musS * 0.34

# small outdoor ambience on everything
IR_s = ir(0.7, 0.12, 6000)
out = out * 0.88 + ss.fftconvolve(out, IR_s, axes=1)[:, :N] * 0.12

# ---------- master ----------
fade = env_interp([[0, 0], [3.2, 1], [72.5, 1], [76.8, 0.35], [DUR, 0.0]])
# rain itself lingers a touch longer than picture; thunder tail survives fade
out *= fade
out = hp(out, 25, 2)
# loudness: put the rain bed at about -23 dBFS RMS
ref = out[:, int(5 * SR):int(8 * SR)]
out *= 10 ** (-23 / 20) / (np.sqrt(np.mean(ref ** 2)) + 1e-12)
# look-ahead peak limiter (ceiling -1 dBFS), 250 ms release
from scipy.ndimage import maximum_filter1d
a = np.max(np.abs(out), axis=0)
la = int(0.005 * SR)
pk = np.roll(maximum_filter1d(a, size=2 * la + 1), 0)
need = np.minimum(1.0, 0.89 / np.maximum(pk, 1e-12))
g = np.empty_like(need); cur = 1.0; k = 1 - np.exp(-1 / (0.25 * SR))
for i in range(len(need)):
    v = need[i]
    cur = v if v < cur else cur + (v - cur) * k
    g[i] = cur
out *= g
out = np.tanh(out * 1.05) / np.tanh(1.05) * 0.97
wavfile.write(sys.argv[2] if len(sys.argv) > 2 else 'audio.wav', SR, (out.T * 32767).astype(np.int16))
print('wrote audio', out.shape, 'rms', float(np.sqrt(np.mean(out ** 2))))
