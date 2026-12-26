"use client";

import { useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { CAP_HEIGHT } from "@/text/metrics";
import { Slider, texts, tints, type Tint } from "./develop-parts";
import type { Shape } from "./develop-static";

/**
 * The ideas that blend in the page itself, with CSS, instead of in static. Both are a colored sheet over print, like
 * the red film in a decoder toy: what's printed in the sheet's own color is gone under it, and the rest goes dark.
 */

/** A word somewhere on the card: where its top left is, how big, and how far it's turned. */
export type Placed = { shape: Shape; x: number; y: number; scale: number; turn?: number };

const draw = ({ shape, x, y, scale, turn = 0 }: Placed, key?: number) => (
  <path key={key} d={shape.d} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${turn} ${((shape.width * scale) / 2).toFixed(1)} ${((CAP_HEIGHT * scale) / 2).toFixed(1)}) scale(${scale.toFixed(4)})`} />
);

type GelProps = {
  /** The card's size, which everything on it is placed in. */
  width: number;
  height: number;
  stats: { label: string; value: string; at: Placed; top: number }[];
  /** Other words printed over them, to hide them. */
  clutter: Placed[];
  /** The gel's shape. */
  children: ReactNode;
};

/** How wide the gel is, as a share of the card. */
const GEL = 0.66;

/**
 * A printed card: the stats in pale blue, and other words over them in atelier pink. Drag the pink gel across. It's
 * set to darken, which keeps the darker of the two colors in each channel. For the paper and the pink words that's
 * the gel's own pink, so they're gone, and the blue has less red than the gel, so it shows dark.
 */
export function Gel({ width, height, stats, clutter, children }: GelProps) {
  const card = useRef<HTMLDivElement>(null);
  // Where the middle of the gel is on the card, from 0 to 1 each way.
  const [at, setAt] = useState({ x: 0.72, y: 0.93 });
  const grip = useRef({ x: 0, y: 0 });
  const clamp = (n: number) => Math.min(1, Math.max(0, n));

  const drag = (event: PointerEvent) => {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
    const box = card.current!.getBoundingClientRect();
    setAt({ x: clamp((event.clientX - grip.current.x - box.left) / box.width), y: clamp((event.clientY - grip.current.y - box.top) / box.height) });
  };
  const press = (event: KeyboardEvent) => {
    const by = { ArrowRight: [0.06, 0], ArrowLeft: [-0.06, 0], ArrowUp: [0, -0.06], ArrowDown: [0, 0.06] }[event.key];
    if (!by) return;
    // The player moves between screens with the arrow keys.
    event.stopPropagation();
    event.preventDefault();
    setAt({ x: clamp(at.x + by[0]), y: clamp(at.y + by[1]) });
  };
  // The stat the gel is over, for screen readers.
  const under = stats.find(({ top }, i) => at.y >= top / height && at.y < (stats[i + 1]?.top ?? height) / height);

  return (
    <div ref={card} className="relative isolate z-20 min-h-0 flex-1 touch-none overflow-hidden bg-white text-black">
      <svg aria-hidden viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" className="absolute inset-0 size-full">
        <g className="fill-sky" fillOpacity={0.6}>
          {stats.map(({ at: placed }, i) => draw(placed, i))}
        </g>
        <g className="fill-atelier mix-blend-multiply">{clutter.map(draw)}</g>
      </svg>
      {stats.map(({ label, top }) => (
        <p key={label} className="absolute left-3 text-sm font-medium" style={{ top: `calc(${(top / height) * 100}% + 0.5rem)` }}>
          {label}
        </p>
      ))}
      <div
        role="slider"
        tabIndex={0}
        aria-label="The gel. Move it over the card to read what’s printed under the pink"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(at.y * 100)}
        aria-valuetext={under ? `${under.label}: ${under.value}` : "Nothing here"}
        onPointerDown={(event) => {
          const box = event.currentTarget.getBoundingClientRect();
          grip.current = { x: event.clientX - (box.left + box.width / 2), y: event.clientY - (box.top + box.height / 2) };
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={drag}
        onKeyDown={press}
        className="absolute -translate-1/2 cursor-grab text-pink mix-blend-darken outline-offset-4 outline-black focus-visible:outline-2 active:cursor-grabbing"
        style={{ left: `${at.x * 100}%`, top: `${at.y * 100}%`, width: `${GEL * 100}%` }}
      >
        {children}
      </div>
    </div>
  );
}

type WallProps = {
  /** Two stats, each printed as a wall of its word in its own color. */
  walls: [Wall, Wall];
};
type Wall = { label: string; value: string; shape: Shape; color: Tint };

const fills = { atelier: "fill-atelier", cyan: "fill-cyan", green: "fill-green", yellow: "fill-yellow" } as const;
const inks = { atelier: "var(--color-atelier)", cyan: "var(--color-cyan)", green: "var(--color-green)", yellow: "var(--color-yellow)" } as const;
const ROWS = 9;

/**
 * Two walls of type printed over each other, in two colors that have nothing in common. One slider tints a sheet over
 * them, set to multiply. In one wall's color, the other wall goes black and only that one is left.
 */
export function Walls({ walls }: WallProps) {
  // From -100, all the first wall's color, to 100, all the second's. 0 is no tint.
  const [at, setAt] = useState(0);
  const side = at < 0 ? 0 : 1;
  const amount = Math.abs(at);
  const found = amount === 100 ? walls[side] : undefined;
  const line = CAP_HEIGHT * 1.42;
  const wide = Math.max(walls[0].shape.width, walls[1].shape.width) * 1.25;
  const text = amount ? `multiply · ${walls[side].color} ${amount}%` : "multiply · no tint";

  return (
    <>
      <div className="relative isolate -mx-5 min-h-0 flex-1 overflow-hidden bg-black">
        {walls.map(({ shape, color, label }, w) => (
          <svg key={label} aria-hidden viewBox={`0 0 ${wide.toFixed(0)} ${(line * ROWS).toFixed(0)}`} preserveAspectRatio="xMidYMid slice" className={`absolute inset-0 size-full mix-blend-screen ${fills[color]}`}>
            {Array.from({ length: ROWS + 1 }, (_, row) =>
              [-1, 0, 1, 2].map((copy) => (
                <path key={`${row} ${copy}`} d={shape.d} transform={`translate(${(copy * (shape.width + CAP_HEIGHT * 0.45) - ((row * 0.37 + w * 0.5) % 1) * shape.width).toFixed(1)} ${((row - w * 0.42) * line + CAP_HEIGHT * 0.2).toFixed(1)})`} />
              )),
            )}
          </svg>
        ))}
        {/* Two sheets, so what's left of the other wall is too dark to see. */}
        {[0, 1].map((sheet) => (
          <div key={sheet} aria-hidden className="absolute inset-0 mix-blend-multiply" style={{ backgroundColor: `color-mix(in srgb, ${inks[walls[side].color]} ${amount}%, white)` }} />
        ))}
        <p className="sr-only" aria-live="polite">
          {found && `${found.label}: ${found.value}`}
        </p>
      </div>
      <div className="shrink-0">
        <p className="font-mono text-sm">{text}</p>
        <Slider value={at + 100} max={200} jump={25} onChange={(to) => setAt(Math.abs(to - 100) < 6 ? 0 : to - 100)} label="Tint of the sheet over the walls" text={text} ticks={[100]} />
        <div className="flex justify-between text-sm font-medium">
          {walls.map((wall, i) => (
            <p key={wall.label} className={`flex items-center gap-2 transition-colors ${found === wall ? texts[wall.color] : at && side === i ? "text-white" : "text-silver/60"} ${i ? "flex-row-reverse" : ""}`}>
              <span aria-hidden className={`size-2.5 ${tints[wall.color]}`} />
              {wall.label}
              {found === wall && " ✓"}
            </p>
          ))}
        </div>
      </div>
    </>
  );
}
