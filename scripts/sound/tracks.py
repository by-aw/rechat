"""
The Wrapped's music: four tries at a track, and an ambient bed.

Every track is 16 bars at 125 BPM in A major, in three layers that loop together: `bed` (chords), `groove` (drums and
bass) and `top` (the tune). The site turns layers up and down from screen to screen.

Why 125: a sixteenth note is then 120ms, the length of one stop-motion pose on the site, so poses land on the grid.
Why one key: the sound effects are tuned to A major pentatonic, and fit whichever track is picked.
"""

import numpy as np

from synth import (
    SR, Stem, bell, clap, duck, fmbass, glass, hat, hz, keys, kick, lp, mallet, musicbox, noise, bp, pad, pizz, pluck,
    reverb_ir, rim, rms_db, rng, shaker, snare, sub, tick, tt, vowel, fade,
)

BPM = 125
STEP = 60 / BPM / 4
BAR = STEP * 16
BARS = 16
LAYERS = ("bed", "groove", "top")


class Track:
    def __init__(self, swing=0.0, bars=BARS, room=1.6):
        self.bars = bars
        self.length = bars * BAR
        self.swing = swing
        self.stems = {name: Stem(self.length) for name in LAYERS}
        self.kicks = []
        self.ir = reverb_ir(room, seed=3)
        self.echo = STEP * 3

    def at(self, bar, step):
        late = self.swing * STEP if int(step) % 2 == 1 and step == int(step) else 0
        return (bar * 16 + step) * STEP + late

    def hits(self, pattern, bar):
        """The steps of one bar that have something on them, and how hard: x, o or -."""
        loud = {"x": 1.0, "o": 0.62, "-": 0.32}
        return [(step, loud[ch]) for step, ch in enumerate(pattern) if ch in loud]

    def kick(self, bar, step, vel=1.0, sound=None):
        at = self.at(bar, step)
        self.stems["groove"].add(at, sound if sound is not None else kick(), 0.6 * vel)
        self.kicks.append(at)

    def render(self, pump=0.35, bed=-5.5, top=-4.5):
        """`bed` and `top` are how loud those layers are next to the groove, in dB."""
        out = {}
        n = int(round(self.length * SR))
        dip = duck(n, self.kicks, pump)
        for name, stem in self.stems.items():
            audio = stem.render(self.ir, self.echo)
            out[name] = audio if name == "groove" else audio * dip
            if name == "bed":
                still = audio
        for name, level in (("bed", bed), ("top", top)):
            gain = 10 ** ((rms_db(out["groove"]) + level - rms_db(out[name])) / 20)
            out[name] *= gain
            if name == "bed":
                still = still * gain
        # The chords without the dip on every kick. That dip is a beat of its own, which is still heard once the drums
        # are gone, so the last screen plays these instead (Mason, Dec 25). Not one of the layers: it replaces `bed`.
        self.still = still
        return out


def human(amount=0.12):
    return 1 + amount * (rng.random() - 0.5)


def chord_at(chords, bar):
    """`chords` holds one for every two bars."""
    return chords[(bar // 2) % len(chords)]


# 1. Stop motion: bouncy and staccato, the closest to a Config film.


def stop_motion():
    t = Track(swing=0.08)
    bed, groove, top = (t.stems[name] for name in LAYERS)
    chords = [
        (38, [54, 57, 61, 64]),  # Dmaj9
        (40, [56, 59, 61, 66]),  # E6/9
        (42, [57, 61, 64, 66]),  # F#m7
        (37, [56, 59, 61, 64]),  # C#m7
        (38, [54, 57, 61, 64]),
        (40, [56, 59, 61, 66]),
        (42, [57, 61, 64, 66]),
        (40, [57, 59, 64]),  # Esus, then E in the last bar
    ]
    stabs = ["x..x..x...x..x..", "x..x..x..x..x.o."]
    for bar in range(t.bars):
        root, notes = chord_at(chords, bar)
        if bar == 15:
            notes = [56, 59, 64]
        for step, vel in t.hits(stabs[bar % 2], bar):
            for i, note in enumerate(notes):
                sound = keys(hz(note), 0.2, 1.1) * 0.6 + mallet(hz(note), 0.2) * 0.5
                bed.add(t.at(bar, step), sound, 0.15 * vel * human(), (i / 3 - 0.5) * 0.9, rev=0.22)
        if bar % 2 == 0:
            for note in notes[:3]:
                bed.add(t.at(bar, 0), pad(hz(note), BAR * 2 + 0.4, 1100), 0.05)

        for step in (0, 4, 8, 12):
            t.kick(bar, step)
        if bar % 4 == 3:
            t.kick(bar, 14, 0.6)
        for step in (4, 12):
            groove.add(t.at(bar, step), clap(), 0.5, rev=0.18)
        for step in range(16):
            vel = (0.5, 0.2, 0.85, 0.28)[step % 4] * human(0.3)
            groove.add(t.at(bar, step), hat(0.05 if step % 4 == 2 else 0.018), 0.3 * vel, 0.25)
        # The clock: a tick and a tock between the beats.
        for step, pitch, side in ((3, 2500, -0.5), (6, 1650, 0.5), (11, 2500, -0.5), (14, 1650, 0.5)):
            groove.add(t.at(bar, step), tick(pitch), 0.2, side, rev=0.15)
        line = (
            [(0, 0, 2), (3, 0, 1), (6, 0, 2), (8, 12, 1), (11, 0, 2), (14, 7, 1)],
            [(0, 0, 2), (3, 0, 1), (6, 12, 1), (8, 0, 2), (10, 0, 1), (12, 7, 2), (14, 12, 1)],
        )[bar % 2]
        for step, up, length in line:
            groove.add(t.at(bar, step), fmbass(hz(root + up), length * STEP * 0.95, 1.3), 0.36 * human())

    tune = [
        [(0, 76, 2), (3, 73, 2), (6, 76, 2), (8, 78, 2), (11, 76, 2), (14, 73, 2)],
        [(0, 71, 2), (3, 73, 2), (6, 76, 5), (12, 69, 2), (14, 71, 2)],
        [(0, 78, 2), (3, 76, 2), (6, 73, 2), (8, 71, 2), (11, 73, 2), (14, 76, 2)],
        [(0, 78, 6), (8, 76, 2), (10, 73, 2), (12, 71, 3)],
        [(0, 81, 2), (3, 78, 2), (6, 76, 2), (8, 73, 2), (11, 76, 2), (14, 78, 2)],
        [(0, 76, 5), (6, 73, 2), (8, 76, 3), (12, 81, 3)],
        [(0, 80, 2), (3, 76, 2), (6, 73, 2), (8, 71, 2), (11, 73, 2), (14, 76, 2)],
        [(0, 73, 6), (8, 71, 2), (10, 73, 2), (12, 76, 2), (14, 78, 2)],
    ]
    again = tune[:6] + [
        [(0, 81, 2), (3, 83, 2), (6, 81, 2), (8, 78, 2), (11, 76, 2), (14, 73, 2)],
        [(0, 71, 6), (8, 73, 2), (10, 76, 2), (12, 78, 2), (14, 80, 2)],
    ]
    for bar, notes in enumerate(tune + again):
        for step, note, length in notes:
            sound = pluck(hz(note), max(0.25, length * STEP * 1.6), 1.5)
            top.add(t.at(bar, step), sound, 0.3 * human(), 0.1, rev=0.25, dly=0.22)
        # The second time round, glass notes answer from above.
        if bar >= 8:
            _, chord = chord_at(chords, bar)
            for i, step in enumerate((2, 5, 8, 11, 14)):
                note = chord[(i + bar) % len(chord)] + 24
                top.add(t.at(bar, step), glass(hz(note), 0.7), 0.07 * human(), (-0.6, 0.6)[i % 2], rev=0.4, dly=0.3)
    return t.render(), t.still


# 2. Outline: two-step drums, a sliding bass and a synth voice that slides from "oh" to "oo".


def outline():
    t = Track(swing=0.22)
    bed, groove, top = (t.stems[name] for name in LAYERS)
    chords = [
        (42, [57, 61, 64, 68]),  # F#m9
        (38, [54, 57, 61, 64]),  # Dmaj7
        (35, [57, 61, 62, 66]),  # Bm9
        (37, [56, 59, 64, 68]),  # C#m7, then E
    ]
    for bar in range(t.bars):
        root, notes = chord_at(chords, bar)
        if bar % 8 == 7:
            root, notes = 40, [56, 59, 64, 66]
        for step, vel in ((3, 1.0), (6, 0.7), (11, 1.0), (14, 0.7)):
            for i, note in enumerate(notes):
                sound = lp(keys(hz(note), 0.2, 1.6), 5500)
                bed.add(t.at(bar, step), sound, 0.17 * vel * human(), (i / 3 - 0.5) * 0.8, rev=0.3, dly=0.15)
        if bar % 2 == 0:
            for note in notes[:3]:
                bed.add(t.at(bar, 0), pad(hz(note), BAR * 2 + 0.4, 900), 0.06)

        for step in (0, 10) if bar % 2 == 0 else (0, 7, 10):
            t.kick(bar, step, 1.0 if step != 7 else 0.75)
        for step in (4, 12):
            groove.add(t.at(bar, step), snare(), 0.4, rev=0.15)
            groove.add(t.at(bar, step), clap(), 0.3, rev=0.2)
        for step, vel in ((2, 0.75), (3, 0.3), (6, 0.75), (10, 0.75), (11, 0.3), (14, 0.75), (15, 0.3)):
            groove.add(t.at(bar, step), hat(0.035 if vel > 0.5 else 0.014), 0.4 * vel * human(0.3), -0.2)
        for step in range(0, 16, 2):
            groove.add(t.at(bar, step + 1), shaker(), 0.1, 0.4)
        groove.add(t.at(bar, 7 if bar % 2 == 0 else 15), rim(), 0.22, 0.35, rev=0.2)
        line = (
            [(0, 0, 3, None), (6, 0, 1, None), (10, 0, 3, 5), (14, 12, 1, None)],
            [(0, 0, 2, None), (3, 0, 1, None), (7, 7, 1, None), (10, 0, 3, -5), (14, 10, 1, None)],
        )[bar % 2]
        for step, up, length, slide in line:
            note = hz(root + up)
            sound = sub(note, length * STEP * 0.95, hz(root + up + slide) if slide else None)
            groove.add(t.at(bar, step), sound, 0.4)

    voice = [
        [(4, 64, 2), (7, 66, 4)],
        [(2, 61, 2), (6, 64, 2), (10, 61, 2), (12, 59, 3)],
        [(4, 61, 2), (7, 64, 4)],
        [(2, 66, 2), (6, 64, 2), (10, 61, 4)],
        [(4, 62, 2), (7, 66, 4)],
        [(2, 64, 2), (6, 62, 2), (10, 61, 2), (12, 59, 3)],
        [(4, 64, 2), (7, 68, 4)],
        [(2, 66, 2), (6, 64, 2), (10, 68, 2), (12, 71, 3)],
    ]
    for bar in range(t.bars):
        for step, note, length in voice[bar % 8]:
            long = length >= 3
            sound = vowel(hz(note), length * STEP * (1.5 if long else 1.0), "oh", "oo", hz(note - 2) if long else None)
            top.add(t.at(bar, step), sound, 0.11 * human(), -0.15, rev=0.35, dly=0.3)
        # The second time round, plucks echo the voice an octave up.
        if bar >= 8 and bar % 2 == 0:
            _, chord = chord_at(chords, bar)
            for i, step in enumerate((12, 13, 14)):
                top.add(t.at(bar, step), pluck(hz(chord[i] + 12), 0.3), 0.16, 0.5, rev=0.3, dly=0.35)
    return t.render(pump=0.4, bed=-5.5, top=-3.0), t.still


# 3. Liquid glass: half-time and soft, pads under an arpeggio of glass.


def liquid_glass():
    t = Track(room=2.6)
    bed, groove, top = (t.stems[name] for name in LAYERS)
    # One chord for every four bars.
    chords = [
        (38, [50, 57, 61, 64, 66]),  # Dmaj9
        (42, [52, 57, 59, 61, 64]),  # F#m11
        (37, [52, 57, 59, 64, 69]),  # A/C#
        (40, [52, 57, 59, 64, 66]),  # Esus, then E
    ]
    slow = [
        [(0, 0, 81), (1, 0, 78), (2, 0, 76), (2, 12, 78), (3, 4, 73)],
        [(0, 0, 76), (1, 0, 73), (2, 0, 71), (2, 12, 73), (3, 4, 76)],
        [(0, 0, 85), (1, 0, 83), (2, 0, 81), (2, 12, 76), (3, 4, 78)],
        [(0, 0, 83), (1, 0, 81), (2, 0, 80), (2, 12, 83), (3, 4, 76)],
    ]
    order = (0, 2, 1, 3, 2, 4, 3, 1)
    for bar in range(t.bars):
        root, notes = chords[bar // 4]
        if bar >= 14:
            notes = [52, 56, 59, 64, 66]
        if bar % 4 == 0 or bar == 14:
            length = BAR * (2 if bar >= 12 else 4)
            for note in notes:
                bed.add(t.at(bar, 0), pad(hz(note), length + 0.8, 1500, attack=0.7, release=1.2), 0.085, rev=0.3)
        if bar % 2 == 0:
            for i, note in enumerate(notes[1:]):
                bed.add(t.at(bar, 0) + i * 0.03, keys(hz(note), 1.6, 0.7), 0.07, (i / 3 - 0.5), rev=0.4)

        soft = kick(decay=0.22, click=0.15, top=120)
        t.kick(bar, 0, 0.9, soft)
        t.kick(bar, 10 if bar % 2 == 0 else 7, 0.6, soft)
        groove.add(t.at(bar, 8), snare(0.3, 170), 0.3, rev=0.45)
        groove.add(t.at(bar, 8), clap(), 0.22, rev=0.5)
        for step in range(0, 16, 2):
            groove.add(t.at(bar, step), hat(0.02), 0.2 * (1.0 if step % 4 == 2 else 0.5) * human(0.3), 0.3)
        for step in range(16):
            groove.add(t.at(bar, step), shaker(0.07), 0.06 * (1.4 if step % 4 == 2 else 1.0), -0.4)
        for step, length in ((0, 9), (10, 5)):
            groove.add(t.at(bar, step), sub(hz(root), length * STEP, drive=1.3), 0.36)

        for step in range(16):
            note = notes[order[step % 8]] + (24 if (step + bar) % 3 else 12)
            vel = 1.0 if step % 3 == 0 else 0.55
            top.add(t.at(bar, step), glass(hz(note), 0.6), 0.085 * vel * human(), (-0.5, 0.5)[step % 2], rev=0.35, dly=0.4)
        for at_bar, step, note in slow[bar // 4]:
            if at_bar == bar % 4:
                top.add(t.at(bar, step), bell(hz(note), 2.6, 0.8), 0.13, 0.0, rev=0.55, dly=0.25)
    return t.render(pump=0.45, bed=-3.5, top=-4.0), t.still


# 4. Clockwork: the drums are a clock, the tune is a music box.


def clockwork():
    t = Track(swing=0.16)
    bed, groove, top = (t.stems[name] for name in LAYERS)
    chords = [
        (45, [57, 61, 64], 4),  # A
        (42, [57, 61, 66], 3),  # F#m
        (38, [57, 62, 66], 4),  # D
        (40, [56, 59, 64], 4),  # E
    ]
    thump = kick(dur=0.22, top=105, low=52, decay=0.1, click=0.1, drive=1.2)
    for bar in range(t.bars):
        root, notes, third = chord_at(chords, bar)
        if bar == 15:
            notes = [56, 62, 64]
        for i, step in enumerate((2, 6, 10, 14)):
            for j, note in enumerate(notes):
                note += 12 if (i % 2 and j == 0) else 0
                bed.add(t.at(bar, step), mallet(hz(note), 0.3), 0.15 * human(), (j - 1) * 0.5, rev=0.25)

        for step in range(0, 16, 2):
            high = step % 4 == 0
            groove.add(t.at(bar, step), tick(2500 if high else 1600), 0.3 if high else 0.24, -0.35 if high else 0.35, rev=0.12)
        for step in (0, 8) if bar % 2 == 0 else (0, 8, 11):
            t.kick(bar, step, 0.85 if step != 11 else 0.6, thump)
        for step in (4, 12):
            groove.add(t.at(bar, step), rim(), 0.26, 0.1, rev=0.2)
        # Winding it up at the end of every fourth bar.
        if bar % 4 == 3:
            for i in range(8):
                groove.add(t.at(bar, 12 + i / 2), tick(3300, 0.006), 0.1 + 0.025 * i, 0.5 - i * 0.12)
        walk = (
            [(0, 0), (4, 7), (8, 12), (12, 7)],
            [(0, 12), (4, 7), (8, third), (12, -5)],
        )[bar % 2]
        for step, up in walk:
            groove.add(t.at(bar, step), pizz(hz(root + up), 0.4), 0.45 * human(), rev=0.15)

    tune = [
        [(0, 88, 4), (4, 85, 4), (8, 81, 4), (12, 85, 4)],
        [(0, 88, 3), (3, 90, 3), (6, 88, 2), (8, 85, 4), (12, 83, 4)],
        [(0, 81, 4), (4, 85, 4), (8, 90, 4), (12, 88, 4)],
        [(0, 85, 8), (8, 83, 2), (10, 85, 2), (12, 81, 4)],
        [(0, 90, 4), (4, 86, 4), (8, 81, 4), (12, 86, 4)],
        [(0, 90, 3), (3, 93, 3), (6, 90, 2), (8, 88, 4), (12, 86, 4)],
        [(0, 88, 4), (4, 83, 4), (8, 80, 4), (12, 83, 4)],
        [(0, 88, 2), (2, 90, 2), (4, 92, 4), (8, 88, 8)],
    ]
    again = tune[:7] + [[(0, 88, 4), (4, 86, 4), (8, 83, 4), (12, 80, 4)]]
    for bar, notes in enumerate(tune + again):
        for step, note, length in notes:
            top.add(t.at(bar, step), musicbox(hz(note), 1.2), 0.2 * human(), 0.15, rev=0.35, dly=0.12)
            # The second time round it's doubled an octave down.
            if bar >= 8:
                top.add(t.at(bar, step), musicbox(hz(note - 12), 1.0), 0.1, -0.3, rev=0.3)
        # The clock strikes at the top of each half.
        if bar % 8 == 0:
            top.add(t.at(bar, 0), bell(hz(69), 3.0, 0.9), 0.12, -0.2, rev=0.5)
    return t.render(pump=0.2, bed=-5.5, top=-4.0), t.still


# Ambient: no beat, for the cover, the notes and the ending.


def ambient():
    length = 32 * BAR
    stem = Stem(length, tail=12.0)
    n = int(round(length * SR))
    chords = [
        [38, 50, 57, 61, 64, 66],  # Dmaj9
        [42, 54, 57, 59, 64, 68],  # F#m11
        [45, 52, 57, 59, 64, 71],  # Aadd9
        [40, 52, 57, 59, 64, 66],  # Esus
    ]
    span = length / len(chords)
    for i, notes in enumerate(chords):
        for note in notes:
            sound = pad(hz(note), span + 6, 900 if note < 50 else 1500, voices=5, detune=0.006, attack=4.5, release=6)
            stem.add(i * span, sound, 0.07 if note >= 50 else 0.1, rev=0.5)
    # Glass, here and there.
    scale = [69, 71, 73, 76, 78, 81, 83, 85, 88]
    r = np.random.default_rng(26)
    at = 1.0
    while at < length - 1:
        note = scale[r.integers(len(scale))]
        stem.add(at, glass(hz(note), 2.4), r.uniform(0.02, 0.05), r.uniform(-0.8, 0.8), rev=0.9, dly=0.5)
        if r.random() < 0.35:
            stem.add(at + 0.24, glass(hz(note + (7 if note < 80 else -5)), 2.0), 0.02, r.uniform(-0.8, 0.8), rev=0.9, dly=0.5)
        at += r.uniform(0.9, 3.2)
    out = stem.render(reverb_ir(4.5, bright=4500, seed=9), 0.72, 0.5)

    # A low A that swells, and air. Both go round a whole number of times, so the loop has no seam.
    t = np.arange(n) / SR
    swell = 0.6 + 0.4 * np.sin(2 * np.pi * t * 3 / length)
    low = round(55 * length) / length
    drone = (np.sin(2 * np.pi * low * t) * 0.5 + np.sin(2 * np.pi * low * 2 * t) * 0.22) * swell * 0.045
    air = bp(noise(length + 1)[:n], 300, 2200) * (0.5 + 0.5 * np.sin(2 * np.pi * t * 5 / length + 1)) * 0.006
    edge = int(0.5 * SR)
    air[:edge] *= np.linspace(0, 1, edge)
    air[-edge:] *= np.linspace(1, 0, edge)
    return out + np.stack([drone + air, drone + np.roll(air, SR)], 1)


TRACKS = {
    "stop-motion": stop_motion,
    "outline": outline,
    "liquid-glass": liquid_glass,
    "clockwork": clockwork,
}
