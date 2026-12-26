"""
A small synth for the Wrapped's music and sound effects: oscillators, drums, effects and a mixer, in numpy.

Everything is made from sine waves, saws and noise, so there are no samples and nothing to license.
Needs numpy and scipy.
"""

import numpy as np
from scipy import signal
from scipy.ndimage import maximum_filter1d, uniform_filter1d

SR = 44100
rng = np.random.default_rng(1960)


def hz(midi):
    return 440.0 * 2 ** ((np.asarray(midi, dtype=float) - 69) / 12)


def tt(dur):
    return np.arange(int(round(dur * SR))) / SR


def noise(dur):
    return rng.standard_normal(int(round(dur * SR)))


def fade(x, attack=0.002, release=0.01):
    """Ramps the two ends, so nothing clicks."""
    x = np.array(x, dtype=float)
    n = len(x)
    a = min(int(attack * SR), n // 2)
    r = min(int(release * SR), n // 2)
    if a:
        x[:a] *= np.linspace(0, 1, a)[(...,) + (None,) * (x.ndim - 1)]
    if r:
        x[-r:] *= np.linspace(1, 0, r)[(...,) + (None,) * (x.ndim - 1)]
    return x


# Filters


def lp(x, fc, order=2):
    return signal.sosfilt(signal.butter(order, fc, "low", fs=SR, output="sos"), x, axis=0)


def hp(x, fc, order=2):
    return signal.sosfilt(signal.butter(order, fc, "high", fs=SR, output="sos"), x, axis=0)


def bp(x, lo, hi, order=2):
    return signal.sosfilt(signal.butter(order, [lo, hi], "band", fs=SR, output="sos"), x, axis=0)


def peak(x, fc, q):
    b, a = signal.iirpeak(fc, q, fs=SR)
    return signal.lfilter(b, a, x, axis=0)


def sweep(x, start, end, order=2, steps=24, kind="low"):
    """A filter that moves from `start` to `end` Hz, by fading between fixed ones."""
    n = len(x)
    out = np.zeros_like(x, dtype=float)
    cuts = np.geomspace(start, end, steps)
    where = np.linspace(0, steps - 1, n)
    for i, cut in enumerate(cuts):
        weight = np.clip(1 - np.abs(where - i), 0, 1)
        if x.ndim > 1:
            weight = weight[:, None]
        sos = signal.butter(order, min(cut, SR * 0.45), kind, fs=SR, output="sos")
        out += signal.sosfilt(sos, x, axis=0) * weight
    return out


# Oscillators


def saw(f, dur, phase=0.0):
    """A saw without the harshness of a naive one (PolyBLEP). `f` can be an array, for a glide."""
    n = int(round(dur * SR))
    dt = np.broadcast_to(np.asarray(f, dtype=float) / SR, (n,))
    p = (phase + np.cumsum(dt)) % 1.0
    y = 2 * p - 1
    m = p < dt
    x = p[m] / dt[m]
    y[m] -= x + x - x * x - 1
    m = p > 1 - dt
    x = (p[m] - 1) / dt[m]
    y[m] -= x * x + x + x + 1
    return y


def square(f, dur, width=0.5):
    return saw(f, dur) - saw(f, dur, phase=width)


def fm(f, dur, ratio=1.0, index=2.0, idecay=0.08, adecay=0.3, isus=0.0, attack=0.002, release=0.03):
    """Two sine waves, one bending the other. Bright at the start and plain after: plucks, bells, mallets, basses."""
    t = tt(dur)
    amount = index * (isus + (1 - isus) * np.exp(-t / idecay))
    y = np.sin(2 * np.pi * f * t + amount * np.sin(2 * np.pi * f * ratio * t))
    return fade(y * np.exp(-t / adecay), attack, min(release, dur / 3))


def pluck(f, dur=0.5, bright=1.0):
    return fm(f, dur, ratio=1, index=2.6 * bright, idecay=0.05, adecay=0.16)


def mallet(f, dur=0.6, bright=1.0):
    """A marimba or woodblock, by pitch."""
    return fm(f, dur, ratio=4.0, index=1.5 * bright, idecay=0.02, adecay=0.2) * 0.9 + fm(
        f, dur, ratio=1.0, index=0.3, adecay=0.3
    ) * 0.4


def keys(f, dur=0.8, bright=1.0):
    """An electric piano: a soft body and a little tine on top."""
    body = fm(f, dur, ratio=1, index=1.3 * bright, idecay=0.12, adecay=0.5, isus=0.15)
    tine = fm(f, dur, ratio=14, index=0.6 * bright, idecay=0.03, adecay=0.08)
    return body * 0.8 + tine * 0.2


def bell(f, dur=2.0, bright=1.0):
    return fm(f, dur, ratio=3.5, index=1.6 * bright, idecay=0.5, adecay=dur / 3.5, isus=0.1)


def glass(f, dur=1.6):
    """Thinner and purer than a bell."""
    a = fm(f, dur, ratio=2.76, index=0.8, idecay=0.2, adecay=dur / 4)
    b = fm(f * 2, dur, ratio=1, index=0.2, adecay=dur / 7)
    return a * 0.7 + b * 0.3


def musicbox(f, dur=1.4):
    return fm(f, dur, ratio=5.0, index=0.9, idecay=0.06, adecay=dur / 4.5) * 0.7 + fm(
        f, dur, ratio=1, index=0.1, adecay=dur / 3.5
    ) * 0.5


def fmbass(f, dur=0.3, bright=1.0):
    y = fm(f, dur, ratio=1, index=2.4 * bright, idecay=0.07, adecay=0.35, isus=0.1)
    y += 0.6 * np.sin(2 * np.pi * f * tt(dur)) * np.exp(-tt(dur) / 0.4)
    return fade(np.tanh(y * 1.2), 0.003, min(0.04, dur / 3))


def sub(f, dur, glide_from=None, drive=1.5):
    """A round bass with a little edge, that can slide into its note."""
    t = tt(dur)
    freq = np.full(len(t), float(f))
    if glide_from:
        freq = f + (glide_from - f) * np.exp(-t / 0.03)
    ph = 2 * np.pi * np.cumsum(freq) / SR
    y = np.sin(ph) + 0.4 * np.sin(2 * ph) + 0.2 * np.sin(3 * ph) + 0.08 * np.sin(4 * ph)
    return fade(np.tanh(y * drive) / np.tanh(drive), 0.006, min(0.05, dur / 3))


def pizz(f, dur=0.35):
    """A plucked string, short and woody."""
    y = saw(f, dur) * 0.6 + np.sin(2 * np.pi * f * tt(dur)) * 0.6
    y = sweep(y, min(6000, f * 12), max(300, f * 1.5), steps=10)
    return fade(y * np.exp(-tt(dur) / 0.11), 0.002, 0.03)


def pad(f, dur, cutoff=1600, voices=5, detune=0.008, attack=0.5, release=0.8):
    """Several saws a little out of tune with each other, spread from left to right. Returns stereo."""
    n = int(round(dur * SR))
    out = np.zeros((n, 2))
    for i in range(voices):
        spot = i / (voices - 1)
        s = saw(f * (1 + (spot - 0.5) * 2 * detune), dur, rng.random())
        out[:, 0] += s * np.cos(spot * np.pi / 2)
        out[:, 1] += s * np.sin(spot * np.pi / 2)
    out = lp(out / voices, cutoff)
    t = tt(dur)
    env = np.clip(np.minimum(t / attack, (dur - t) / release), 0, 1)
    return out * env[:, None]


VOWELS = {
    "oo": ((300, 1.0), (870, 0.35), (2240, 0.08)),
    "oh": ((500, 1.0), (900, 0.5), (2500, 0.1)),
    "ah": ((730, 1.0), (1090, 0.6), (2440, 0.15)),
    "ee": ((280, 1.0), (2250, 0.3), (2900, 0.2)),
}


def vowel(f, dur, start="oh", end="oo", glide_from=None, vibrato=0.006):
    """A saw through the resonances of a mouth, moving from one vowel to another."""
    t = tt(dur)
    freq = np.full(len(t), float(f))
    if glide_from:
        freq = f + (glide_from - f) * np.exp(-t / 0.04)
    freq = freq * (1 + vibrato * np.sin(2 * np.pi * 5.5 * t) * np.clip(t / 0.15, 0, 1))
    src = saw(freq, dur) + 0.5 * saw(freq * 1.005, dur, 0.3)

    def shape(name):
        return sum(peak(src, fc, 9) * gain for fc, gain in VOWELS[name])

    mix = np.clip(t / max(dur * 0.6, 0.01), 0, 1)
    y = shape(start) * (1 - mix) + shape(end) * mix
    return fade(lp(y, 5000), 0.012, min(0.06, dur / 3))


# Drums


def kick(dur=0.34, top=150, low=46, decay=0.17, click=0.4, drive=1.7):
    t = tt(dur)
    f = low + (top - low) * np.exp(-t / 0.032)
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / decay)
    y = np.tanh(y * drive) / np.tanh(drive)
    y += click * hp(noise(dur), 2500) * np.exp(-t / 0.003)
    return fade(y, 0.0004, 0.04)


def snare(dur=0.24, tone=185):
    t = tt(dur)
    body = np.sin(2 * np.pi * (tone + 70 * np.exp(-t / 0.02)) * t) * np.exp(-t / 0.055)
    wires = bp(noise(dur), 1400, 9000) * np.exp(-t / 0.075)
    return fade(body * 0.55 + wires * 0.6, 0.0005, 0.03)


def clap(dur=0.32):
    t = tt(dur)
    env = sum(np.where(t >= at, np.exp(-(t - at) / 0.007), 0) for at in (0, 0.011, 0.023))
    env = env + 0.55 * np.where(t >= 0.03, np.exp(-(t - 0.03) / 0.075), 0)
    return fade(bp(noise(dur), 900, 3800) * env * 0.7, 0.0005, 0.03)


def hat(decay=0.022, dur=None, cut=5200):
    dur = dur or decay * 6
    return fade(hp(noise(dur), cut, 4) * np.exp(-tt(dur) / decay), 0.0005, 0.01)


def shaker(dur=0.09):
    t = tt(dur)
    return bp(noise(dur), 4000, 10000) * np.clip(t / 0.012, 0, 1) * np.exp(-t / 0.03)


def tick(f=2300, decay=0.014, click=0.5):
    """One tick of a clock: a tiny woodblock. Lower is a tock."""
    dur = decay * 8
    t = tt(dur)
    y = np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * f * 1.52 * t + 1)
    y = y * np.exp(-t / decay) + click * hp(noise(dur), 3000) * np.exp(-t / 0.0015)
    return fade(y * 0.6, 0.0003, 0.01)


def rim(dur=0.08):
    t = tt(dur)
    y = np.sin(2 * np.pi * 1720 * t) * 0.6 + np.sin(2 * np.pi * 440 * t) * 0.5
    return fade(y * np.exp(-t / 0.014) + 0.4 * hp(noise(dur), 2000) * np.exp(-t / 0.002), 0.0003, 0.01)


def blip(f, dur=0.09, bend=1.5, decay=0.03):
    """A sine that drops or jumps to its note. `bend` above 1 falls to it, below 1 rises."""
    t = tt(dur)
    freq = f * (1 + (bend - 1) * np.exp(-t / 0.012))
    return fade(np.sin(2 * np.pi * np.cumsum(freq) / SR) * np.exp(-t / decay), 0.001, 0.01)


# Mixing


def stereo(x, pan=0.0):
    if x.ndim == 2:
        return x
    angle = (pan + 1) * np.pi / 4
    return np.stack([x * np.cos(angle), x * np.sin(angle)], 1)


class Bus:
    """A stretch of stereo tape, with room after the end for what rings on."""

    def __init__(self, length, tail=5.0):
        self.n = int(round(length * SR))
        self.buf = np.zeros((self.n + int(tail * SR), 2))

    def add(self, at, x, gain=1.0, pan=0.0):
        i = int(round(at * SR))
        x = stereo(x, pan)
        if i < 0:
            x, i = x[-i:], 0
        end = min(i + len(x), len(self.buf))
        if end > i:
            self.buf[i:end] += gain * x[: end - i]


def fold(buf, n):
    """Lays what rings on past the end over the start, so the loop has no seam."""
    out = buf[:n].copy()
    rest = buf[n:]
    out[: len(rest)] += rest[:n]
    return out


def reverb_ir(decay=1.8, bright=6000, low=250, seed=1):
    r = np.random.default_rng(seed)
    n = int(decay * 1.4 * SR)
    ir = r.standard_normal((n, 2)) * np.exp(-np.arange(n) / SR / (decay / 6.9))[:, None]
    ir = hp(lp(ir, bright), low)
    ir[: int(0.008 * SR)] *= np.linspace(0, 1, int(0.008 * SR))[:, None]
    return ir / np.sqrt((ir**2).sum(0)).mean()


def reverb(x, ir):
    return np.stack([signal.fftconvolve(x[:, c], ir[:, c])[: len(x)] for c in (0, 1)], 1)


def echo(x, time, feedback=0.45, taps=7, damp=3200):
    """Repeats that bounce between left and right, each one duller."""
    out = np.zeros_like(x)
    d = int(round(time * SR))
    mono = x.mean(1)
    for k in range(1, taps + 1):
        if k * d >= len(x):
            break
        out[k * d :, k % 2] += feedback ** (k - 1) * mono[: len(x) - k * d]
    return lp(out, damp)


class Stem:
    """One layer of a track, with its own sends to the reverb and the echo."""

    def __init__(self, length, tail=5.0):
        self.length = length
        self.dry = Bus(length, tail)
        self.wet = Bus(length, tail)
        self.rep = Bus(length, tail)

    def add(self, at, x, gain=1.0, pan=0.0, rev=0.0, dly=0.0):
        self.dry.add(at, x, gain, pan)
        if rev:
            self.wet.add(at, x, gain * rev, pan)
        if dly:
            self.rep.add(at, x, gain * dly, pan)

    def render(self, ir, echo_time=0.36, feedback=0.45, loop=True):
        repeats = echo(self.rep.buf, echo_time, feedback)
        out = self.dry.buf + repeats + reverb(self.wet.buf + repeats * 0.3, ir)
        return fold(out, self.dry.n) if loop else out


def duck(n, times, depth=0.5, release=0.16):
    """A gain that dips at each of `times`, as if the kick pushed everything else down."""
    gain = np.ones(n)
    length = int(release * 5 * SR)
    shape = depth * np.exp(-np.arange(length) / SR / release)
    for at in times:
        i = int(round(at * SR)) % n
        end = min(i + length, n)
        gain[i:end] = np.minimum(gain[i:end], 1 - shape[: end - i])
    return uniform_filter1d(gain, int(0.004 * SR), mode="wrap")[:, None]


def limiter_gain(x, ceiling=0.89, look=0.004, wrap=True):
    """How much to turn `x` down, moment by moment, so it never goes over `ceiling`."""
    mode = "wrap" if wrap else "nearest"
    w = int(look * SR)
    env = maximum_filter1d(np.abs(x).max(1), 2 * w + 1, mode=mode)
    # It lets go slowly, so the level doesn't flutter.
    hold = int(0.06 * SR)
    env = maximum_filter1d(env, hold, mode=mode)
    need = np.minimum(1.0, ceiling / np.maximum(env, 1e-9))
    return uniform_filter1d(need, w, mode=mode)[:, None]


def rms_db(x):
    return 20 * np.log10(np.sqrt(np.mean(x**2)) + 1e-12)


def peak_db(x):
    return 20 * np.log10(np.abs(x).max() + 1e-12)
