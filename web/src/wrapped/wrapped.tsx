"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentType,
  type PointerEvent,
  type UIEvent,
  type WheelEvent,
} from "react";
import { flushSync } from "react-dom";
import { musicScenes } from "@/mocks/fm/scenes";
import type { Story } from "@/mocks/fm/story";
import { youScenes } from "@/mocks/you/scenes";
import type { Story as You } from "@/mocks/you/story";
import { Clockboard } from "./clockboard";
import { Cover } from "./cover";
import { Cursors } from "./cursors";
import { Ending } from "./ending";
import { Made } from "./made";
import { Notes } from "./notes";
import { BLACK, cx, makeSkips, SkipsContext, StageContext, vars, type Skips, type Stage } from "./parts";
import { listen, lull, mood, play, type Mood } from "./sound";
import { SoundGate } from "./sound-gate";
import { tap } from "./tap";
import { Trivia } from "./trivia";
import type { Lines } from "./type";
import css from "./wrapped.module.css";

/** The size of a frame in the Figma file. Everything inside is placed in these units. */
const WIDTH = 1092;
const HEIGHT = 2197;

/** The size of an iPhone, in CSS pixels. On anything bigger than a phone, the page is this size at most. */
const PHONE = { width: 402, height: 874 };
/** The widest screen that counts as a phone. The page fills those. */
const WIDEST = 480;

/** Screens that play one after another. The numbers in the rest are places in `scenes`. */
export type Sequence<L> = {
  scenes: ComponentType<{ lines: L; morph: boolean }>[];
  /** The ones with a button along the bottom edge. Its color goes on behind the browser's bar there. */
  floored?: number[];
  /** The ones with the file bar along the top edge, which goes on behind the status bar. */
  ceiled?: number[];
  /** The ones that grow out of the background of the one before them. */
  morphs?: number[];
  /** What each one is like, which sets the music's mix. One without it gets the whole track. */
  moods?: Mood[];
  /** What each one is called in a link: `?at=trivia` opens on that screen. */
  names?: string[];
};

/** How long one screen takes to shove the last one off, with a little to spare. */
const SHOVE = 610;

/** How long the last screen stays when the next one grows out of it, with a little to spare. */
const MORPH = 850;

/** How close to the top edge a screen coming up from below counts as touching it. The end of a glide is very slow. */
const TOUCH = 12;

/**
 * The screens, in order, with the member's music after trivia, then them and the others. Several frames that follow each other in Figma are one
 * screen that plays through them.
 */
function sequence(story: Story, them: You): Sequence<Lines> {
  const before: Sequence<Lines>["scenes"] = [Cover, Cursors, Clockboard, Made, Trivia];
  const music = musicScenes(story);
  const you = youScenes(them);
  const scenes = [...before, ...music.scenes, ...you.scenes, Notes, Ending];
  const placed = (index: number) => before.length + index;
  return {
    scenes,
    floored: [scenes.indexOf(Notes), scenes.indexOf(Ending)],
    ceiled: [scenes.indexOf(Cursors), ...music.ceiled.map(placed)],
    // Clockboard's yellow background turns into the shapes of phone concepts.
    morphs: [scenes.indexOf(Made), ...music.morphs.map(placed)],
    names: ["cover", "cursors", "clockboard", "concepts", "trivia", ...music.names, ...you.names, "notes", "ending"],
    moods: ["cover", "cursors", "clockboard", "made", "trivia", ...[...music.scenes, ...you.scenes].map(() => "music" as const), "notes", "ending"],
  };
}

/** `morph` is whether it grew out of the screen before it. It's kept, so nothing plays again once that's done. */
type Showing = { index: number; id: number; morph: boolean; skips: Skips };

/** The list that a touch or the pointer is in, if any. A swipe there scrolls it, until it's at the top. */
const listAt = (target: EventTarget | null) =>
  target instanceof Element ? target.closest("[data-scrolls]") : null;
const atTop = (list: Element) => list.scrollTop < 1;

/** What shows after `now`. */
function follow(now: Showing, index: number, morphs: number[]): Showing {
  return {
    index,
    id: now.id + 1,
    morph: morphs.includes(index) && now.index === index - 1,
    skips: makeSkips(),
  };
}

/** Jumps to where the screen stops by itself: at "Swipe", or at something to answer. */
function skip(scene: HTMLElement, skips: Skips) {
  // What shows up at the end can play something of its own, so that's skipped too. No screen goes nearly this deep.
  for (let round = 0; round < 10; round++) {
    const jumps = skips.take();
    if (jumps.length === 0) break;
    flushSync(() => jumps.forEach((jump) => jump()));
  }
  for (const animation of scene.getAnimations({ subtree: true })) {
    const { effect } = animation;
    // The slide from one screen or room to the next goes on, and so does what never ends. Those with an id answer a touch.
    if (animation.id || !(effect instanceof KeyframeEffect) || effect.target === scene) continue;
    if (effect.target?.hasAttribute("data-slides")) continue;
    if (effect.getComputedTiming().endTime !== Infinity) animation.finish();
  }
}

function onResize(notify: () => void) {
  window.addEventListener("resize", notify);
  return () => window.removeEventListener("resize", notify);
}

/** For when a sequence has none. It stays the same object, as the player's callbacks depend on it. */
const NONE: number[] = [];

export function Wrapped({
  music,
  you,
  ...props
}: {
  lines: Lines;
  music: Story;
  you: You;
  /** Brings in the fonts, which are loaded by the page. */
  className?: string;
}) {
  // Made once, or every screen would start over.
  const [screens] = useState(() => sequence(music, you));
  return <Player {...props} sequence={screens} />;
}

/** Plays any sequence. `sequence` has to stay the same object from one render to the next. */
export function Player<L>(props: { lines: L; className?: string; sequence: Sequence<L> }) {
  return (
    <SoundGate className={props.className}>
      <Screens {...props} />
    </SoundGate>
  );
}

function Screens<L>({
  lines,
  className,
  sequence,
}: {
  lines: L;
  className?: string;
  sequence: Sequence<L>;
}) {
  const { scenes, floored: floors = [], ceiled: ceilings = [], morphs = NONE, moods, names } = sequence;
  // Nothing shows until we know the size of the screen, which the server doesn't.
  const size = useSyncExternalStore(
    onResize,
    () => `${window.innerWidth} ${window.innerHeight}`,
    () => null,
  );

  const [view, setView] = useState<{
    now: Showing;
    last: Showing | null;
    dir: 1 | -1;
  }>(() => ({
    now: { index: 0, id: 0, morph: false, skips: makeSkips() },
    last: null,
    dir: 1,
  }));
  const [earned, setEarned] = useState<Record<string, number>>({});
  const [mine, setMine] = useState<string[]>([]);
  const [tone, setTone] = useState(BLACK);
  const open = useRef(new Set<object>());
  const quiet = useRef(0);
  /** Until when wheel events still belong to a push that scrolled a list. */
  const rolling = useRef(0);
  /** The list that was scrolled down when last seen. The browser can scroll it before the wheel event gets here. */
  const deep = useRef<Element | null>(null);
  const press = useRef<number | null>(null);

  const goTo = useCallback((index: number) => {
    setView((view) =>
      view.last || index === view.now.index || !scenes[index]
        ? view
        : {
            now: follow(view.now, index, morphs),
            last: view.now,
            dir: index > view.now.index ? 1 : -1,
          },
    );
  }, [scenes, morphs]);

  const step = useCallback((by: 1 | -1) => {
    setView((view) => {
      const index = view.now.index + by;
      return view.last || !scenes[index]
        ? view
        : { now: follow(view.now, index, morphs), last: view.now, dir: by };
    });
  }, [scenes, morphs]);

  const incoming = useRef<HTMLElement>(null);
  const { skips } = view.now;
  const sliding = view.last !== null;
  /**
   * Swiping goes on while the screen says so, by showing "Swipe". Before that, or while the screen is still sliding in,
   * it skips to the end of what's playing. Going back always works.
   */
  const swipe = useCallback(
    (by: 1 | -1) => {
      if (by === -1 || (open.current.size > 0 && !sliding)) step(by);
      else if (incoming.current) skip(incoming.current, skips);
    },
    [step, skips, sliding],
  );

  // Pulling down a list that's at the top goes back. The browser would take that as a scroll and bounce the list, so it
  // has to be stopped from the first move, which React's own touchmove can't do as it's passive.
  useEffect(() => {
    const onTouchMove = (event: TouchEvent) => {
      if (press.current === null || event.touches.length > 1) return;
      if (!event.cancelable || !listAt(event.target)) return;
      if (event.touches[0].clientY > press.current) event.preventDefault();
    };
    document.addEventListener("touchmove", onTouchMove, { passive: false });
    return () => document.removeEventListener("touchmove", onTouchMove);
  }, []);

  // Heard once the start button has been pressed. See sound.ts.
  useEffect(() => listen(document.body), []);
  const shown = useRef(0);
  // A link can open on a screen: `?at=trivia`. It's for checking one screen without swiping to it, and it shows
  // without sliding in or its swoosh. After the first render, as the server doesn't know the address.
  useLayoutEffect(() => {
    const at = names?.indexOf(new URLSearchParams(window.location.search).get("at") ?? "") ?? -1;
    if (at < 1) return;
    shown.current = 1;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setView({ now: { index: at, id: 1, morph: false, skips: makeSkips() }, last: null, dir: 1 });
  }, [names]);
  const { id, index } = view.now;
  useEffect(() => {
    const name = moods?.[index] ?? "music";
    mood(name);
    if (shown.current === id) return;
    shown.current = id;
    // The fold's sound is for clockboard turning into phone concepts. The hours screens hand over too, but nothing
    // folds there: the number counts down a little later, with only the typing clicks of its steps.
    const folds = view.now.morph && name === "made";
    if (folds) play("morph");
    else if (!view.now.morph) play(view.dir === 1 ? "shove" : "shove-back");
    // The fold is 1.9s of sound, and what comes up behind the shapes meanwhile stays out of its way.
    if (folds) lull(2.2);
    if (name === "ending") play("share", { delay: 0.55 });
    // Only when the screen changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const leaving = view.last?.id;
  const morphing = view.now.morph;
  useEffect(() => {
    if (leaving === undefined) return;
    const timer = setTimeout(
      () => setView((view) => ({ ...view, last: null })),
      morphing ? MORPH : SHOVE,
    );
    return () => clearTimeout(timer);
  }, [leaving, morphing]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLInputElement) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (["ArrowDown", "PageDown", " "].includes(event.key)) swipe(1);
      else if (["ArrowUp", "PageUp"].includes(event.key)) swipe(-1);
      // A number jumps straight to that screen, for looking at one without playing the rest.
      else if (/^[1-9]$/.test(event.key)) goTo(Number(event.key) - 1);
      else return;
      event.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [swipe, goTo]);

  // These stay the same from one render to the next, so a screen's effects don't run again when coins change.
  const next = useCallback(() => step(1), [step]);
  const gate = useCallback((token: object, on: boolean) => {
    if (on) open.current.add(token);
    else open.current.delete(token);
  }, []);
  const paid = useRef(new Set<string>());
  const earn = useCallback((key: string, coins: number, quiet = false) => {
    if (coins > 0 && !quiet && !paid.current.has(key)) {
      paid.current.add(key);
      // After the sound of the right answer.
      play("coin", { delay: 0.3 });
    }
    setEarned((earned) =>
      earned[key] === coins ? earned : { ...earned, [key]: coins },
    );
  }, []);
  const leave = useCallback((note: string) => {
    setMine((mine) => [note, ...mine]);
  }, []);

  const stage = useMemo<Stage>(
    () => ({
      index: view.now.index,
      count: scenes.length,
      next,
      goTo,
      gate,
      coins: Object.values(earned).reduce((sum, coins) => sum + coins, 0),
      earn,
      mine,
      leave,
      paint: setTone,
    }),
    [view.now.index, next, goTo, gate, earn, leave, earned, mine, scenes],
  );

  const [screenWidth, screenHeight] = (size ?? "0 0").split(" ").map(Number);
  // A phone's whole screen is used. The frame rarely fits it exactly, so its backgrounds go on to the edges. Anywhere
  // else the page is the size of an iPhone, or smaller if the window is, and stands in the middle, on black.
  const fills = screenWidth <= WIDEST && screenWidth < screenHeight;
  const fit = Math.min(1, screenWidth / PHONE.width, screenHeight / PHONE.height);
  const width = fills ? screenWidth : PHONE.width * fit;
  const height = fills ? screenHeight : PHONE.height * fit;

  // Only once they're in place, or the strips along the edges would be there before them.
  const settled = (indexes: number[]) =>
    fills &&
    [view.last, view.now].every(
      (showing) => !showing || indexes.includes(showing.index),
    );
  const floored = settled(floors);
  const ceiled = settled(ceilings);
  const ceiling = useRef<HTMLDivElement>(null);

  // A screen that comes up from below gets to the status bar last, so the color there stays until it does.
  const rising = fills && leaving !== undefined && view.dir === 1 && !morphing;
  const [top, setTop] = useState(BLACK);
  useEffect(() => {
    let frame = 0;
    const look = () => {
      const scene = incoming.current;
      const stage = scene?.parentElement;
      const left =
        rising && scene && stage
          ? scene.getBoundingClientRect().top - stage.getBoundingClientRect().top
          : 0;
      if (left > TOUCH) frame = requestAnimationFrame(look);
      else setTop(tone);
    };
    frame = requestAnimationFrame(look);
    return () => cancelAnimationFrame(frame);
  }, [tone, rising]);
  const held = rising && !ceiled && top !== tone;

  // The page itself has the color too, as phones show it behind their bars: newer Safaris take it from the page, and
  // older ones and Chrome from the theme color.
  useEffect(() => {
    document.body.style.background = fills ? tone : BLACK;
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute(
        "content",
        getComputedStyle(ceiling.current ?? document.body).backgroundColor,
      );
  }, [tone, fills, ceiled, held]);
  useEffect(() => () => void (document.body.style.background = ""), []);

  if (!size) return <div className={cx(css.viewport, className)} />;

  const scale = Math.min(width / WIDTH, height / HEIGHT);
  // What's left above and below the frame on a screen that's taller than it, in the frame's units.
  const pad = Math.max(0, (height / scale - HEIGHT) / 2);
  // And to its left and right.
  const side = Math.max(0, (width / scale - WIDTH) / 2);

  const onScroll = (event: UIEvent) => {
    const list = listAt(event.target);
    if (!list) return;
    deep.current = atTop(list) ? null : list;
    rolling.current = event.timeStamp + 200;
  };

  const onWheel = (event: WheelEvent) => {
    const list = listAt(event.target);
    if (list) {
      // A push that scrolls up to the top stops there. Going back takes a new one.
      const scrolled = deep.current === list || !atTop(list);
      deep.current = atTop(list) ? null : list;
      if (scrolled || event.deltaY > 0 || event.timeStamp < rolling.current) {
        rolling.current = event.timeStamp + 200;
        return;
      }
    }
    if (Math.abs(event.deltaY) < 24) return;
    // One push of a trackpad sends wheel events for a second or so, and should move one screen.
    if (event.timeStamp < quiet.current) return;
    quiet.current = event.timeStamp + 900;
    swipe(event.deltaY > 0 ? 1 : -1);
  };

  const onDown = (event: PointerEvent) => {
    if (event.button === 0) tap(event.target);
    const list = listAt(event.target);
    press.current = list && !atTop(list) ? null : event.clientY;
  };

  const onUp = (event: PointerEvent) => {
    if (press.current === null) return;
    const moved = event.clientY - press.current;
    press.current = null;
    if (Math.abs(moved) > 48) swipe(moved < 0 ? 1 : -1);
  };

  return (
    <StageContext value={stage}>
      <main
        className={cx(css.viewport, className)}
        onWheel={onWheel}
        onScrollCapture={onScroll}
        onPointerDown={onDown}
        onPointerUp={onUp}
        onPointerCancel={() => (press.current = null)}
      >
        <div
          className={css.frame}
          style={{ width: (WIDTH + side * 2) * scale, height }}
        >
          <div
            className={css.stage}
            style={{
              transform: `translate(${side * scale}px, ${pad * scale}px) scale(${scale})`,
              ...vars({ "pad-y": pad, "pad-x": side, dir: view.dir }),
            }}
          >
            {[view.last, view.now].map((showing) => {
              if (!showing) return null;
              const Scene = scenes[showing.index];
              const moving = view.last !== null;
              return (
                <section
                  key={showing.id}
                  ref={showing === view.now ? incoming : undefined}
                  className={cx(
                    css.scene,
                    moving &&
                      (view.now.morph
                        ? showing === view.last && css.dissolve
                        : showing === view.now
                          ? css.enter
                          : css.leave),
                  )}
                  inert={showing !== view.now}
                >
                  <SkipsContext value={showing.skips}>
                    <Scene lines={lines} morph={showing.morph} />
                  </SkipsContext>
                </section>
              );
            })}
          </div>
        </div>
        {ceiled && <div key="bar" ref={ceiling} className={css.ceiling} aria-hidden />}
        {held && (
          <div key="held" ref={ceiling} className={css.ceiling} style={{ background: top }} aria-hidden />
        )}
        {floored && <div className={css.floor} aria-hidden />}
      </main>
    </StageContext>
  );
}
