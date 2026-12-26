"use client";

import { use, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import { Advance } from "./advance";
import { STEP } from "./editor-order";
import styles from "./editor.module.css";

/** Where the last screen left the timeline, so this one can carry on from there. */
let left: number | null = null;

const EASE = "cubic-bezier(0.23, 1, 0.32, 1)";
const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

function Arrow({ back = false, onClick }: { back?: boolean; onClick?: () => void }) {
  return (
    <button type="button" aria-label={back ? "Back" : "Next"} disabled={!onClick} onClick={onClick} className="grid size-11 place-items-center text-white outline-white focus-visible:outline-2 disabled:text-white/25">
      <svg aria-hidden viewBox="0 0 24 24" className={`size-6 ${back ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth={2.6}>
        <path d="M3 12h17M13 5l7 7-7 7" />
      </svg>
    </button>
  );
}

type ScrubProps = {
  /** Which clip is under the playhead. */
  index: number;
  /** The screen before this one, if there is one. */
  back?: string;
  /** Whether there's a screen after this one. */
  more: boolean;
  animate: boolean;
  /** The lanes and the clips. */
  children: ReactNode;
};

/**
 * The timeline: clips that slide under a playhead in the middle. Drag it or press an arrow to go to the next screen
 * or the last one. Only in the player, where `animate` is on.
 */
export function Scrub({ index, back, more, animate, children }: ScrubProps) {
  const next = use(Advance);
  const strip = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; by: number } | null>(null);
  const home = -index * STEP;
  const live = animate;

  // Slides in from where the last screen's timeline was.
  useLayoutEffect(() => {
    if (!animate) return;
    const from = left ?? home + STEP;
    left = home;
    if (from !== home && index && !still()) strip.current?.animate([{ translate: `${from}px` }, { translate: `${home}px` }], { duration: 520, easing: EASE });
  }, [animate, home, index]);

  const goBack = live && back ? () => location.replace(`#${back}`) : undefined;
  const goNext = live && more ? next : undefined;

  const down = (event: PointerEvent) => {
    if (!live) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { x: event.clientX, by: 0 };
  };
  const move = (event: PointerEvent) => {
    if (!drag.current || !strip.current) return;
    drag.current.by = event.clientX - drag.current.x;
    strip.current.style.translate = `${home + drag.current.by}px`;
  };
  const up = () => {
    if (!drag.current || !strip.current) return;
    const { by } = drag.current;
    drag.current = null;
    const go = by < -50 ? goNext : by > 50 ? goBack : undefined;
    if (go) {
      left = home + by;
      return go();
    }
    strip.current.style.translate = `${home}px`;
    if (!still()) strip.current.animate([{ translate: `${home + by}px` }, { translate: `${home}px` }], { duration: 320, easing: EASE });
  };

  return (
    <div className="relative z-20 flex h-[284px] shrink-0 flex-col">
      <div className="flex h-16 shrink-0 items-center justify-center gap-[100px]">
        <Arrow back onClick={goBack} />
        <Arrow onClick={goNext} />
      </div>
      <div onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} className={`relative min-h-0 flex-1 touch-pan-y overflow-hidden ${live ? "cursor-grab active:cursor-grabbing" : ""}`}>
        <div ref={strip} className="absolute inset-y-0 left-5" style={{ translate: `${home}px` }}>
          {children}
        </div>
      </div>
      {/* The playhead: a handle between the arrows, and a line down through every lane. */}
      <div aria-hidden className="pointer-events-none absolute top-[10px] bottom-0 left-1/2 w-[30px] -translate-x-1/2">
        <svg viewBox="0 0 30 37" className="block h-[37px] w-[30px]">
          <path d="M0 0h30v22L19.500 37h-9L0 22Z" className="fill-magenta" />
          <path d="M10 18h10v3.500h-3.300V37h-3.400V21.500H10Z" className="fill-black" />
        </svg>
        <span className="absolute top-[37px] bottom-0 left-1/2 w-[3px] -translate-x-1/2 bg-magenta" />
      </div>
    </div>
  );
}

type PillProps = {
  children: ReactNode;
  /** The one that goes on: filled blue. */
  primary?: boolean;
  /** Goes to the next screen. */
  advance?: boolean;
  disabled?: boolean;
  onClick?: () => void;
};

/** A pill button in a dialog. */
export function Pill({ children, primary = false, advance = false, disabled, onClick }: PillProps) {
  const next = use(Advance);
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => {
        onClick?.();
        if (advance) next();
      }}
      className={`${styles.pill} ${primary ? styles.primary : ""}`}
    >
      {children}
    </button>
  );
}

/** A number that counts up to `to` once. */
export function Count({ to, animate, delay = 300, time = 1800 }: { to: number; animate: boolean; delay?: number; time?: number }) {
  const [value, setValue] = useState(animate ? 0 : to);
  useEffect(() => {
    if (!animate) return;
    let frame = 0;
    const start = performance.now() + delay;
    const tick = (now: number) => {
      const t = still() ? 1 : Math.min(1, Math.max(0, (now - start) / time));
      setValue(Math.round(to * (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2)));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [to, animate, delay, time]);
  return <>{value.toLocaleString("en-US")}</>;
}

const labels = ["pink", "cyan", "yellow", "green"];

type LinkProps = {
  clocks: number;
  options: string[];
  answer: string;
  picked?: string;
};

/** Guess the clock as the Link Media dialog: pick whose the clip is, press Locate, and it tells you. `picked` starts it answered. */
export function LinkMedia({ clocks, options, answer, picked: start }: LinkProps) {
  const [choice, setChoice] = useState(start);
  const [answered, setAnswered] = useState(!!start);
  const won = choice === answer;

  return (
    <>
      <p className={`${styles.dialogBody} !block`}>
        <span className={styles.strong}>Missing author for 1 clip.</span> {clocks} people clocked it. Who posted it?
      </p>
      <div aria-hidden className={styles.listHead}>
        <span className="flex-1">Name</span>
        <span className="w-20">Status</span>
      </div>
      <div role="radiogroup" aria-label="Who posted it?">
        {options.map((name, i) => {
          const right = answered && name === answer;
          return (
            <button key={name} type="button" role="radio" aria-checked={choice === name} disabled={answered} onClick={() => setChoice(name)} className={`${styles.pick} ${choice === name || right ? styles.on : ""} ${answered && !right && name !== choice ? styles.faded : ""}`}>
              <span className={styles.swatch} style={{ "--label": `var(--color-${labels[i % labels.length]})` } as CSSProperties} />
              <span className={`min-w-0 flex-1 truncate ${right ? styles.strong : ""}`}>{name}</span>
              <span className={`w-20 ${right ? "text-green" : styles.dim}`}>{!answered ? "Offline" : right ? "Linked ✓" : name === choice ? "Your guess" : "Offline"}</span>
            </button>
          );
        })}
      </div>
      <p className={styles.status} aria-live="polite">
        {!answered ? "1 clip offline. Pick a name to relink it." : won ? "Linked. You know your girls." : `Media offline. It was ${answer}. Awkward.`}
      </p>
      <div className={`${styles.buttons} px-4 pt-1 pb-4`}>
        {answered ? (
          <Pill primary advance>
            {won ? "Keep Cutting" : "Move On"}
          </Pill>
        ) : (
          <Pill primary disabled={!choice} onClick={() => setAnswered(true)}>
            Locate
          </Pill>
        )}
      </div>
    </>
  );
}
