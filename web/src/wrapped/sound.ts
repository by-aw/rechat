/**
 * The Wrapped's music and sound effects. The files are made by `scripts/sound/render.py`, and are in `public/sound`.
 *
 * A track is three layers that loop together: `bed` (chords), `groove` (drums and bass) and `top` (the tune). Each
 * screen has a mood, which says how loud each layer is, so the music builds and thins as you swipe. Under it is an
 * ambient bed without a beat, for the quiet screens.
 *
 * Sound is off unless the address says which track to play: `/?sound=liquid-glass`, the one Mason picked. Then a
 * start button comes first (`sound-gate.tsx`): browsers stay silent until something is pressed, and the press gives time
 * to load every file, so the music and the first screen begin together.
 */

import css from "./wrapped.module.css";

export const TRACKS = ["stop-motion", "outline", "liquid-glass", "clockwork"] as const;
export type Track = (typeof TRACKS)[number];

/**
 * `still` is `bed` without its dip on every kick. That dip is a beat of its own, which is still heard once the drums
 * are gone, so the last screen plays `still` in place of `bed` (Mason, Dec 25).
 */
export const LAYERS = ["bed", "groove", "top", "still"] as const;
export type Layer = (typeof LAYERS)[number] | "ambient";

export const EFFECTS = [
  "shove",
  "shove-back",
  "morph",
  "rise",
  "pop",
  "appear",
  "drop",
  "flash",
  "key",
  "tap-down",
  "tap-up",
  "right",
  "wrong",
  "coin",
  "vote",
  "score",
  "cursor",
  "note",
  "shuffle",
  "crown",
  "start",
  "share",
] as const;
export type Effect = (typeof EFFECTS)[number];

/** What a screen is like, which sets the mix. */
export type Mood = "cover" | "cursors" | "clockboard" | "made" | "trivia" | "music" | "notes" | "ending";

export type Mix = Record<Layer, number>;

/**
 * Mason picked liquid glass without the ambient bed and the tune (Dec 25), so no screen has those two. They're still
 * layers, for `/mocks/sound` and in case that changes.
 */
export const MIX: Record<Mood, Mix> = {
  cover: { ambient: 0, bed: 1, groove: 0, top: 0, still: 0 },
  cursors: { ambient: 0, bed: 1, groove: 0, top: 0, still: 0 },
  clockboard: { ambient: 0, bed: 1, groove: 1, top: 0, still: 0 },
  made: { ambient: 0, bed: 1, groove: 1, top: 0, still: 0 },
  // Mostly the drums, so the countdown is heard.
  trivia: { ambient: 0, bed: 0.6, groove: 1, top: 0, still: 0 },
  music: { ambient: 0, bed: 1, groove: 1, top: 0, still: 0 },
  // The cursor notes screen, which Mason calls the last one. The drums and bass fade out as it arrives, and the
  // chords carry on without the pulse of the kick, then fade low (`mood`).
  notes: { ambient: 0, bed: 0, groove: 0, top: 0, still: 1 },
  // What the notes screen fades to, kept.
  ending: { ambient: 0, bed: 0, groove: 0, top: 0, still: 0.25 },
};

/** The layers some screen plays. The Wrapped doesn't download the others. */
const USED = (["ambient", ...LAYERS] as Layer[]).filter((layer) => Object.values(MIX).some((mix) => mix[layer] > 0));

/** Every track is 16 bars at 125 BPM. A sixteenth note is 120ms, the length of one stop-motion pose. */
const BEAT = 0.48;
const LOOP = 16 * 4 * BEAT;
const AMBIENT = LOOP * 2;
/** Each looping file starts with this much of the loop's end, and ends with as much of its start. */
const LEAD = 0.25;

/** A major pentatonic, in semitones. The effects are tuned to it, and so is every track. */
const SCALE = [0, 2, 4, 7, 9];
const semitones = (step: number) => SCALE[step % 5] + 12 * Math.floor(step / 5);

const MUSIC = 0.8;
const AMBIENCE = 1.5;
/** Under the music, not on top of it: Mason wants it mellow. */
const SFX = 0.5;

/** The least time between two of the same effect, in seconds. Those not here: 0.03. */
const APART: Partial<Record<Effect, number>> = {
  key: 0.055,
  // A pile of clocks lands 110ms apart. Every other one is heard.
  drop: 0.2,
  shuffle: 0.45,
  flash: 0.3,
  shove: 0.3,
  "shove-back": 0.3,
};

let context: AudioContext | null = null;
let out: GainNode | null = null;
let effects: GainNode | null = null;
const gains = new Map<Layer, GainNode>();
const buffers = new Map<string, AudioBuffer>();
let playing: AudioBufferSourceNode[] = [];
let track: Track | null = null;
/** When the loops started, on the context's clock. */
let began = 0;
let mix: Mix = MIX.cover;
let wanted: Track | null = null;
/** Whether effects play. */
let live = false;

const lastPlayed = new Map<string, number>();
const climbs = new Map<string, { step: number; at: number }>();
let recent: number[] = [];

/** The track the address asks for, if any. */
export function asked(): Track | null {
  if (typeof window === "undefined") return null;
  const name = new URLSearchParams(window.location.search).get("sound");
  return TRACKS.find((track) => track === name) ?? null;
}

const loading = new Map<string, Promise<AudioBuffer | null>>();

/** Fetches a file and decodes it, once however often it's asked for. */
function load(path: string): Promise<AudioBuffer | null> {
  const had = loading.get(path);
  if (had) return had;
  const audio = context;
  if (!audio) return Promise.resolve(null);
  const wait = (async () => {
    try {
      const file = await fetch(`/sound/${path}`);
      if (!file.ok) return null;
      const buffer = await audio.decodeAudioData(await file.arrayBuffer());
      buffers.set(path, buffer);
      return buffer;
    } catch {
      return null;
    }
  })();
  loading.set(path, wait);
  return wait;
}

function setUp(): AudioContext {
  if (context) return context;
  context = new AudioContext({ latencyHint: "interactive" });
  // A limiter, for when a lot of effects land on a loud bar.
  const limiter = new DynamicsCompressorNode(context, { threshold: -6, knee: 6, ratio: 12, attack: 0.003, release: 0.2 });
  limiter.connect(context.destination);
  out = new GainNode(context, { gain: 1 });
  out.connect(limiter);
  effects = new GainNode(context, { gain: SFX });
  effects.connect(out);
  for (const layer of ["ambient", ...LAYERS] as Layer[]) {
    const gain = new GainNode(context, { gain: 0 });
    gain.connect(out);
    gains.set(layer, gain);
  }
  for (const name of EFFECTS) void load(`sfx/${name}.flac`);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) void context?.suspend();
    else if (track) void context?.resume();
  });
  return context;
}

function loop(buffer: AudioBuffer, layer: Layer, length: number, when: number) {
  const source = new AudioBufferSourceNode(context!, { buffer, loop: true, loopStart: LEAD, loopEnd: LEAD + length });
  source.connect(gains.get(layer)!);
  source.start(when, LEAD);
  playing.push(source);
}

function level(layer: Layer) {
  return mix[layer] * (layer === "ambient" ? AMBIENCE : MUSIC);
}

/** Moves each layer to where the mix has it. Layers come in on the next beat, and go out slowly. */
function settle(fast = false) {
  if (!context || !track) return;
  const now = context.currentTime;
  const beat = began + Math.ceil(Math.max(0, now - began) / BEAT) * BEAT;
  for (const [layer, gain] of gains) {
    const to = level(layer);
    const from = gain.gain.value;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(from, now);
    if (fast) gain.gain.linearRampToValueAtTime(to, now + 0.08);
    else if (layer === "ambient") gain.gain.linearRampToValueAtTime(to, now + 1.6);
    else if (to > from) {
      gain.gain.setValueAtTime(from, beat);
      gain.gain.linearRampToValueAtTime(to, beat + 0.03);
    } else gain.gain.linearRampToValueAtTime(to, now + 0.5);
  }
}

/**
 * Starts a track, or changes to another. It has to be called from a tap or a key the first time, or the browser keeps
 * it silent.
 */
export async function start(name: Track, only?: Layer[]) {
  wanted = name;
  const audio = setUp();
  void audio.resume();
  live = true;
  if (track === name) return;
  // `only` is for the Wrapped, which never changes track.
  const [ambient, ...layers] = await Promise.all([
    only && !only.includes("ambient") ? null : load("ambient.m4a"),
    ...LAYERS.map((layer) => (only && !only.includes(layer) ? null : load(`${name}/${layer}.m4a`))),
  ]);
  // Another one was asked for while this was loading.
  if (wanted !== name) return;
  const before = playing;
  playing = [];
  const fresh = track === null;
  track = name;
  began = audio.currentTime + 0.06;
  layers.forEach((buffer, i) => buffer && loop(buffer, LAYERS[i], LOOP, began));
  if (ambient) loop(ambient, "ambient", AMBIENT, began);
  for (const source of before) source.stop(began);
  if (fresh) for (const gain of gains.values()) gain.gain.value = 0;
  settle(!fresh);
}

export function stop() {
  clearTimeout(fading);
  live = false;
  wanted = null;
  track = null;
  for (const source of playing) source.stop();
  playing = [];
  for (const gain of gains.values()) gain.gain.value = 0;
}

/** Lets effects play without a track, for the page that plays them one by one. Call it from a tap, like `start`. */
export async function wake() {
  live = true;
  await setUp().resume();
}

/** Stops the music and leaves the effects on. */
export function hush() {
  stop();
  live = true;
}

/** Sets the mix for a screen. */
export function mood(name: Mood) {
  clearTimeout(fading);
  // The music plays out on the cursor notes screen (Mason, Dec 25): the drums and bass fade out as it arrives, then
  // the chords fade low, and stay there on the screen after it. Going back to an earlier screen brings it all back.
  if (name === "notes") {
    fadeTo(MIX.notes, BASS_OUT);
    fading = setTimeout(() => fadeTo(MIX.ending, FADE), FADE_AFTER * 1000);
  } else if (name === "ending") fadeTo(MIX.ending, BASS_OUT);
  else {
    mix = MIX[name];
    settle();
  }
}

/** How long the drums and bass take to fade out on the notes screen, in seconds. */
const BASS_OUT = 1.5;
/** How long the chords play on there, and how long they then take to fade to what `MIX.ending` leaves, in seconds. */
const FADE_AFTER = 2;
const FADE = 10;
let fading: ReturnType<typeof setTimeout> | undefined;

function fadeTo(to: Mix, seconds: number) {
  mix = to;
  if (!context) return;
  const now = context.currentTime;
  for (const [layer, gain] of gains) {
    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(gain.gain.value, now);
    gain.gain.linearRampToValueAtTime(level(layer), now + seconds);
  }
}

/** Sets the layers by hand, for the page that plays them one by one. */
export function levels(next: Partial<Mix>, fast = true) {
  mix = { ...mix, ...next };
  settle(fast);
}

type How = {
  /** Plays it higher each time, up the scale, while they keep coming. The name says which run it belongs to. */
  climb?: string;
  /** How far up the scale to play it, if it doesn't climb. */
  step?: number;
  gain?: number;
  /** In seconds. */
  delay?: number;
  /** The least time since the last one, in seconds, when a group of things should share one sound. */
  apart?: number;
};

/** Plays an effect once. Does nothing while sound is off, or when too many are playing at once. */
export function play(name: Effect, { climb, step = 0, gain = 1, delay = 0, apart }: How = {}) {
  if (!context || !effects || !live || context.state !== "running") return;
  const buffer = buffers.get(`sfx/${name}.flac`);
  if (!buffer) return;
  const now = context.currentTime;
  const group = name;
  if (now + delay - (lastPlayed.get(group) ?? -1) < (apart ?? APART[group as Effect] ?? 0.03)) return;
  // Skipping to the end of a screen starts everything on it at once.
  recent = recent.filter((at) => now - at < 0.15);
  if (recent.length >= 5) return;
  recent.push(now);
  lastPlayed.set(group, now + delay);

  if (climb) {
    const run = climbs.get(climb);
    step = run && now - run.at < 0.7 ? Math.min(run.step + 1, 4) : 0;
    climbs.set(climb, { step, at: now });
  }
  const source = new AudioBufferSourceNode(context, { buffer, playbackRate: 2 ** (semitones(step) / 12) });
  const volume = new GainNode(context, { gain });
  source.connect(volume).connect(effects);
  source.start(now + delay);
}

/**
 * One letter of typed text. Everything that types out or changes a step at a time has this one sound: typed lines,
 * the word a trivia question asks about, and numbers and words that count or are edited (Mason, Dec 25). There were
 * three of it at different pitches, picked at random, and a separate tick for counting.
 */
export function key() {
  play("key", { gain: 0.8 });
}

/** One step of a number or a word that counts or is edited. A step a second is trivia's timer, which is silent. */
export function counted(ms: number) {
  if (ms < 1000) key();
}

/** Only the class itself, without the ones it composes. */
const own = (name: string) => `.${name.split(" ")[0]}`;
const CURSOR = own(css.cursor);
const LOGO = own(css.logo);
const TAG = own(css.tagbox);
/** When a phone starts to leave, in ms: 65% of the 2760ms of `climb`. */
const CLIMB_OFF = 1800;
/** Things that move in a few poses. */
const STEPS = own(css.step);

/** Until when animations make no sound, in ms on the page's clock. */
let lulled = 0;

/**
 * Keeps the animations silent for a while, so one long effect is heard alone. Sounds that code asks for still play.
 * It's for clockboard folding into phone concepts: "y'all made" and "9+" come up and flicker pink while the shapes
 * close, and their sounds clashed with the fold's (Mason, Dec 25).
 */
export function lull(seconds: number) {
  lulled = performance.now() + seconds * 1000;
}

/** The name of a CSS module's animation, without what the build adds to it. */
const plain = (name: string) => name.split("__").pop()!.replace(/^.*-module-+/, "");

const onAnimation = (event: AnimationEvent) => {
  const target = event.target;
  if (!(target instanceof Element) || target.closest("[inert]")) return;
  if (performance.now() < lulled) return;
  // Trivia's timer, whose number pops in again every second.
  if (target.closest("[data-silent]")) return;
  // The cover's logo is silent: Mason hated its lines and points ticking and popping in (Dec 25).
  if (target.closest(LOGO)) return;
  const name = plain(event.animationName);
  if (name === "rise") {
    // The word a trivia question asks about sounds typed, like the text around it: a click for each letter.
    if (target.matches(TAG)) {
      // Three at most, done in 120ms: the answers come 260ms after the word, and a click for every letter of a long
      // word ran on into them.
      const letters = Math.min(target.textContent?.trim().length ?? 0, 3);
      for (let i = 0; i < letters; i++) setTimeout(key, i * 60);
    } else play("rise", { gain: 0.8 });
  }
  else if (name === "pop") {
    if (target.matches(CURSOR)) play("cursor");
    else play("pop", { gain: 0.8 });
  } else if (name === "appear") {
    // Something that rises or pops has this one too, and already made its sound.
    if (getComputedStyle(target).animationName.includes(",")) return;
    // The first three cursors show up while the screen is still swooshing in, and clashed with it.
    if (target.matches(CURSOR)) return;
    play("appear");
  } else if (name === "drop") play("drop", { gain: 0.6 });
  // Trivia's key words fall away with a swoosh, the one that goes down: no screen is swiped there to have its own.
  // Wrong answers and the jumble's letters fall silently.
  // There are nine, 50ms apart, and they share one: the usual gap let a second through.
  else if (name === "fall" && target.matches(TAG)) play("shove-back", { gain: 0.8, apart: 1.5 });
  // The phones of phone concepts slide up into a stack, and 1.8s later up and away. One swoosh for each, for the lot.
  else if (name === "climb") {
    play("shove", { gain: 0.8, apart: 1.5 });
    setTimeout(() => {
      // Not if the screen was skipped or left in the meantime.
      const moving = target.isConnected && target.getAnimations().some((animation) => animation.playState === "running");
      if (moving) play("shove", { gain: 0.8, apart: 1.5 });
    }, CLIMB_OFF);
  }
  else if (name === "flash" || name === "flick-pink") play("flash");
  // "pan" is a room of a screen sliding in, and "uncover" the pink on the pings.
  else if (name === "pan" || name === "uncover") play("shove", { gain: 0.8 });
};

const onTransition = (event: TransitionEvent) => {
  const target = event.target;
  if (!(target instanceof Element) || target.closest("[inert], [data-silent]")) return;
  // Only cursors, as they move in a few poses. Cards, letters and bars that move the same way are silent (Mason, Dec 25).
  if (target.matches(CURSOR) && target.matches(STEPS) && ["transform", "left", "top"].includes(event.propertyName))
    play("shuffle", { gain: 0.7 });
};

/**
 * Gets everything ready, then starts the track and the opening sound together. It's called from the press of the start
 * button, and the Wrapped only begins once it's done, so nothing is late or missing on the first screens.
 */
export async function begin(name: Track) {
  const audio = setUp();
  // Straight away, while the browser still counts this as the press.
  const awake = audio.resume();
  await Promise.all([awake, ...EFFECTS.map((effect) => load(`sfx/${effect}.flac`))]);
  await start(name, USED);
  play("start", { delay: 0.06 });
}

/**
 * Makes the animations in `root` heard: each kind has its effect, played as it starts. Nothing sounds until `begin`.
 * Returns how to stop listening.
 */
export function listen(root: HTMLElement): () => void {
  const done = new AbortController();
  const { signal } = done;
  root.addEventListener("animationstart", onAnimation, { signal });
  root.addEventListener("transitionrun", onTransition, { signal });
  return () => done.abort();
}
