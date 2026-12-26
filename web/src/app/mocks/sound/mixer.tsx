"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { hush, levels, MIX, mood, play, start, stop, wake, type Effect, type Layer, type Mix, type Mood, type Track } from "@/wrapped/sound";

const ABOUT: Record<Track, { line: string; hue: string }> = {
  "stop-motion": {
    line: "Bouncy and staccato, with a clock ticking between the beats. The closest to a Config film.",
    hue: "var(--color-yellow)",
  },
  outline: {
    line: "Two-step drums, a sliding bass and a synth that sings its notes. The one with attitude.",
    hue: "var(--color-atelier)",
  },
  "liquid-glass": {
    line: "Half-time and soft: pads under an arpeggio of glass. Mason's pick, without the ambient bed and the tune.",
    hue: "var(--color-sky)",
  },
  clockwork: {
    line: "The drums are a clock being wound and the tune is a music box. The silliest.",
    hue: "var(--color-green)",
  },
};

const LAYER_NAMES: Record<Layer, string> = {
  ambient: "Ambient",
  bed: "Bed (chords)",
  groove: "Groove (drums, bass)",
  top: "Top (tune)",
  still: "Chords without the pulse",
};

const MOODS: [Mood, string][] = [
  ["cover", "Cover"],
  ["cursors", "Cursors"],
  ["clockboard", "Clockboard"],
  ["made", "Phone concepts"],
  ["trivia", "Trivia"],
  ["music", "Music"],
  ["notes", "Notes"],
  ["ending", "Ending"],
];

/** Each effect and what it goes with. Those in `CLIMBS` go up the scale when they come one after another. */
const EFFECTS: [Effect, string][] = [
  ["start", "The Wrapped opens, on the first tap"],
  ["shove", "A swipe to the next screen, and the phones sliding up: a swoosh"],
  ["shove-back", "A swipe back, and trivia's key words falling away: the swoosh, going down"],
  ["morph", "Clockboard folds into phone concepts"],
  ["rise", "Big lettering and frames come up into place"],
  ["pop", "Badges, tags, avatars and notes pop in"],
  ["appear", "Something is simply there"],
  ["cursor", "A cursor darts in"],
  ["key", "One letter of anything that types out or counts"],
  ["drop", "A clock or a cover drops in and bounces"],
  ["flash", "A color flickers before it settles"],
  ["shuffle", "Cursors move to new places"],
  ["right", "A right answer"],
  ["wrong", "A wrong answer"],
  ["coin", "Coins are earned"],
  ["vote", "A vote on the poll"],
  ["score", "A game's score"],
  ["crown", "The crown is pulled loose, squeaking, and lands"],
  ["note", "A note is stuck on the board"],
  ["tap-down", "A finger goes down on something"],
  ["tap-up", "And lifts"],
  ["share", "The last screen"],
];
const CLIMBS = new Set<Effect>();

const button =
  "rounded-full border border-white/25 px-4 py-2 text-left transition-transform duration-75 active:scale-95 aria-pressed:border-transparent aria-pressed:bg-white aria-pressed:text-black";

export function Mixer({ names }: { names: Record<string, ReactNode> }) {
  const [track, setTrack] = useState<Track | null>(null);
  const [mix, setMix] = useState<Mix>(MIX.music);
  const [screen, setScreen] = useState<Mood | null>("music");

  useEffect(() => stop, []);

  const toggle = (name: Track) => {
    if (track === name) {
      hush();
      setTrack(null);
      return;
    }
    void start(name);
    levels(mix);
    setTrack(name);
  };

  const layer = (name: Layer) => {
    const next = { ...mix, [name]: mix[name] > 0 ? 0 : 1 };
    setMix(next);
    setScreen(null);
    levels(next);
  };

  const show = (name: Mood) => {
    setMix(MIX[name]);
    setScreen(name);
    mood(name);
  };

  return (
    <>
      <section className="flex flex-col gap-5">
        <h2 className="font-mono text-sm text-white/60">Tracks</h2>
        <ul className="grid gap-4 sm:grid-cols-2">
          {(Object.keys(ABOUT) as Track[]).map((name) => (
            <li
              key={name}
              className="flex flex-col gap-4 rounded-3xl bg-charcoal p-6"
              style={{ outline: track === name ? `2px solid ${ABOUT[name].hue}` : undefined }}
            >
              <h3 className="text-[2rem] leading-none" style={{ color: ABOUT[name].hue }}>
                {names[name]}
              </h3>
              <p className="grow text-white/80">{ABOUT[name].line}</p>
              <div className="flex flex-wrap items-center gap-3">
                <button type="button" className={button} aria-pressed={track === name} onClick={() => toggle(name)}>
                  {track === name ? "Stop" : "Play"}
                </button>
                <Link href={`/?sound=${name}`} className="underline underline-offset-4">
                  Hear it in the Wrapped
                </Link>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="flex flex-col gap-5">
        <h2 className="font-mono text-sm text-white/60">Layers</h2>
        <p className="max-w-2xl text-white/70">
          A track is three layers that loop together, over the ambient bed. Each screen has its own mix, so the music
          builds and thins as you swipe. A layer comes in on the next beat.
        </p>
        <div className="flex flex-wrap gap-3">
          {(Object.keys(LAYER_NAMES) as Layer[]).map((name) => (
            <button key={name} type="button" className={button} aria-pressed={mix[name] > 0} onClick={() => layer(name)}>
              {LAYER_NAMES[name]}
            </button>
          ))}
        </div>
        <h3 className="mt-2 text-white/70">The mix on each screen</h3>
        <div className="flex flex-wrap gap-3">
          {MOODS.map(([name, label]) => (
            <button key={name} type="button" className={button} aria-pressed={screen === name} onClick={() => show(name)}>
              {label}
            </button>
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-5">
        <h2 className="font-mono text-sm text-white/60">Sound effects</h2>
        <p className="max-w-2xl text-white/70">
          Each is timed to its animation.
        </p>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {EFFECTS.map(([name, when]) => (
            <li key={name}>
              <button
                type="button"
                className={`${button} flex w-full flex-col gap-1 rounded-2xl`}
                onClick={() => {
                  void wake().then(() => play(name, CLIMBS.has(name) ? { climb: name } : {}));
                }}
              >
                <span className="font-mono text-sm">{name}</span>
                <span className="text-sm text-white/60">{when}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
