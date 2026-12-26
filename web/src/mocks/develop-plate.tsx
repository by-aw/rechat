"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CAP_HEIGHT } from "@/text/metrics";

/**
 * How it hides: the stat is drawn twice. Once on the plate, and once in a cover layer, on top of a texture of bars and set
 * to difference. Difference with an exact copy is black, so all that's left is the texture. Slide, fade or change the
 * blend of the cover and the stat comes through.
 *
 * It's a canvas so both copies are the same pixels, and the stat has no smoothing until it's found: a smoothed edge
 * doesn't cancel against itself on the white bars, and would leave a faint outline. In the page itself, the browser
 * draws two copies of a shape a little differently and the outline shows.
 */

/** Left to right, from hidden to found. The two at the ends are exact, the ones between show a bit of each. */
const modes = ["difference", "exclusion", "normal", "screen", "multiply", "soft-light"] as const;

const tints = { atelier: "bg-atelier", cyan: "bg-cyan", green: "bg-green", yellow: "bg-yellow" } as const;
const texts = { atelier: "text-atelier", cyan: "text-cyan", green: "text-green", yellow: "text-yellow" } as const;

type Control = "shift" | "mix" | "mode";

type Props = {
  label: string;
  /** What's revealed, for screen readers. */
  value: string;
  /** The stat in Chalet, from `outline`. */
  shape: { d: string; width: number };
  /** How much of the plate's width the stat fills, from 0 to 1. */
  size: number;
  /** Which value of the cover the slider changes. */
  control: Control;
  color: keyof typeof tints;
  /** Picks the texture, so each plate has its own. */
  seed: number;
};

const ROWS = 22;

/** Glitchy bars, a row at a time, the same every time for one seed. In a 100 by ROWS box. */
function bars(seed: number) {
  let state = seed * 2654435761;
  const random = () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const found: { x: number; y: number; width: number }[] = [];
  for (let y = 0; y < ROWS; y++) {
    for (let x = random() * -10; x < 100; ) {
      const width = 1.5 + random() ** 2 * 26;
      if (random() < 0.42) found.push({ x, y, width });
      x += width;
    }
  }
  return found;
}

const layer = (width: number, height: number) => {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return [canvas, canvas.getContext("2d")!] as const;
};

/** The black and white pieces, drawn again only when the plate changes size. */
function paint(width: number, height: number, { shape, size, seed }: Pick<Props, "shape" | "size" | "seed">) {
  const scale = Math.min((width * size) / shape.width, (height * 0.62) / CAP_HEIGHT);
  const path = new Path2D(shape.d);
  const stat = (context: CanvasRenderingContext2D) => {
    context.translate((width - shape.width * scale) / 2, (height - CAP_HEIGHT * scale) / 2);
    context.scale(scale, scale);
    context.fillStyle = "white";
    context.fill(path);
    context.setTransform(1, 0, 0, 1, 0, 0);
  };

  const [smooth, smoothContext] = layer(width, height);
  stat(smoothContext);

  // The same, with every pixel fully on or off.
  const [sharp, sharpContext] = layer(width, height);
  stat(sharpContext);
  const pixels = sharpContext.getImageData(0, 0, width, height);
  for (let i = 0; i < pixels.data.length; i += 4) {
    const on = pixels.data[i + 3] >= 128 ? 255 : 0;
    pixels.data.set([on, on, on, on], i);
  }
  sharpContext.putImageData(pixels, 0, 0);

  const [cover, coverContext] = layer(width, height);
  coverContext.fillStyle = "black";
  coverContext.fillRect(0, 0, width, height);
  coverContext.fillStyle = "white";
  for (const bar of bars(seed)) {
    const x = Math.round((bar.x / 100) * width);
    const y = Math.round((bar.y / ROWS) * height);
    coverContext.fillRect(x, y, Math.round(((bar.x + bar.width) / 100) * width) - x, Math.round(((bar.y + 1) / ROWS) * height) - y);
  }
  coverContext.globalCompositeOperation = "difference";
  coverContext.drawImage(sharp, 0, 0);

  return { smooth, sharp, cover };
}

export function Plate({ label, value: stat, shape, size, control, color, seed }: Props) {
  const [value, setValue] = useState(0);
  const max = control === "mode" ? modes.length - 1 : 100;
  const found = value === max;

  const canvas = useRef<HTMLCanvasElement>(null);
  const [box, setBox] = useState<{ width: number; height: number }>();
  useEffect(() => {
    const element = canvas.current!;
    const observer = new ResizeObserver(() => {
      const ratio = devicePixelRatio;
      setBox({ width: Math.round(element.clientWidth * ratio), height: Math.round(element.clientHeight * ratio) });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const pieces = useMemo(() => box && box.width && box.height && paint(box.width, box.height, { shape, size, seed }), [box, shape, size, seed]);

  const mode = control === "mode" ? modes[value] : "difference";
  // Eased, so the word stays hidden for most of the slide instead of showing halfway.
  const opacity = control === "mix" ? 1 - (value / 100) ** 3 : 1;
  useEffect(() => {
    const element = canvas.current;
    if (!element || !box || !pieces) return;
    element.width = box.width;
    element.height = box.height;
    const context = element.getContext("2d")!;
    context.fillStyle = "black";
    context.fillRect(0, 0, box.width, box.height);
    context.drawImage(found ? pieces.smooth : pieces.sharp, 0, 0);
    if (found) return;
    context.globalCompositeOperation = mode === "normal" ? "source-over" : mode;
    context.globalAlpha = opacity;
    context.drawImage(pieces.cover, control === "shift" ? Math.round((value / 100) * box.width) : 0, 0);
  }, [box, pieces, control, mode, opacity, value, found]);

  const readout = { shift: `difference · x ${value}%`, mix: `difference · ${Math.round(opacity * 100)}%`, mode }[control];
  const verb = { shift: "Slide", mix: "Fade", mode: "Change the blend of" }[control];
  const percent = (value / max) * 100;

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2">
      <div className="flex items-baseline justify-between gap-4">
        <p className="font-medium">{label}</p>
        <p className={`font-mono text-xs transition-colors ${found ? texts[color] : "text-silver"}`}>
          {readout}
          {found && " ✓"}
        </p>
      </div>

      <div className="relative isolate min-h-0 flex-1 overflow-hidden border border-charcoal bg-black">
        <canvas ref={canvas} aria-hidden className="absolute inset-0 size-full" />
        {/* The canvas is black and white. This makes the white the plate's color. */}
        <div aria-hidden className={`pointer-events-none absolute inset-0 mix-blend-multiply ${tints[color]}`} />
        <p className="sr-only" aria-live="polite">
          {found && stat}
        </p>
      </div>

      {/* Above the player's tap areas, which cover the screen. */}
      <div className="relative z-20 h-9 shrink-0">
        <input
          type="range"
          min={0}
          max={max}
          step={1}
          value={value}
          onChange={(event) => setValue(Number(event.target.value))}
          // The player moves between screens with the arrow keys.
          onKeyDown={(event) => event.stopPropagation()}
          aria-label={`${verb} the layer over ${label.toLowerCase()}`}
          aria-valuetext={readout}
          className="peer absolute inset-0 size-full cursor-ew-resize opacity-0"
        />
        <div className="pointer-events-none absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 bg-charcoal">
          <div className={`h-full ${tints[color]}`} style={{ width: `${percent}%` }} />
        </div>
        {control === "mode" &&
          modes.map((name, i) => (
            <div key={name} className="pointer-events-none absolute top-1/2 h-2.5 w-px -translate-y-1/2 bg-silver/50" style={{ left: `calc(${(i / max) * 100}% - ${i / max} * 0.625rem + 0.3125rem)` }} />
          ))}
        <div
          className="pointer-events-none absolute top-1/2 h-7 w-2.5 -translate-y-1/2 bg-white outline-offset-2 outline-white peer-focus-visible:outline-2"
          style={{ left: `calc(${percent}% - ${percent / 100} * 0.625rem)` }}
        />
      </div>
    </div>
  );
}
