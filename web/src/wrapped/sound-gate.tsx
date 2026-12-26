"use client";

import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { cx } from "./parts";
import { asked, begin, stop } from "./sound";
import css from "./wrapped.module.css";

const never = () => () => {};

/**
 * A start button in front of the Wrapped, when the address asks for sound. Browsers stay silent until something is
 * pressed, so without it the first screens would play in silence and the music would come in late, off the beat.
 * Pressing it loads every sound first, then starts the music and the first screen together.
 *
 * Its look isn't designed: it's not in the frames. Without sound in the address, it isn't there at all.
 */
export function SoundGate({ className, children }: { className?: string; children: ReactNode }) {
  // The server doesn't know the address, so it's `undefined` until the browser has it.
  const track = useSyncExternalStore(never, asked, () => undefined);
  const [phase, setPhase] = useState<"ask" | "loading" | "open">("ask");

  useEffect(() => stop, []);

  if (track === null || phase === "open") return children;
  if (track === undefined) return <div className={cx(css.viewport, className)} />;

  const go = async () => {
    setPhase("loading");
    await begin(track);
    setPhase("open");
  };

  return (
    <main className={cx(css.viewport, className, "grid place-items-center bg-black text-white")}>
      <div className="flex flex-col items-center gap-5">
        <button
          type="button"
          disabled={phase === "loading"}
          onClick={go}
          className="min-w-44 rounded-full bg-white px-8 py-4 text-lg font-medium text-black transition-transform duration-75 active:scale-95 disabled:opacity-60"
        >
          {phase === "loading" ? "Loading…" : "Start"}
        </button>
        <button
          type="button"
          disabled={phase === "loading"}
          onClick={() => setPhase("open")}
          className="px-4 py-2 text-base text-white/60 underline underline-offset-4 active:text-white disabled:opacity-0"
        >
          Start without sound
        </button>
      </div>
    </main>
  );
}
