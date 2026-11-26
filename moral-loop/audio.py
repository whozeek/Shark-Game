#!/usr/bin/env python3
"""THE MORAL LOOP — score + sound design, fully synthesised (numpy/scipy).

Reads timing from timeline.js so picture and sound stay locked together.
Writes build/soundtrack.wav (48 kHz, 24-bit stereo).
"""
import json, os, re, sys
import numpy as np
from scipy import signal
from scipy.io import wavfile

HERE = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(HERE, 'timeline.js')).read()
src = re.sub(r'^\s*//.*$', '', src, flags=re.M)
TL = json.loads(src[src.index('{'):src.rindex('}') + 1])

SR = 48000
DUR = TL['duration']
N = int(SR * (DUR + 4))
BEAT = 60 / TL['bpm']
BAR = BEAT * 4
rng = np.random.default_rng(7)

music = np.zeros((2, N))
sfx = np.zeros((2, N))
verb_send = np.zeros((2, N))
duck_hits = []  # (time, depth, release)

def mf(m): return 440.0 * 2 ** ((m - 69) / 12)
def tt(n): return np.arange(n) / SR
def S(sec): return int(round(sec * SR))

def place(bus, sig, t0, gain=1.0, pan=0.0, verb=0.0):
    """mix mono or stereo signal into bus at time t0 with equal-power pan"""
    if sig.ndim == 1:
        l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
        sig = np.vstack([sig * l * 1.4142, sig * r * 1.4142])
    i0 = S(t0)
    if i0 < 0: sig = sig[:, -i0:]; i0 = 0
    n = min(sig.shape[1], N - i0)
    if n <= 0: return
    bus[:, i0:i0 + n] += sig[:, :n] * gain
    if verb: verb_send[:, i0:i0 + n] += sig[:, :n] * gain * verb

def sos_lp(fc, order=2): return signal.butter(order, min(fc, SR * 0.45), 'low', fs=SR, output='sos')
def sos_hp(fc, order=2): return signal.butter(order, fc, 'high', fs=SR, output='sos')
def sos_bp(lo, hi, order=2): return signal.butter(order, [lo, min(hi, SR * 0.45)], 'band', fs=SR, output='sos')
def lp(x, fc, o=2): return signal.sosfilt(sos_lp(fc, o), x)
def hp(x, fc, o=2): return signal.sosfilt(sos_hp(fc, o), x)
def bp(x, lo, hi, o=2): return signal.sosfilt(sos_bp(lo, hi, o), x)

def sweep_filter(x, fcs, kind='low', block=256, q=0.9):
    """time-varying filter: fcs is an array of cutoffs (one per sample); processed in blocks with state carry"""
    out = np.zeros_like(x); zi = None
    for i in range(0, len(x), block):
        fc = float(np.clip(fcs[min(i, len(fcs) - 1)], 30, SR * 0.45))
        if kind == 'band':
            b, a = signal.iirpeak(fc, q, fs=SR)
        else:
            b, a = signal.butter(2, fc, kind, fs=SR)
        if zi is None: zi = signal.lfilter_zi(b, a) * 0
        out[i:i + block], zi = signal.lfilter(b, a, x[i:i + block], zi=zi)
    return out

def adsr(n, a=0.01, d=0.1, s=0.8, r=0.2):
    e = np.ones(n) * s
    na, nd, nr = S(a), S(d), S(r)
    na = max(1, min(na, n)); e[:na] = np.linspace(0, 1, na)
    nd = max(0, min(nd, n - na)); e[na:na + nd] = np.linspace(1, s, nd) if nd else e[na:na + nd]
    nr = max(1, min(nr, n)); e[-nr:] *= np.linspace(1, 0, nr)
    return e

def saw_blep(f, n, phase0=0.0):
    t = tt(n); ph = (phase0 + f * t) % 1.0; dt = f / SR
    y = 2 * ph - 1
    m = ph < dt; x = ph[m] / dt; y[m] -= x + x - x * x - 1
    m = ph > 1 - dt; x = (ph[m] - 1) / dt; y[m] -= x * x + x + x + 1
    return y

def noise(n): return rng.standard_normal(n)

# ── instruments ──────────────────────────────────────────────────────────────
def pad(notes, dur, cut=1800, att=0.6, rel=1.2, det=10, voices=3, gain=1.0, cut_end=None):
    n = S(dur + rel); out = np.zeros((2, n))
    for k, m in enumerate(notes):
        for v in range(voices):
            cents = (v - (voices - 1) / 2) * det + rng.uniform(-2, 2)
            f = mf(m) * 2 ** (cents / 1200)
            w = saw_blep(f, n, rng.random())
            pan = ((v / max(1, voices - 1)) * 2 - 1) * 0.7
            out[0] += w * np.cos((pan + 1) * np.pi / 4); out[1] += w * np.sin((pan + 1) * np.pi / 4)
    if cut_end is not None:
        fcs = np.geomspace(cut, cut_end, n)
        out = np.vstack([sweep_filter(out[0], fcs), sweep_filter(out[1], fcs)])
    else:
        out = signal.sosfilt(sos_lp(cut, 4), out, axis=1)
    env = adsr(n, att, 0.5, 0.85, rel)
    return out * env * gain / (len(notes) * voices) * 2.2

def pluck(m, dur=0.6, bright=1.0, decay=3.5):
    n = S(dur); t = tt(n); f = mf(m); y = np.zeros(n)
    for h in range(1, 14):
        if f * h > 16000: break
        y += np.sin(2 * np.pi * f * h * t + h * 0.3) / h ** (1.3 / bright) * np.exp(-t * (decay + h * 1.6 / bright))
    y[:S(0.003)] *= np.linspace(0, 1, S(0.003))
    return y * 0.5

def piano(m, dur=2.5, vel=1.0):
    n = S(dur); t = tt(n); f = mf(m); y = np.zeros(n)
    for detune in (-0.6, 0.6):
        ff = f * 2 ** (detune / 1200)
        for h in range(1, 10):
            fh = ff * h * np.sqrt(1 + 0.0004 * h * h)
            if fh > 14000: break
            y += np.sin(2 * np.pi * fh * t) * (vel ** (h * 0.3)) / h ** 1.1 * np.exp(-t * (0.9 + h * 0.55))
    ham = lp(noise(S(0.02)), 3000) * np.linspace(1, 0, S(0.02)) * 0.05
    y[:len(ham)] += ham
    y[:S(0.004)] *= np.linspace(0, 1, S(0.004))
    y *= np.minimum(1, np.linspace(dur * 6, 0, n))
    return y * 0.22 * vel

def bell(m, dur=3.0, gain=1.0):
    n = S(dur); t = tt(n); f = mf(m); y = np.zeros(n)
    for ratio, amp, dec in [(1, 1, 1.2), (2.01, .45, 2.0), (2.76, .35, 2.8), (4.07, .2, 3.8), (5.4, .12, 5.5), (8.93, .06, 8)]:
        if f * ratio < 18000: y += amp * np.sin(2 * np.pi * f * ratio * t) * np.exp(-t * dec)
    y[:S(0.002)] *= np.linspace(0, 1, S(0.002))
    return y * 0.18 * gain

def sine_tone(m, dur, att=0.05, rel=0.3, gain=1.0):
    n = S(dur); return np.sin(2 * np.pi * mf(m) * tt(n)) * adsr(n, att, 0.1, 1, rel) * gain

def kick(gain=1.0, f0=130, f1=42, dec=0.45):
    n = S(0.7); t = tt(n)
    ph = 2 * np.pi * np.cumsum(f1 + (f0 - f1) * np.exp(-t * 28)) / SR
    y = np.sin(ph) * np.exp(-t / dec * 3)
    y[:S(0.004)] += noise(S(0.004)) * 0.3
    return np.tanh(y * 1.5) * gain * 0.8

def hat(gain=1.0, dec=0.05):
    n = S(0.15); y = hp(noise(n), 7000) * np.exp(-tt(n) / dec)
    return y * gain * 0.12

def clap(gain=1.0):
    n = S(0.4); y = np.zeros(n)
    for k, d in enumerate([0, 0.011, 0.022, 0.034]):
        seg = bp(noise(S(0.4 - d)), 900, 2600) * np.exp(-tt(S(0.4 - d)) * (60 if k < 3 else 14))
        y[S(d):] += seg
    return y * gain * 0.35

def tom(m=40, gain=1.0):
    n = S(0.9); t = tt(n); f = mf(m)
    ph = 2 * np.pi * np.cumsum(f * (1 + 0.6 * np.exp(-t * 18))) / SR
    return np.tanh(np.sin(ph) * np.exp(-t * 4.5) * 1.8) * gain * 0.6

def bassnote(m, dur, cut=600, drive=1.0, gain=1.0, att=0.005, rel=0.08):
    n = S(dur); y = saw_blep(mf(m), n) * 0.6 + np.sin(2 * np.pi * mf(m) * tt(n)) * 0.7
    y = lp(y, cut, 2)
    if drive > 1: y = np.tanh(y * drive) / np.tanh(drive)
    return y * adsr(n, att, 0.12, 0.7, rel) * gain * 0.55

# ── reverb ───────────────────────────────────────────────────────────────────
def make_ir(sec=3.4):
    n = S(sec); t = tt(n); ir = np.zeros((2, n))
    for c in range(2):
        x = noise(n)
        bright = lp(x, 7000) * np.exp(-t * 3.2)
        dark = lp(x, 1800) * np.exp(-t * 1.5)
        ir[c] = bright * 0.5 + dark
        for k in range(18):  # early reflections
            d = S(0.008 + rng.random() * 0.07)
            ir[c, d] += (rng.random() - .5) * 1.6 * np.exp(-d / SR * 30)
    ir[:, :S(0.012)] *= np.linspace(0, 1, S(0.012))
    return ir / np.sqrt(np.sum(ir ** 2, axis=1, keepdims=True)) * 0.9

def delay(x, sec=BEAT * 0.75, fb=0.38, taps=4):
    """ping-pong delay (mono in → stereo out)"""
    out = np.zeros((2, len(x) + S(sec) * taps))
    out[:, :len(x)] += x
    for k in range(1, taps + 1):
        d = S(sec) * k; ch = k % 2
        out[ch, d:d + len(x)] += lp(x, 4500) * fb ** k
    return out

# ═════════════════════════════════════════════════════════════════════════════
#  SCORE
# ═════════════════════════════════════════════════════════════════════════════
def arp(start, chords, step=BEAT / 2, gain=0.5, octave=12, pattern=(0, 1, 2, 3, 2, 1, 3, 2), bright=1.0, pan_sp=0.5, verb=0.3, bars=1):
    for i, ch in enumerate(chords):
        up = sorted(ch[1:])
        nsteps = int(round(BAR * bars / step))
        for k in range(nsteps):
            m = up[pattern[k % len(pattern)] % len(up)] + octave
            pan = np.sin(k * 0.9) * pan_sp
            place(music, delay(pluck(m, 0.7, bright)), start + i * BAR * bars + k * step, gain=gain * (1.0 if k % 2 == 0 else 0.7), pan=pan, verb=verb)

def drums(start, bars, kick_beats=(0, 2), hat_div=2, hat_gain=0.5, clap_beats=(), kick_gain=1.0, tom_hits=()):
    for b in range(bars):
        t0 = start + b * BAR
        for kb in kick_beats: place(music, kick(kick_gain), t0 + kb * BEAT, verb=0.05)
        for cb in clap_beats: place(music, clap(0.8), t0 + cb * BEAT, pan=0.1, verb=0.4)
        if hat_div:
            for h in range(4 * hat_div):
                if h % hat_div == 0 and hat_div > 1: continue
                place(music, hat(hat_gain * (0.6 + 0.4 * ((h % 2) == 1))), t0 + h * BEAT / hat_div, pan=0.35 * np.sin(h), verb=0.1)
        for (tb, m) in tom_hits: place(music, tom(m), t0 + tb * BEAT, verb=0.3)

def bassline(start, roots, bars=1, step=BEAT / 2, cut=500, drive=1.0, gain=1.0, pattern=None, length=None):
    for i, r in enumerate(roots):
        nsteps = int(round(BAR * bars / step))
        for k in range(nsteps):
            if pattern and not pattern[k % len(pattern)]: continue
            place(music, bassnote(r, length or step * 0.9, cut, drive, gain * (1 if k % 2 == 0 else 0.8)), start + i * BAR * bars + k * step)

def melody(start, notes, inst='piano', gain=1.0, verb=0.4, pan=0.0):
    for (t, m, *d) in notes:
        dur = d[0] if d else 2.5
        y = piano(m, dur) if inst == 'piano' else bell(m, dur) if inst == 'bell' else pluck(m, dur)
        place(music, delay(y, fb=0.25, taps=3) if inst != 'piano' else y, start + t, gain=gain, pan=pan, verb=verb)

sc = TL['scenes']
# chords (MIDI)
Dm9 = [38, 50, 57, 60, 64, 65]; Bbmaj7 = [34, 46, 53, 57, 62, 65]; FA = [45, 53, 57, 60, 65]
Gm7 = [43, 50, 55, 58, 62]; Csus = [36, 48, 55, 60, 62, 67]; Cmaj = [36, 48, 55, 60, 64, 67]
Bb = [34, 46, 53, 58, 62, 65]; F = [41, 53, 57, 60, 65, 69]; Dm = [38, 50, 57, 62, 65, 69]
Eb = [39, 51, 55, 58, 63]; A7 = [45, 52, 57, 61, 64]; CE = [40, 52, 55, 60, 64, 67]; Dm7 = [38, 50, 57, 60, 65]

# 0 · open — near silence, a low hum that breathes in
place(music, sine_tone(26, 4.4, att=1.5, rel=1.2, gain=0.12) + sine_tone(38, 4.4, att=2.0, rel=1.2, gain=0.05), 0.3)

# 1 · title
t0 = sc['title'][0]
place(music, pad([38, 50, 57, 64, 65, 69, 72], 4.4, cut=900, att=0.04, rel=1.4, cut_end=3800, det=12), t0, gain=1.25, verb=0.45)
place(music, sine_tone(26, 3.5, att=0.01, rel=2.5, gain=0.5), t0)
melody(t0, [(0.6, 74, 3), (1.2, 69, 3), (1.8, 77, 3), (2.4, 76, 3), (3.6, 72, 3.5)], inst='bell', gain=0.9, verb=0.6)

# 2 · triangle — warm, nostalgic
t0 = sc['triangle'][0]
chs = [Bbmaj7, FA, Gm7, Dm9, Csus]
for i, ch in enumerate(chs): place(music, pad(ch, BAR, cut=1500, att=0.4, rel=0.9), t0 + i * BAR, gain=0.9, verb=0.4)
arp(t0 + BAR, chs[1:], gain=0.32, bright=0.9)
bassline(t0, [46, 45, 43, 38, 36], step=BEAT, cut=380, gain=0.7)
drums(t0 + BAR, 4, kick_beats=(0, 2), hat_div=2, hat_gain=0.35, kick_gain=0.55)
melody(t0, [(0, 74), (0.9, 72, 1), (1.2, 74), (1.8, 77),
            (2.4, 72), (3.0, 69), (3.6, 72), (4.2, 76),
            (4.8, 74), (5.4, 70), (6.0, 67), (6.6, 70),
            (7.2, 69), (7.8, 72), (8.4, 76), (9.0, 74),
            (9.6, 72, 3.5), (10.8, 67), (11.4, 76, 3)], gain=0.75, verb=0.45)

# 3 · confession — the floor drops away
t0 = sc['confess'][0]
place(music, pad([38, 45, 50, 53], 6.6, cut=520, att=0.8, rel=1.4, det=14), t0, gain=0.9, verb=0.4)
place(music, sine_tone(81, 6.4, att=2.5, rel=1.5, gain=0.018) * (1 + 0.5 * np.sin(2 * np.pi * 5.5 * tt(S(6.4)))), t0, verb=0.6)
melody(t0, [(0.0, 62, 3.5), (2.4, 60, 3.5), (4.8, 58, 3.5)], gain=0.55, verb=0.55)

# 4 · after the bomb — dissonant drone
t0 = 31.2
place(music, pad([38, 39, 45, 50], 7.0, cut=1400, att=0.02, rel=1.0, det=18, cut_end=380), t0, gain=1.25, verb=0.35)
place(music, sine_tone(26, 7.0, att=0.01, rel=1.5, gain=0.35) * (0.75 + 0.25 * np.sin(2 * np.pi * 0.8 * tt(S(7.0)))), t0)

# 5 · Sam — a fragile music box over the drone
t0 = sc['sam'][0]
place(music, pad([34, 46, 53, 57, 62], 4.8, cut=1100, att=0.8, rel=1.0), t0, gain=0.55, verb=0.5)
place(music, pad([38, 39, 45], 7.2, cut=300, att=1.0, rel=1.0, det=20), t0, gain=0.6)
melody(t0, [(0.0, 86, 2), (0.6, 89, 2), (1.2, 93, 2), (1.8, 91, 2), (2.4, 89, 2), (3.0, 86, 2), (3.6, 84, 2), (4.2, 81, 2.5)], inst='bell', gain=0.55, verb=0.65)

# 6 · dilemma — clock, ostinato, riser
t0 = sc['dilemma'][0]
for k in range(16):
    tick = bp(noise(S(0.03)), 1800 if k % 2 == 0 else 1300, 5000) * np.exp(-tt(S(0.03)) * 140)
    tick += np.sin(2 * np.pi * (2100 if k % 2 == 0 else 1500) * tt(S(0.03))) * np.exp(-tt(S(0.03)) * 160) * 0.6
    place(music, tick, t0 + k * BEAT / 2, gain=0.55, pan=0.25 if k % 2 else -0.25, verb=0.15)
nst = int(round(2 * BAR / (BEAT / 2)))
for k in range(nst):
    cut = 280 * (2400 / 280) ** (k / nst)
    place(music, bassnote(38 if k < nst / 2 else 33, BEAT / 2 * 0.85, cut=cut, drive=1.6, gain=0.9), t0 + k * BEAT / 2)
place(music, pad([50, 57, 62, 65], BAR, cut=700, att=0.3, rel=0.4, cut_end=1600), t0, gain=0.8, verb=0.3)
place(music, pad([45, 52, 57, 61, 64], BAR, cut=900, att=0.2, rel=0.3, cut_end=4500), t0 + BAR, gain=0.9, verb=0.3)
for k in range(32):  # accelerating snare roll in the last bar
    tk = t0 + BAR + BAR * (1 - (1 - k / 32) ** 1.6)
    place(music, bp(noise(S(0.08)), 300, 6000) * np.exp(-tt(S(0.08)) * 45), tk, gain=0.05 + 0.3 * (k / 32) ** 2, verb=0.25)

# 7 · Path A — bittersweet drive
t0 = sc['pathA'][0]
chs = [Bb, F, Cmaj, Dm, Bbmaj7]
for i, ch in enumerate(chs): place(music, pad(ch, BAR, cut=2200, att=0.15, rel=0.7), t0 + i * BAR, gain=0.85, verb=0.35)
arp(t0, chs[:4], step=BEAT / 4, gain=0.22, bright=1.2, pattern=(0, 1, 2, 3, 4, 3, 2, 1))
bassline(t0, [34, 41, 36, 38], step=BEAT / 2, cut=520, gain=0.8)
drums(t0, 4, kick_beats=(0, 2, 2.5), hat_div=4, hat_gain=0.3, clap_beats=(1, 3), kick_gain=0.75, tom_hits=((3.5, 43),))
melody(t0, [(0, 77), (0.6, 74), (1.2, 72), (1.8, 74), (2.4, 72), (3.3, 69), (3.9, 72), (4.8, 76), (5.4, 74), (6.0, 72), (6.6, 67),
            (7.2, 69), (7.8, 74), (8.4, 77), (9.0, 76), (9.6, 74, 3.5)], gain=0.7, verb=0.4)

# 8 · Path B — Phrygian dread
t0 = sc['pathB'][0]
chs = [[38, 45, 50, 53, 57], [39, 46, 51, 55, 58], [38, 45, 50, 53, 57], [45, 52, 57, 61, 64]]
for i, ch in enumerate(chs): place(music, pad(ch, BAR, cut=1100, att=0.25, rel=0.6, det=14), t0 + i * BAR, gain=1.0, verb=0.35)
bassline(t0, [26, 27, 26, 33], step=BEAT / 2, cut=420, drive=2.6, gain=1.0, pattern=(1, 0, 0, 1, 0, 1, 0, 0))
drums(t0, 4, kick_beats=(0, 1.5), hat_div=0, clap_beats=(2,), kick_gain=1.0, tom_hits=((2.5, 33), (3.5, 36), (3.75, 33)))
for k in range(16):  # semitone ostinato
    place(music, piano(69 if k % 2 == 0 else 70, 1.2, 0.8), t0 + k * BEAT, gain=0.5, pan=0.2, verb=0.4)
place(music, pad([38, 50, 57], BAR, cut=600, att=0.5, rel=1.4), t0 + 4 * BAR, gain=0.7, verb=0.5)
melody(t0 + 4 * BAR, [(0.0, 62, 3.5), (1.2, 57, 3.5)], gain=0.6, verb=0.6)

# 9 · Path C — the third door opens
t0 = sc['pathC'][0]
door_sw = pad([65, 69, 72, 77, 81, 84], 1.4, cut=600, att=1.1, rel=0.4, cut_end=9000)
place(music, door_sw, t0 - 0.1, gain=1.1, verb=0.6)
chs = [F, CE, Dm7]
for i, ch in enumerate(chs): place(music, pad(ch, BAR, cut=2600, att=0.3 if i else 1.0, rel=0.9), t0 + i * BAR, gain=0.75, verb=0.45)
arp(t0 + 0.6 * BAR, chs, step=BEAT / 2, gain=0.22, octave=24, bright=1.4, verb=0.5)
bassline(t0 + BAR, [40, 38], step=BEAT, cut=400, gain=0.6)
drums(t0 + BAR, 2, kick_beats=(0,), hat_div=2, hat_gain=0.25, kick_gain=0.5)

# 10 · Lenses — reflective
t0 = sc['lenses'][0]
chs = [Dm9, Bbmaj7, FA, Cmaj]
for i, ch in enumerate(chs): place(music, pad(ch, BAR, cut=1800, att=0.3, rel=0.9), t0 + i * BAR, gain=0.8, verb=0.4)
for i, ch in enumerate(chs):
    up = sorted(ch[1:])
    for k in range(8): place(music, piano(up[(0, 2, 1, 3, 2, 4, 3, 2)[k] % len(up)] + 12, 1.4, 0.6), t0 + i * BAR + k * BEAT / 2, gain=0.33, pan=np.sin(k) * .4, verb=0.4)
bassline(t0, [38, 34, 45, 36], step=BEAT * 2, cut=300, gain=0.7, length=BEAT * 1.9)
drums(t0 + BAR, 3, kick_beats=(0, 2), hat_div=2, hat_gain=0.25, kick_gain=0.5)
melody(t0, [(0, 77), (1.2, 76), (2.4, 74), (3.6, 72), (4.8, 69), (6.0, 72), (7.2, 74), (8.4, 76, 3)], gain=0.7, verb=0.45)

# 11 · Final — the question, then the loop closes
t0 = sc['final'][0]
place(music, pad(Bbmaj7, BAR, cut=2000, att=0.05, rel=0.8), t0, gain=0.9, verb=0.4)
place(music, pad(Cmaj, BAR, cut=2600, att=0.05, rel=0.8), t0 + BAR, gain=0.95, verb=0.4)
place(music, pad([38, 50, 57, 64, 65, 69, 76], 2.2, cut=2400, att=0.05, rel=1.5, cut_end=500), t0 + 2 * BAR, gain=0.95, verb=0.5)
bassline(97.6, [34], step=BEAT / 2, cut=500, gain=0.75, bars=1)
bassline(t0 + BAR, [36], step=BEAT / 2, cut=600, gain=0.8)
drums(97.6, 1, kick_beats=(0, 1, 2, 3), hat_div=4, hat_gain=0.3, clap_beats=(1, 3), kick_gain=0.7)
drums(t0 + BAR, 1, kick_beats=(0, 1, 2, 3), hat_div=4, hat_gain=0.3, clap_beats=(1, 3), kick_gain=0.7, tom_hits=((3.5, 43), (3.75, 40)))
arp(t0 + BAR, [Cmaj], step=BEAT / 4, gain=0.2, bright=1.3)
melody(t0 + 2 * BAR, [(0.0, 74, 3), (0.6, 77, 3), (1.2, 81, 3)], inst='bell', gain=0.6, verb=0.7)

# ── heartbeat ────────────────────────────────────────────────────────────────
heart = np.zeros((2, N))
def heartbeat(gain):
    n = S(0.5); t = tt(n); y = np.zeros(n)
    for off, f0, g in [(0, 70, 1.0), (0.16, 85, 0.6)]:
        tt2 = t[S(off):] - 0
        ph = 2 * np.pi * np.cumsum(f0 * (0.55 + 0.45 * np.exp(-tt2 * 30))) / SR
        y[S(off):] += np.sin(ph) * np.exp(-tt2 * 18) * g
    y = lp(y, 180) * 3.0
    return np.tanh(y * 1.4) * gain
for a, b, iv in TL['heart']:
    x = a
    while x < b - 1e-6:
        g = {0.6: 0.55 + 0.35 * (x - a) / (b - a), 0.42: 1.0, 0.5: 0.6}.get(iv, 0.6)
        place(heart, heartbeat(g), x)
        x += iv

# ═════════════════════════════════════════════════════════════════════════════
#  SOUND DESIGN
# ═════════════════════════════════════════════════════════════════════════════
def fx_buzz():
    n = S(0.42); t = tt(n)
    car = np.sign(np.sin(2 * np.pi * 165 * t)) * 0.5 + np.sin(2 * np.pi * 165 * t)
    rattle = bp(noise(n), 180, 900) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 33 * t)))
    y = lp(car, 900) * 0.6 + rattle * 0.35
    return y * adsr(n, 0.01, 0.05, 1, 0.05) * 0.5
def fx_glitch():
    n = S(0.18); y = np.zeros(n); i = 0
    while i < n:
        seg = S(0.008 + rng.random() * 0.025); f = rng.choice([110, 220, 880, 1760, 3520, 440])
        piece = np.sign(np.sin(2 * np.pi * f * tt(seg))) * (0.3 + rng.random() * 0.5)
        if rng.random() < 0.4: piece = np.round(noise(seg) * 3) / 6
        y[i:i + seg] = piece[:max(0, min(seg, n - i))]; i += seg
    return hp(y, 120) * 0.35
def fx_reverse(dur):
    n = S(dur); t = tt(n); x = noise(n)
    y = sweep_filter(x, np.geomspace(800, 9000, n), 'high') * 0.5 + bp(x, 2000, 9000) * 0.4
    tone = pad([62, 69, 74, 81], dur, cut=700, att=dur * 0.9, rel=0.02, cut_end=6000)[:, :n]
    env = (t / dur) ** 3
    return np.vstack([y * env, y * env]) * 0.55 + tone * env * 0.9
def fx_impact(g=1.0):
    n = S(3.0); t = tt(n)
    ph = 2 * np.pi * np.cumsum(32 + 100 * np.exp(-t * 7)) / SR
    boom = np.sin(ph) * np.exp(-t * 1.5)
    crunch = lp(noise(n), 1400) * np.exp(-t * 9) * 0.7
    body = np.tanh((boom * 1.3 + crunch) * 2.2) * 0.9
    air = hp(noise(n), 3000) * np.exp(-t * 6) * 0.15
    return (body + air) * g
def fx_bomb():
    y = fx_impact(1.35)
    n = S(5.5); t = tt(n)
    ring = np.sin(2 * np.pi * 3720 * t) * 0.045 * np.exp(-t * 0.55) * np.minimum(1, t * 8)
    sub = np.sin(2 * np.pi * np.cumsum(24 + 40 * np.exp(-t * 3)) / SR) * np.exp(-t * 0.9) * 0.6
    out = np.zeros(n); out[:len(y)] += y; out += ring + sub
    return out
def fx_shimmer(m=81, n_notes=5):
    out = np.zeros(S(4.0))
    for k in range(n_notes):
        b = bell(m + [0, 7, 12, 16, 19, 24][k % 6], 3.4, 0.6)
        d = S(0.06 * k); out[d:d + len(b)] += b[:len(out) - d]
    return out
def fx_whoosh(dur=0.7, f0=300, f1=4000, up=False):
    n = S(dur); t = tt(n)
    fcs = np.geomspace(f0, f1, n) if up else np.concatenate([np.geomspace(f0, f1, n // 2), np.geomspace(f1, f0, n - n // 2)])
    y = sweep_filter(noise(n), fcs, 'band', q=1.4) * 0.9
    env = np.sin(np.pi * np.minimum(1, t / dur)) ** 2 if not up else (t / dur) ** 2
    pan = np.linspace(-0.8, 0.8, n)
    return np.vstack([y * env * np.cos((pan + 1) * np.pi / 4), y * env * np.sin((pan + 1) * np.pi / 4)]) * 0.8
def fx_pop(m):
    y = pluck(m, 0.8, 1.3, 5) * 1.4
    y[:S(0.003)] += noise(S(0.003)) * 0.2
    return y
def fx_chime():
    a, b, d = bell(81, 2.5, 1.2), bell(86, 2.5, 1.0), S(0.12)
    out = np.zeros(len(a) + d); out[:len(a)] += a; out[d:d + len(b)] += b
    return out
def fx_shutter():
    n = S(0.25); y = np.zeros(n)
    for d, g in [(0, 1), (0.07, 0.7)]:
        c = hp(noise(S(0.012)), 2500) * np.exp(-tt(S(0.012)) * 300) * g
        y[S(d):S(d) + len(c)] += c
    y += bp(noise(n), 600, 2000) * np.exp(-tt(n) * 30) * 0.15
    return y * 0.9
def fx_recv(dark=False):
    n = S(0.5); t = tt(n)
    y = np.sin(2 * np.pi * (1568 if not dark else 784) * t) * np.exp(-t * 14) + 0.6 * np.sin(2 * np.pi * (2093 if not dark else 1047) * t) * np.exp(-np.maximum(0, t - 0.07) * 14) * (t > 0.07)
    y[:S(0.002)] *= np.linspace(0, 1, S(0.002))
    if dark: y = lp(y, 1500)
    return y * 0.16
def fx_sent():
    n = S(0.22); t = tt(n)
    f = 500 + 1600 * (t / 0.22) ** 0.6
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 12) * 0.5 + bp(noise(n), 2000, 7000) * np.exp(-t * 20) * 0.2
    return y * 0.35
def fx_notif():
    out = np.zeros(S(1.6))
    for k, m in enumerate([88, 92, 95]):
        b = bell(m, 1.4, 0.7); d = S(0.09 * k); out[d:d + len(b)] += b[:len(out) - d]
    return out * 0.9
def fx_crack():
    n = S(1.2); y = np.zeros(n); t = tt(n)
    for k in range(38):
        d = S(rng.random() ** 2 * 0.28); ln = S(0.004 + rng.random() * 0.01)
        if d + ln >= n: continue
        y[d:d + ln] += hp(noise(ln), 3000) * (0.6 + rng.random()) * np.exp(-tt(ln) * 400)
    for k in range(7):
        f = 2500 + rng.random() * 5000; d = S(rng.random() * 0.3)
        y[d:] += np.sin(2 * np.pi * f * t[:n - d]) * np.exp(-t[:n - d] * (20 + rng.random() * 20)) * 0.08
    thud = np.sin(2 * np.pi * 70 * t) * np.exp(-t * 14) * 0.6
    return (y + thud) * 0.8
def fx_snap(big=True):
    n = S(1.4); t = tt(n)
    crack_ = hp(noise(S(0.03)), 1500) * np.exp(-tt(S(0.03)) * 120)
    zing = np.sin(2 * np.pi * np.cumsum(3200 * np.exp(-t * 5) + 600) / SR) * np.exp(-t * 4) * 0.25
    low = np.sin(2 * np.pi * np.cumsum(90 * np.exp(-t * 4) + 40) / SR) * np.exp(-t * 6) * (0.8 if big else 0.3)
    y = zing + low; y[:len(crack_)] += crack_ * 1.2
    return y * (0.9 if big else 0.5)
def fx_tick():
    n = S(0.25); t = tt(n)
    return (np.sin(2 * np.pi * 1320 * t) * np.exp(-t * 60) * 0.5 + hp(noise(n), 4000) * np.exp(-t * 200) * 0.3 + np.sin(2 * np.pi * 110 * t) * np.exp(-t * 25) * 0.4) * 0.6
def fx_flip():
    n = S(0.4); y = np.zeros(n)
    for k in range(5):
        c = bp(noise(S(0.01)), 1500, 6000) * np.exp(-tt(S(0.01)) * 250) * (1 - k * 0.15)
        d = S(0.03 * k); y[d:d + len(c)] += c
    return y * 0.7
def fx_riser(dur):
    n = S(dur); t = tt(n); x = noise(n)
    nz = sweep_filter(x, np.geomspace(300, 8000, n), 'band', q=1.2)
    f = 110 * 2 ** (2.5 * t / dur)
    sw = lp(np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.4 * np.sin(2 * np.pi * np.cumsum(f * 1.5) / SR), 3000)
    trem = 0.6 + 0.4 * np.sin(2 * np.pi * np.cumsum(4 + 20 * (t / dur) ** 2) / SR)
    env = (t / dur) ** 2.2
    y = (nz * 0.6 + sw * 0.35) * env * trem
    return np.vstack([y, np.roll(y, 120)]) * 0.75
def fx_slam(): y = fx_impact(1.2); y[:S(0.4)] += clap(1.6)[:S(0.4)] * 1.2; return y
def fx_door(): return fx_whoosh(1.2, 200, 6000, up=True) * 0.5
def fx_bloom():
    n = S(3.0); t = tt(n)
    wash = hp(noise(n), 4000) * np.exp(-t * 1.2) * 0.12
    sub = np.sin(2 * np.pi * 45 * t) * np.exp(-t * 3) * 0.5
    sh = np.zeros(n); b = fx_shimmer(84, 6); sh[:len(b)] += b[:n]
    return wash + sub + sh * 0.8
def fx_cardflip():
    n = S(0.35); y = np.zeros(n)
    for d in (0, 0.045):
        c = bp(noise(S(0.05)), 1800, 7000) * np.exp(-tt(S(0.05)) * 70); y[S(d):S(d) + len(c)] += c
    return y * 0.5 + fx_whoosh(0.35, 400, 2500)[0][:n] * 0.4
def fx_static(dur):
    n = S(dur); return bp(noise(n), 500, 9000) * 0.25 * adsr(n, 0.005, 0.05, 1, 0.03)
def fx_key(): n = S(0.04); return hp(noise(n), 2500) * np.exp(-tt(n) * 220) * 0.35 + np.sin(2 * np.pi * 300 * tt(n)) * np.exp(-tt(n) * 120) * 0.1
def fx_stamp(): return fx_impact(0.35) + 0

def reverse_tape(seg, dur):
    """the actual music, played backwards at high speed, then made to sound like tape"""
    x = seg[:, ::-1]
    m = x.shape[1]; n = S(dur)
    pos = np.linspace(0, m - 1, n) + np.sin(np.linspace(0, 40, n)) * 900  # wow & flutter
    pos = np.clip(pos, 0, m - 1)
    y = np.vstack([np.interp(pos, np.arange(m), x[c]) for c in range(2)])
    y = signal.sosfilt(sos_bp(250, 5000), y, axis=1)
    hiss = hp(noise(n), 3000) * 0.04
    motor = np.sin(2 * np.pi * np.cumsum(np.linspace(180, 420, n)) / SR) * 0.05
    env = adsr(n, 0.04, 0.1, 1, 0.12)
    return (y * 1.6 + hiss + motor) * env

def tape_stop(bus, t_end, dur):
    i1, n = S(t_end), S(dur); i0 = i1 - n
    seg = bus[:, i0:i1].copy()
    rate = np.linspace(1, 0, n) ** 1.3
    pos = np.cumsum(rate); pos = np.clip(pos, 0, n - 1)
    bus[:, i0:i1] = np.vstack([np.interp(pos, np.arange(n), seg[c]) for c in range(2)]) * np.linspace(1, 0.2, n)

def mute(bus, a, b, fade=0.02):
    i0, i1 = S(a), S(b); f = S(fade)
    bus[:, i0:i1] = 0
    bus[:, max(0, i0 - f):i0] *= np.linspace(1, 0, min(f, i0))
    bus[:, i1:i1 + f] *= np.linspace(0, 1, f)

# music edits: tape stops & silences around the rewinds and the dread pause
tape_stop(music, sc['rewind1'][0], 0.45)
tape_stop(music, sc['rewind2'][0], 0.45)
mute(music, sc['rewind1'][0], sc['rewind1'][0] + 1.25)
mute(music, sc['rewind2'][0], sc['rewind2'][0] + 2.4)
music[:, S(28.3):S(31.2)] *= np.concatenate([np.linspace(1, 0, S(0.6)), np.zeros(S(31.2) - S(28.3) - S(0.6))])
# recap bed for rewind 1 (clock + drone)
t0 = sc['rewind1'][0] + 1.25
place(music, pad([45, 57, 64], 1.2, cut=600, att=0.1, rel=0.2), t0, gain=0.7)
for k in range(4):
    tick = bp(noise(S(0.03)), 1500, 5000) * np.exp(-tt(S(0.03)) * 140)
    place(music, tick, t0 + k * 0.3, gain=0.5, pan=0.25 if k % 2 else -0.25)
# rewind sounds come from the music itself
rw1 = reverse_tape(music[:, S(sc['pathA'][0]):S(sc['pathA'][1])], 1.25)
rw2 = reverse_tape(music[:, S(sc['pathB'][0]):S(sc['pathB'][1])], 1.1)
place(sfx, rw1, sc['rewind1'][0], gain=0.9)
place(sfx, rw2, sc['rewind2'][0], gain=0.9)

FX = {
    'buzz': lambda p: fx_buzz(), 'glitch': lambda p: fx_glitch(), 'reverse': lambda p: fx_reverse(p or 1.2),
    'impact': lambda p: fx_impact(p or 1.0), 'shimmer': lambda p: fx_shimmer(), 'whoosh': lambda p: fx_whoosh(),
    'pop': lambda p: fx_pop(p or 69), 'chime': lambda p: fx_chime(), 'shutter': lambda p: fx_shutter(),
    'swell': lambda p: fx_bloom() * 0.6, 'zoom': lambda p: fx_whoosh(0.75, 200, 7000, up=True),
    'recv': lambda p: fx_recv(), 'recvdark': lambda p: fx_recv(True), 'sent': lambda p: fx_sent(),
    'bomb': lambda p: fx_bomb(), 'crack': lambda p: fx_crack(), 'notif': lambda p: fx_notif(),
    'snapsmall': lambda p: fx_snap(False), 'riser': lambda p: fx_riser(p or 4.8), 'tick': lambda p: fx_tick(),
    'snap': lambda p: fx_snap(True), 'flip': lambda p: fx_flip(), 'slam': lambda p: fx_slam(),
    'door': lambda p: fx_door(), 'bloom': lambda p: fx_bloom(), 'cardflip': lambda p: fx_cardflip(),
    'static': lambda p: fx_static(p or 0.3), 'key': lambda p: fx_key(), 'stamp': lambda p: fx_stamp(),
}
VERB = {'impact': 0.25, 'bomb': 0.3, 'shimmer': 0.6, 'chime': 0.6, 'pop': 0.35, 'snap': 0.35, 'slam': 0.3, 'notif': 0.4,
        'recv': 0.15, 'recvdark': 0.3, 'whoosh': 0.2, 'door': 0.5, 'bloom': 0.5, 'crack': 0.25, 'swell': 0.5, 'reverse': 0.2}
GAIN = {'impact': 1.0, 'bomb': 1.1, 'whoosh': 0.55, 'zoom': 0.6, 'pop': 0.7, 'shimmer': 0.45, 'riser': 0.8, 'reverse': 0.6, 'tick': 0.6,
        'buzz': 1.0, 'glitch': 0.6, 'crack': 0.9, 'snap': 0.8, 'slam': 1.0, 'cardflip': 0.6, 'flip': 0.7, 'key': 0.8}
DUCK = {'impact': (0.55, 0.6), 'bomb': (0.85, 2.0), 'slam': (0.6, 0.8), 'snap': (0.3, 0.4), 'crack': (0.3, 0.5)}

for cue in TL['cues']:
    name, at = cue[0], cue[1]; p = cue[2] if len(cue) > 2 else None
    y = FX[name](p)
    pan = {'shutter': 0.3, 'cardflip': -0.15, 'key': 0.1}.get(name, 0.0)
    place(sfx, y, at, gain=GAIN.get(name, 1.0), pan=pan, verb=VERB.get(name, 0.1))
    if name in DUCK: duck_hits.append((at, *DUCK[name]))

# ── mix ──────────────────────────────────────────────────────────────────────
tN = tt(N)
duck = np.ones(N)
for at, depth, rel in duck_hits:
    i0 = S(at); seg = 1 - depth * np.exp(-tN[: N - i0] / rel)
    duck[i0:] = np.minimum(duck[i0:], seg)
music *= duck
heart_mix = heart.copy()

ir = make_ir()
wet = np.vstack([signal.fftconvolve(verb_send[c] + music[c] * 0.18, ir[c])[:N] for c in range(2)])

mix = music * 0.85 + sfx + heart_mix * 1.1 + wet * 0.75
mix = signal.sosfilt(sos_hp(28, 2), mix, axis=1)
# loudness: aim for a confident, streaming-friendly level, then a soft limiter
rms = np.sqrt(np.mean(mix[:, :S(DUR)] ** 2))
mix *= 10 ** (-15.5 / 20) / rms
mix = np.tanh(mix * 1.05) / np.tanh(1.05)
peak = np.max(np.abs(mix)); mix *= min(1.0, 0.93 / peak)
# the loop seam: silence in, silence out
mix = mix[:, :S(DUR)]
mix[:, :S(0.25)] *= np.linspace(0, 1, S(0.25)) ** 2
mix[:, -S(0.6):] *= np.linspace(1, 0, S(0.6)) ** 2

os.makedirs(os.path.join(HERE, 'build'), exist_ok=True)
out = os.path.join(HERE, 'build', 'soundtrack.wav')
wavfile.write(out, SR, (np.clip(mix.T, -1, 1) * (2 ** 31 - 1)).astype(np.int32))
print('wrote', out, f'{mix.shape[1] / SR:.2f}s', 'peak', float(np.max(np.abs(mix))), 'rms dB', 20 * np.log10(np.sqrt(np.mean(mix ** 2))))
