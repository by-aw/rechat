"""
Renders the Wrapped's music and sound effects.

    python3 scripts/sound/render.py            everything
    python3 scripts/sound/render.py clockwork  one track (or: ambient, sfx)

Needs numpy, scipy and ffmpeg. Writes:

    web/public/sound/<track>/{bed,groove,top}.m4a   the layers the site plays
    web/public/sound/ambient.m4a
    web/public/sound/sfx/<name>.flac
    sound/previews/<track>.m4a                      each track played through as the site would, to listen to or send
"""

import subprocess
import sys
from pathlib import Path

import numpy as np
from scipy.io import wavfile

sys.path.insert(0, str(Path(__file__).parent))

from sfx import EFFECTS  # noqa: E402
from synth import SR, fade, hp, limiter_gain, peak_db, rms_db  # noqa: E402
from tracks import BAR, LAYERS, TRACKS, ambient  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
PUBLIC = ROOT / "web" / "public" / "sound"
PREVIEWS = ROOT / "sound" / "previews"
TEMP = ROOT / "sound" / ".temp"

# Each looping file has this much of the loop's end before it and of its start after it. The site loops between the two,
# so the seam is clean even if a browser adds a few ms of silence when it decodes the file.
LEAD = 0.25

# How loud the three layers are together, and the ambient bed, as RMS in dB below full.
LOUD = -17.5
QUIET = -27.0


def save_wav(path, audio):
    path.parent.mkdir(parents=True, exist_ok=True)
    wavfile.write(path, SR, (np.clip(audio, -1, 1) * 32767).astype(np.int16))


def save_m4a(path, audio, rate="192k"):
    TEMP.mkdir(parents=True, exist_ok=True)
    wav = TEMP / (path.stem + ".wav")
    save_wav(wav, audio)
    path.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(
        ["ffmpeg", "-y", "-loglevel", "error", "-i", str(wav), "-c:a", "aac", "-b:a", rate, "-movflags", "+faststart", str(path)],
        check=True,
    )
    wav.unlink()


def save_flac(path, audio):
    """Smaller than a WAV and just as exact: an effect has to start on the sample, which AAC can't promise."""
    TEMP.mkdir(parents=True, exist_ok=True)
    wav = TEMP / (path.stem + ".wav")
    save_wav(wav, audio)
    path.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(wav), "-c:a", "flac", "-compression_level", "8", str(path)], check=True)
    wav.unlink()


def padded(loop):
    n = int(LEAD * SR)
    return np.concatenate([loop[-n:], loop, loop[:n]])


def tone(audio):
    """Takes out the rumble no speaker plays, and lifts the top a little, as most people will hear this on a phone."""
    audio = hp(audio, 32)
    return audio + 0.45 * hp(audio, 3000, 1)


def master(stems, target, shape=True, also=None):
    """Brings the layers to `target` together, and keeps their sum under the ceiling. Each gets the same gain. `also`
    gets it too, without counting toward the sum: something that plays in place of a layer."""
    if shape:
        stems = {name: tone(audio) for name, audio in stems.items()}
    total = sum(stems.values())
    gain = 10 ** ((target - rms_db(total)) / 20)
    held = limiter_gain(total * gain)
    out = {name: audio * gain * held for name, audio in stems.items()}
    if also is not None:
        return out, (tone(also) if shape else also) * gain * held
    return out


# The preview goes through a track the way the Wrapped does: which layers play, for how many bars.
STORY = [
    ("bed", 4),
    ("bed top", 4),
    ("bed groove", 8),
    ("bed groove top", 16),
    ("bed top", 4),
    ("bed groove top", 12),
]


def preview(stems):
    loop = len(next(iter(stems.values())))
    bar = int(round(BAR * SR))
    total = sum(bars for _, bars in STORY) * bar
    out = np.zeros((total + SR * 3, 2))
    ramp = int(0.03 * SR)
    for name in LAYERS:
        level = np.zeros(total)
        at = 0
        for layers, bars in STORY:
            if name in layers.split():
                level[at : at + bars * bar] = 1
            at += bars * bar
        level = np.convolve(level, np.ones(ramp) / ramp, mode="same")
        tiled = np.tile(stems[name], (total // loop + 1, 1))[:total]
        out[:total] += tiled * level[:, None]
    # It rings out on the first half second of the loop, faded.
    tail = sum(stems.values())[: SR * 3] * np.linspace(1, 0, SR * 3)[:, None] ** 3 * 0.5
    out[total:] = tail
    return out


def render_track(name):
    raw, still = TRACKS[name]()
    stems, still = master(raw, LOUD, also=still)
    total = sum(stems.values())
    print(f"{name}: {len(total) / SR:.2f}s, rms {rms_db(total):.1f} dB, peak {peak_db(total):.1f} dB")
    for layer, audio in stems.items():
        print(f"  {layer}: rms {rms_db(audio):.1f} dB, peak {peak_db(audio):.1f} dB")
        save_m4a(PUBLIC / name / f"{layer}.m4a", padded(audio))
    print(f"  still: rms {rms_db(still):.1f} dB, peak {peak_db(still):.1f} dB")
    save_m4a(PUBLIC / name / "still.m4a", padded(still))
    save_m4a(PREVIEWS / f"{name}.m4a", preview(stems))


def render_ambient():
    audio = master({"all": ambient()}, QUIET, shape=False)["all"]
    print(f"ambient: {len(audio) / SR:.2f}s, rms {rms_db(audio):.1f} dB, peak {peak_db(audio):.1f} dB")
    save_m4a(PUBLIC / "ambient.m4a", padded(audio), "160k")
    save_m4a(PREVIEWS / "ambient.m4a", fade(audio, 2.0, 3.0), "160k")


def render_sfx():
    sheet = []
    for name, (make, peak) in EFFECTS.items():
        audio = make()
        audio = fade(audio / np.abs(audio).max() * peak, 0.0005, 0.02)
        print(f"sfx {name}: {len(audio) / SR * 1000:.0f}ms, rms {rms_db(audio):.1f} dB")
        save_flac(PUBLIC / "sfx" / f"{name}.flac", audio)
        sheet += [audio, np.zeros((int(0.35 * SR), 2))]
    # All of them in a row, to listen through.
    save_m4a(PREVIEWS / "sfx.m4a", np.concatenate(sheet))


if __name__ == "__main__":
    wanted = sys.argv[1:] or [*TRACKS, "ambient", "sfx"]
    for name in wanted:
        if name == "ambient":
            render_ambient()
        elif name == "sfx":
            render_sfx()
        else:
            render_track(name)
