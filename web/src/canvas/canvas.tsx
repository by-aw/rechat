"use client";

import Link from "next/link";
import { createContext, useCallback, useEffect, useId, useRef, type KeyboardEvent, type ReactNode } from "react";
import { controlStyle } from "./control-style";
import { startCanvas, type CanvasController } from "./controller";
import type { Placement, Point } from "./layout";

export type CanvasItem = Placement & {
  name: string;
  /** The page its name opens. */
  href: string;
  content: ReactNode;
};

/** Brings another item into view, for links between items. */
export const Reveal = createContext<(id: string) => void>(() => {});

type Props = {
  /** What's on it. Add, rename and remove things here, not in the browser. */
  items: CanvasItem[];
  /** Where this canvas keeps its layout in the browser. */
  storageKey: string;
  /** More controls, beside the camera ones. */
  children?: ReactNode;
};

/** A big surface to look at live things side by side. Drag the background to move around, the dots to move an item, and click a name to open it. */
export function Canvas({ items, storageKey, children }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const world = useRef<HTMLDivElement>(null);
  const controller = useRef<CanvasController>(undefined);
  const help = useId();

  useEffect(() => {
    const started = startCanvas(root.current!, world.current!, storageKey);
    controller.current = started;
    return () => started.stop();
  }, [storageKey]);

  useEffect(() => controller.current?.setItems(items), [items, storageKey]);

  const reveal = useCallback((id: string) => controller.current?.reveal(id), []);
  const nudge = useCallback((id: string, by: Point) => controller.current?.nudge(id, by), []);

  return (
    <div
      ref={root}
      tabIndex={0}
      role="region"
      aria-label="Canvas"
      aria-describedby={`${help}-canvas`}
      className="group/canvas fixed inset-0 cursor-default touch-none overflow-clip overscroll-none bg-charcoal outline-none select-none"
    >
      <p id={`${help}-canvas`} hidden>
        Arrow keys move around. Plus and minus zoom, 1 shows everything and 0 goes back to the start.
      </p>
      <p id={`${help}-move`} hidden>
        Arrow keys move this item. Hold Shift for bigger steps.
      </p>

      <div ref={world} className="invisible absolute top-0 left-0 size-0 origin-top-left">
        <Reveal value={reveal}>
          {items.map(({ id, name, width, height, content }) => (
            <div
              key={id}
              data-canvas-item
              data-canvas-preview={id}
              role="group"
              aria-label={name}
              className="absolute top-0 left-0 cursor-auto overflow-hidden outline outline-white/20"
              style={{ width, height }}
            >
              {content}
            </div>
          ))}
        </Reveal>
        {/* Above all the previews, so a label can always be reached. */}
        <div className="absolute top-0 left-0 z-[1000000]">
          {items.map(({ id, name, href }) => (
            <div key={id} data-canvas-label={id} className="pointer-events-none absolute top-0 left-0">
              <div className="absolute bottom-0 left-0 flex origin-bottom-left items-center pb-1">
                <button
                  type="button"
                  data-canvas-item
                  data-canvas-move={id}
                  aria-label={`Move ${name}`}
                  aria-describedby={`${help}-move`}
                  onKeyDown={(event) => {
                    const by = step(event);
                    if (!by) return;
                    event.preventDefault();
                    nudge(id, by);
                  }}
                  className="pointer-events-auto flex h-9 w-7 shrink-0 cursor-default items-center justify-center rounded-sm text-silver outline-white hover:text-white focus-visible:outline-2"
                >
                  <svg aria-hidden viewBox="0 0 8 14" className="h-3.5 fill-current">
                    {[2, 7, 12].flatMap((y) => [1.5, 6.5].map((x) => <circle key={`${x}${y}`} cx={x} cy={y} r="1.2" />))}
                  </svg>
                </button>
                <Link
                  href={href}
                  data-canvas-item
                  draggable={false}
                  title={name}
                  className="pointer-events-auto block h-9 min-w-0 cursor-pointer truncate rounded-sm pr-2 text-sm leading-9 font-medium underline-offset-4 outline-white hover:underline focus-visible:outline-2"
                >
                  {name}
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div
        data-canvas-controls
        className="absolute bottom-[calc(env(safe-area-inset-bottom)+1rem)] left-1/2 flex -translate-x-1/2 border border-white/30 bg-black text-sm font-medium whitespace-nowrap"
      >
        <Control label="Zoom out" onClick={() => controller.current?.zoomBy(0.8)}>
          −
        </Control>
        <Control label="Zoom in" onClick={() => controller.current?.zoomBy(1.25)}>
          +
        </Control>
        <Control onClick={() => controller.current?.fit()}>Fit all</Control>
        <Control onClick={() => controller.current?.reset()}>Reset</Control>
        {children}
      </div>

      <div aria-hidden className="pointer-events-none absolute inset-0 hidden border-2 border-white group-focus-visible/canvas:block" />
    </div>
  );
}

function Control({ label, onClick, children }: { label?: string; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" aria-label={label} title={label} onClick={onClick} className={controlStyle}>
      {children}
    </button>
  );
}

function step({ key, shiftKey, ctrlKey, metaKey, altKey }: KeyboardEvent): Point | undefined {
  if (ctrlKey || metaKey || altKey) return;
  const by = shiftKey ? 100 : 10;
  return { ArrowLeft: { x: -by, y: 0 }, ArrowRight: { x: by, y: 0 }, ArrowUp: { x: 0, y: -by }, ArrowDown: { x: 0, y: by } }[key];
}
