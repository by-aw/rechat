"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CAP_HEIGHT } from "@/text/metrics";
import { develop, field, fit, type Key, type Shape } from "./develop-static";

export const tints = { atelier: "bg-atelier", cyan: "bg-cyan", green: "bg-green", yellow: "bg-yellow" } as const;
export const texts = { atelier: "text-atelier", cyan: "text-cyan", green: "text-green", yellow: "text-yellow" } as const;
const fills = { atelier: "fill-atelier", cyan: "fill-cyan", green: "fill-green", yellow: "fill-yellow" } as const;
export type Tint = keyof typeof tints;

/** One hidden stat. The shape is its outline in Chalet, made on the server. */
export type Stat = {
  label: string;
  /** What's found, for screen readers and the line above the plate. */
  value: string;
  shape: Shape;
  /** How much of the plate's width the stat fills, from 0 to 1. */
  size: number;
  color: Tint;
  key: Key;
  seed: number;
  /** For latent plates: how soon it shows. */
  strength?: number;
};

/** The side of a cell of static, in CSS pixels. */
const CELL = 2;

type PlateProps = {
  stat: Stat;
  /** How the plate's two layers are blended right now. */
  blend: (base: number, cover: number) => number;
  found: boolean;
  /** What the line above says while it's hidden. */
  hint?: string;
  className?: string;
};

/** A stat under static. Once it's found, the static clears and the stat is drawn sharp. */
export function Plate({ stat, blend, found, hint = "?", className = "min-h-0 flex-1" }: PlateProps) {
  const { shape, size, key, seed, strength, color } = stat;
  const canvas = useRef<HTMLCanvasElement>(null);
  const [cells, setCells] = useState<{ columns: number; rows: number }>();

  useEffect(() => {
    const element = canvas.current!;
    const observer = new ResizeObserver(() => {
      const columns = Math.round(element.clientWidth / CELL);
      const rows = Math.round(element.clientHeight / CELL);
      setCells((was) => (was?.columns === columns && was.rows === rows ? was : { columns, rows }));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const layers = useMemo(
    () => cells && cells.columns > 0 && cells.rows > 0 && field(shape, cells.columns, cells.rows, size, key, seed, strength),
    [cells, shape, size, key, seed, strength],
  );

  useEffect(() => {
    const element = canvas.current;
    if (!element || !layers) return;
    if (element.width !== layers.columns) element.width = layers.columns;
    if (element.height !== layers.rows) element.height = layers.rows;
    const context = element.getContext("2d")!;
    const image = context.createImageData(layers.columns, layers.rows);
    develop(image.data, layers, blend);
    context.putImageData(image, 0, 0);
  }, [layers, blend]);

  // The sharp stat goes exactly where the one in the static is.
  const width = cells ? (fit(shape, cells.columns, cells.rows, size) * shape.width * 100) / cells.columns : 0;
  // A screen plate clears to its color, with the stat in black: the same picture its static makes.
  const bright = key === "screen";

  return (
    <div className={`flex flex-col gap-2 ${className}`}>
      <div className="flex items-baseline justify-between gap-4">
        <p className="font-medium">{stat.label}</p>
        <p className={`font-mono text-xs transition-colors ${found ? texts[color] : "text-silver"}`}>{found ? `${stat.value} ✓` : hint}</p>
      </div>
      <div className="relative isolate min-h-0 flex-1 overflow-hidden border border-charcoal bg-black">
        <canvas ref={canvas} aria-hidden className="absolute inset-0 size-full [image-rendering:pixelated]" />
        {/* The static is gray. This makes its white the plate's color. */}
        <div aria-hidden className={`pointer-events-none absolute inset-0 mix-blend-multiply ${tints[color]}`} />
        {found && (
          <div aria-hidden className={`absolute inset-0 transition-opacity duration-500 starting:opacity-0 ${bright ? tints[color] : "bg-black"}`}>
            <svg
              viewBox={`0 0 ${shape.width.toFixed(1)} ${CAP_HEIGHT.toFixed(1)}`}
              className={`absolute top-1/2 left-1/2 -translate-1/2 overflow-visible ${bright ? "fill-black" : fills[color]}`}
              style={{ width: `${width}%` }}
            >
              <path d={shape.d} />
            </svg>
          </div>
        )}
        <p className="sr-only" aria-live="polite">
          {found && stat.value}
        </p>
      </div>
    </div>
  );
}

type SliderProps = {
  value: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
  label: string;
  /** What a screen reader says the value is. */
  text: string;
  /** Marks along the track, in the slider's own values. */
  ticks?: number[];
  /** How far one press of an arrow key goes, if not one step. */
  jump?: number;
};

/** The slider every idea shares: a white bar on a thin track. */
export function Slider({ value, max, step = 1, onChange, label, text, ticks = [], jump }: SliderProps) {
  const percent = (value / max) * 100;
  const along = (at: number) => `calc(${(at / max) * 100}% - ${at / max} * 0.625rem + 0.3125rem)`;
  return (
    // Above the player's tap areas, which cover the screen.
    <div className="relative z-20 h-9 shrink-0">
      <input
        type="range"
        min={0}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        onKeyDown={(event) => {
          // The player moves between screens with the arrow keys.
          event.stopPropagation();
          const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[event.key];
          if (!by || !jump) return;
          event.preventDefault();
          onChange(Math.min(max, Math.max(0, value + by * jump)));
        }}
        aria-label={label}
        aria-valuetext={text}
        className="peer absolute inset-0 size-full cursor-ew-resize opacity-0"
      />
      <div className="pointer-events-none absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 bg-charcoal">
        <div className="h-full bg-white" style={{ width: `${percent}%` }} />
      </div>
      {ticks.map((at) => (
        <div key={at} className="pointer-events-none absolute top-1/2 h-2.5 w-px -translate-y-1/2 bg-silver/50" style={{ left: along(at) }} />
      ))}
      <div
        className="pointer-events-none absolute top-1/2 h-7 w-2.5 -translate-y-1/2 bg-white outline-offset-2 outline-white peer-focus-visible:outline-2"
        style={{ left: `calc(${percent}% - ${percent / 100} * 0.625rem)` }}
      />
    </div>
  );
}

/** Remembers which stats have been found, so they stay. */
export function useFound() {
  const [found, setFound] = useState<ReadonlySet<string>>(new Set());
  const find = (labels: string[]) => {
    if (labels.some((label) => !found.has(label))) setFound(new Set([...found, ...labels]));
  };
  return [found, find] as const;
}
