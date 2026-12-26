"use client";

import { useEffect, useLayoutEffect, useRef, useSyncExternalStore, type ReactNode } from "react";
import { controlStyle } from "@/canvas/control-style";
import { Advance } from "@/mocks/advance";
import { Progress } from "../../progress";

type Screen = {
  id: string;
  name: string;
  screen: ReactNode;
  /** Every version of this screen, this one included, in order. Keys into `others`. */
  versions: string[];
  /** Which of them this one is. */
  self?: string;
};

type Props = {
  screens: Screen[];
  others: Record<string, { name: string; screen: ReactNode }>;
};

const watchHash = (changed: () => void) => {
  addEventListener("hashchange", changed);
  return () => removeEventListener("hashchange", changed);
};

/** Whether to show the other versions. Saved, so it stays on from page to page. Only on screens wider than a phone. */
const SAVED = "atelier-wrapped:versions";
const wide = () => matchMedia("(min-width: 640px)");
const watchShowing = (changed: () => void) => {
  addEventListener("storage", changed);
  addEventListener(SAVED, changed);
  const media = wide();
  media.addEventListener("change", changed);
  return () => {
    removeEventListener("storage", changed);
    removeEventListener(SAVED, changed);
    media.removeEventListener("change", changed);
  };
};
const isShowing = () => localStorage.getItem(SAVED) === "on" && wide().matches;
const setShowing = (on: boolean) => {
  localStorage.setItem(SAVED, on ? "on" : "off");
  dispatchEvent(new Event(SAVED));
};

/** A phone, when it sits in a row with others. Short enough to leave room for the controls above and below. */
const FRAME = "h-[min(844px,calc(100svh-9rem))] w-[390px] shrink-0";

/**
 * Tap the right side for the next screen and the left for the last one, or use the arrow keys. With "Other versions"
 * on, the rest of this screen's versions sit beside it, still but working, and the row scrolls sideways.
 */
export function Player({ screens, others }: Props) {
  const hash = useSyncExternalStore(watchHash, () => location.hash.slice(1), () => "");
  const showing = useSyncExternalStore(watchShowing, isShowing, () => false);
  const index = Math.max(0, screens.findIndex(({ id }) => id === hash));
  const { id, name, screen, versions, self } = screens[index];
  const row = showing && versions.length > 1;

  const go = (by: number) => {
    const to = screens[index + by];
    if (to) location.replace(`#${to.id}`);
  };

  useEffect(() => {
    const press = (event: KeyboardEvent) => {
      const by = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
      const to = by && screens[index + by];
      if (to) location.replace(`#${to.id}`);
    };
    addEventListener("keydown", press);
    return () => removeEventListener("keydown", press);
  }, [screens, index]);

  // Keeps the screen you're on in the middle: at once when the row appears, smoothly when you move along it.
  const scroller = useRef<HTMLElement>(null);
  const current = useRef<HTMLDivElement>(null);
  const was = useRef({ row, id });
  useLayoutEffect(() => {
    const along = scroller.current;
    const frame = current.current;
    const sameRow = was.current.row && row && was.current.id !== id;
    was.current = { row, id };
    if (!row || !along || !frame) return;
    along.scrollTo({ left: frame.offsetLeft + frame.offsetWidth / 2 - along.clientWidth / 2, behavior: sameRow ? "smooth" : "instant" });
  }, [row, id]);

  const main = (
    <div ref={current} className={`@container-size relative overflow-hidden ${row ? FRAME : "size-full sm:max-h-[min(844px,calc(100svh-9rem))] sm:max-w-[390px]"}`}>
      <Progress index={index} count={screens.length} />
      <button type="button" aria-label="Back" onClick={() => go(-1)} disabled={!index} className="absolute inset-y-0 left-0 z-10 w-[30%] outline-offset-[-4px] outline-white focus-visible:outline-2" />
      <button type="button" aria-label="Next" onClick={() => go(1)} disabled={index === screens.length - 1} className="absolute inset-y-0 right-0 z-10 w-[70%] outline-offset-[-4px] outline-white focus-visible:outline-2" />
      <p className="sr-only" aria-live="polite">
        {name}, {index + 1} of {screens.length}
      </p>
      <Advance value={() => go(1)}>
        <div key={id} className="size-full">
          {screen}
        </div>
      </Advance>
    </div>
  );

  return (
    <>
      {row ? (
        <main
          ref={scroller}
          // A mouse wheel scrolls the row too, not only a trackpad.
          onWheel={(event) => {
            if (Math.abs(event.deltaY) > Math.abs(event.deltaX)) scroller.current!.scrollLeft += event.deltaY;
          }}
          className="flex h-svh touch-manipulation snap-x snap-proximity items-center gap-12 overflow-x-auto px-[calc(50vw-195px)] select-none"
        >
          {versions.map((key) => (
            <figure key={key} className="flex shrink-0 snap-center flex-col gap-3">
              <figcaption className={`font-mono text-xs ${key === self ? "text-white" : "text-silver"}`}>{key === self ? `${name} · this one` : others[key].name}</figcaption>
              {key === self ? main : <div className={`@container-size relative overflow-hidden ${FRAME}`}>{others[key].screen}</div>}
            </figure>
          ))}
        </main>
      ) : (
        <main className="flex h-svh touch-manipulation items-center justify-center select-none">{main}</main>
      )}

      <button
        type="button"
        role="switch"
        aria-checked={row}
        disabled={versions.length < 2}
        onClick={() => setShowing(!showing)}
        className={`${controlStyle} fixed right-4 bottom-4 z-30 hidden gap-2 font-mono text-xs disabled:text-white/40 disabled:hover:bg-transparent sm:flex`}
      >
        <span aria-hidden className={`size-2.5 border border-white ${row ? "bg-white" : ""}`} />
        {versions.length < 2 ? "No other versions" : `Other versions · ${versions.length - 1}`}
      </button>
    </>
  );
}
