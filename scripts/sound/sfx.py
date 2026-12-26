"""
The Wrapped's sound effects, each timed to the animation it goes with.

They're tuned to A major pentatonic (A B C# E F#), the key of every track, so they sound right over any of them.
Mason wants them mellow (Dec 25): low and rounded, no clicks on top, nothing bright.
The site plays the short ones at different pitches of that scale, so a row of things popping in climbs a little tune.
"""

import numpy as np

from synth import (
    SR, Bus, blip, bp, fade, hp, hz, keys, kick, lp, mallet, noise, pad, peak, pluck, reverb, reverb_ir, saw, shaker,
    square,
    sweep, tick, tt,
)

POSE = 0.07  # one pose of a pop or a tap on the site
SLOW = 0.12  # one pose of the slower stop motion

ROOM = reverb_ir(0.7, bright=7000, seed=5)
HALL = reverb_ir(1.8, bright=6000, seed=6)


class Take(Bus):
    """A short stretch of tape for one effect."""

    def __init__(self, length):
        super().__init__(length, tail=0)

    def wet(self, amount=0.2, ir=ROOM):
        return self.buf + amount * reverb(self.buf, ir)


def whoosh(dur, start, end, peak=0.6):
    """Air going past. `peak` is where it's loudest, from 0 to 1."""
    t = tt(dur) / dur
    air = noise(dur)
    band = sweep(air, start, end) - sweep(air, start / 3, end / 3)
    env = np.where(t < peak, (t / peak) ** 2, ((1 - t) / (1 - peak)) ** 1.5)
    return band * env


def shove(back=False):
    """A swipe to the next screen: a swoosh of air, and nothing else. The screen takes 567ms, fast at first and slow to
    settle, so the air is loudest early and trails off. It rises going on and falls going back. It had a thud under
    it, which hid the air."""
    take = Take(0.7)
    low, high = 350, 3000
    air = whoosh(0.6, high, low, 0.22) if back else whoosh(0.6, low, high, 0.22)
    # A second, softer layer a moment later on the other side, so it passes across.
    take.add(0, air, 0.5, -0.35)
    take.add(0.03, whoosh(0.55, high * 0.8, low, 0.3) if back else whoosh(0.55, low, high * 0.8, 0.3), 0.35, 0.35)
    return lp(take.wet(0.2), 5000)


def pop():
    """Small things popping in: badges, tags, avatars, notes, trivia's key words. 280ms, overshooting once. A low, soft
    bubble: it was an octave and then two higher, which Mason found too high both times."""
    take = Take(0.25)
    take.add(0, lp(blip(hz(52), 0.14, bend=1.9, decay=0.04), 1200), 0.5)
    return take.wet(0.12)


def appear():
    """Something that's simply there from one frame to the next, and a selection box snapping on."""
    take = Take(0.12)
    take.add(0, lp(tick(1500, 0.006, 0.2), 2500), 0.3)
    return take.wet(0.1)


def rise():
    """Big lettering and frames coming up into place: most of the move is over in 150ms. A soft pop with a click in
    it, and no note that rings: it was a mallet, which Mason heard as a ding."""
    take = Take(0.25)
    take.add(0, whoosh(0.1, 500, 1800, 0.7), 0.06)
    take.add(0.07, blip(hz(50), 0.09, bend=2.4, decay=0.022), 0.5)
    take.add(0.07, bp(noise(0.012), 900, 2600) * np.exp(-tt(0.012) / 0.003), 0.18)
    return take.wet(0.1)


def drop():
    """A clock or a cover dropping in: it lands at 312ms, bounces, and is still at 670ms. Low and soft, as a whole pile
    of them lands one after another. It had a falling whistle and a bell, which Mason found too high and jarring."""
    take = Take(0.9)
    take.add(0.312, lp(mallet(hz(57), 0.3), 1400), 0.4)
    take.add(0.312, kick(dur=0.15, top=90, low=55, decay=0.05, click=0.03, drive=1.1), 0.22)
    take.add(0.552, lp(mallet(hz(52), 0.2), 1100), 0.12)
    return take.wet(0.2)


def flash():
    """A color flickering between old and new before it settles. 380ms."""
    take = Take(0.45)
    for i, (note, loud) in enumerate(((45, 1.0), (57, 0.6), (45, 0.8), (57, 0.9))):
        buzz = bp(square(hz(note), 0.05, 0.3), 200, 1400)
        take.add(i * 0.095, fade(buzz, 0.002, 0.01), 0.12 * loud)
    return take.wet(0.12)


def poses(parts, length):
    """Something moving in stop motion, one pose every 120ms: a thud and a puff of air on each, louder and lower the
    further that pose moves. `parts` is how far along it is at each pose, from 0 to 1."""
    take = Take(length)
    last = 0
    for i, now in enumerate(parts):
        moved = now - last
        last = now
        take.add(i * SLOW, lp(mallet(hz(57 - round(now * 12)), 0.2), 1800), 0.12 + moved * 1.6)
        take.add(i * SLOW, whoosh(0.1, 900, 2400 - 1500 * now, 0.3), 0.05 + moved * 0.5)
    return take.wet(0.25, HALL)


def morph():
    """Clockboard's yellow closing into the stack of shapes: 11 poses of 120ms. It had five plucked notes rising over
    the last poses, which land just as "9+" comes up. Mason heard them as a flicker on it, so they're out."""
    return poses((0.019, 0.084, 0.206, 0.375, 0.558, 0.715, 0.833, 0.914, 0.965, 0.992, 1.0), 1.9)


def key():
    """One letter being typed, and one step of anything that counts or is edited. The one sound for all of it."""
    take = Take(0.05)
    take.add(0, bp(noise(0.02), 700, 2400) * np.exp(-tt(0.02) / 0.005), 0.25)
    take.add(0, lp(tick(1000, 0.004, 0.1), 2500), 0.12)
    return take.buf


def tap_down():
    """A finger going down on something: it shrinks and twists."""
    take = Take(0.12)
    take.add(0, blip(hz(57), 0.08, bend=1.7, decay=0.022), 0.5)
    return take.buf


def tap_up():
    """And lifting: it wobbles back in three poses of 70ms."""
    take = Take(0.35)
    for i, (note, loud) in enumerate(((57, 0.4), (61, 0.2), (57, 0.1))):
        take.add(i * POSE, blip(hz(note), 0.07, bend=0.75, decay=0.02), loud)
    return take.wet(0.15)


def soft(note, dur, cut=2600):
    """A warm, rounded note: keys and a mallet with the top taken off. Mason doesn't like bells, so nothing rings."""
    return lp(keys(hz(note), dur, 0.8) * 0.7 + mallet(hz(note), dur, 0.6) * 0.4, cut)


def right():
    """A right answer: up a fourth."""
    take = Take(0.9)
    take.add(0, soft(64, 0.3), 0.4)
    take.add(SLOW, soft(69, 0.6), 0.45)
    return take.wet(0.25, HALL)


def wrong():
    """A wrong one: down to a note that isn't in the key."""
    take = Take(0.7)
    take.add(0, lp(pluck(hz(64), 0.25, 1.6), 1800), 0.36)
    take.add(SLOW, lp(pluck(hz(58), 0.4, 1.6), 1500), 0.4)
    return take.wet(0.2)


def coin():
    """Coins being earned: two quick knocks, the second higher."""
    take = Take(0.6)
    take.add(0, soft(71, 0.12, 3200), 0.35)
    take.add(POSE, soft(76, 0.4, 3200), 0.4)
    return take.wet(0.2)


def vote():
    """A vote going in on the poll: a stamp. A soft thud and a click, and nothing with a note: it had two mallet notes
    on top, with a long echo, which Mason heard as a ding he didn't like."""
    take = Take(0.25)
    take.add(0, kick(dur=0.16, top=110, low=55, decay=0.05, click=0.1, drive=1.2), 0.4)
    take.add(0, bp(noise(0.015), 800, 2400) * np.exp(-tt(0.015) / 0.004), 0.2)
    return take.wet(0.1)


def score():
    """A game's score: up the scale a pose at a time, onto a chord."""
    take = Take(1.8)
    for i, note in enumerate((57, 61, 64, 69, 73)):
        take.add(i * POSE, soft(note, 0.3), 0.26 + i * 0.02, (i / 4 - 0.5) * 0.8)
    for note in (57, 64, 69, 73):
        take.add(5 * POSE, soft(note, 1.2, 2200), 0.16)
    return take.wet(0.3, HALL)


def cursor():
    """Someone's cursor darting in."""
    take = Take(0.3)
    take.add(0, blip(hz(73), 0.08, bend=0.6, decay=0.035), 0.22)
    take.add(0.07, lp(tick(1600, 0.005, 0.2), 2500), 0.08)
    return take.wet(0.15)


def note():
    """A note being stuck on the board."""
    take = Take(0.6)
    paper = sweep(noise(0.09), 7000, 900) * np.exp(-tt(0.09) / 0.025)
    take.add(0, paper, 0.3)
    take.add(0.015, mallet(hz(57), 0.35), 0.3)
    return take.wet(0.2)


def shuffle():
    """Cursors moving to new places, in a few poses, and the jumble title's letters sliding around."""
    take = Take(0.5)
    for i in range(4):
        take.add(i * SLOW * 0.75, shaker(0.08), 0.3 - i * 0.04, (-0.6, 0.6)[i % 2])
        take.add(i * SLOW * 0.75, tick(1800 + 300 * i, 0.006), 0.1, (-0.6, 0.6)[i % 2])
    return take.wet(0.15)


def squeak(low, high, dur, rough=0.35):
    """Something rubbery being pulled: a thin, nasal tone that slides from `low` to `high` Hz, catching and slipping
    as it goes. Kept under 1 kHz and rolled off on top, so it's a squeak and not a squeal."""
    t = tt(dur)
    freq = low * (high / low) ** (t / dur) * (1 + 0.012 * np.sin(2 * np.pi * 31 * t))
    src = saw(freq, dur)
    tone = peak(src, 1700, 5) * 0.6 + peak(src, 2800, 7) * 0.3 + src * 0.12
    # Stick and slip: it judders faster the higher it's pulled.
    judder = 1 - rough * (0.5 + 0.5 * np.sin(2 * np.pi * np.cumsum(freq / 11) / SR))
    return fade(lp(tone * judder, 4200) * np.sin(np.pi * t / dur) ** 0.6, 0.008, 0.02)


def crown():
    """The crown being pulled off your layer, a pose of 120ms at a time (`POSES` in `web/src/mocks/fm/heist.tsx`). It
    starts on pose 6: two test tugs, a pull that stretches and springs back, a harder one, then it pops loose. Twelve
    poses on, it lands on their layer with a knock. It was three rising notes as it landed."""
    take = Take(2.0)
    # Poses 6 and 7: the crown twitches one way, then the other.
    take.add(0, squeak(520, 640, 0.07), 0.3)
    take.add(SLOW, squeak(600, 500, 0.07), 0.26)
    # 8 and 9: the first pull, and your layer comes up with it.
    take.add(2 * SLOW, squeak(480, 820, 0.24), 0.5)
    # 10 and 11: it springs back.
    take.add(4 * SLOW, squeak(760, 520, 0.2, 0.2), 0.3)
    # 12: the hard pull.
    take.add(6 * SLOW, squeak(560, 980, 0.13, 0.5), 0.6)
    # 13: loose. A pop, and the layer drops back.
    take.add(7 * SLOW, blip(hz(57), 0.1, bend=2.2, decay=0.03), 0.6)
    take.add(7 * SLOW + 0.01, squeak(900, 600, 0.06, 0.1), 0.2)
    # 19 and 20: it lands on theirs, and settles.
    take.add(13 * SLOW, kick(dur=0.15, top=100, low=55, decay=0.05, click=0.05, drive=1.1), 0.35)
    take.add(13 * SLOW, bp(noise(0.015), 800, 2400) * np.exp(-tt(0.015) / 0.004), 0.2)
    take.add(14 * SLOW, lp(mallet(hz(52), 0.15), 1100), 0.12)
    return take.wet(0.15)


def start():
    """The Wrapped opening: a chord that swells, and a few soft notes up it."""
    take = Take(3.0)
    for note in (45, 57, 64, 71, 73):
        take.add(0, pad(hz(note), 2.6, 1500, attack=0.5, release=1.6), 0.1)
    for i, note in enumerate((57, 64, 69, 73)):
        take.add(0.25 + i * SLOW, soft(note, 1.0, 2200), 0.12, (i / 3 - 0.5) * 1.0)
    return take.wet(0.45, HALL)


def share():
    """The last screen, and Share."""
    take = Take(2.2)
    for i, note in enumerate((57, 64, 69, 73, 76)):
        take.add(i * 0.012, soft(note, 1.8, 2400), 0.18, (i / 4 - 0.5) * 0.9)
    return take.wet(0.4, HALL)


# Name, how to make it, and how loud its peak is (1 is as loud as a file can be).
EFFECTS = {
    "shove": (shove, 0.5),
    "shove-back": (lambda: shove(back=True), 0.5),
    "morph": (morph, 0.55),
    "rise": (rise, 0.5),
    "pop": (pop, 0.5),
    "appear": (appear, 0.3),
    "drop": (drop, 0.4),
    "flash": (flash, 0.3),
    "key": (key, 0.22),
    "tap-down": (tap_down, 0.5),
    "tap-up": (tap_up, 0.4),
    "right": (right, 0.6),
    "wrong": (wrong, 0.5),
    "coin": (coin, 0.55),
    "vote": (vote, 0.6),
    "score": (score, 0.65),
    "cursor": (cursor, 0.35),
    "note": (note, 0.5),
    "shuffle": (shuffle, 0.4),
    "crown": (crown, 0.55),
    "start": (start, 0.6),
    "share": (share, 0.6),
}
