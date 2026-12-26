"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import { cx, Glyphs, Rise, Select, useBeats, WHITE } from "@/wrapped/parts";
import css from "@/wrapped/wrapped.module.css";
import m from "./fm.module.css";
import type { Name } from "./story";

const QUERY = "(prefers-reduced-motion: reduce)";

function onMotion(notify: () => void) {
  const query = matchMedia(QUERY);
  query.addEventListener("change", notify);
  return () => query.removeEventListener("change", notify);
}

/** Whether the person asked for less motion. */
export const useStill = () =>
  useSyncExternalStore(onMotion, () => matchMedia(QUERY).matches, () => false);

/** `useBeats`, but with less motion on it's at the last beat right away. */
export function useStory(times: readonly number[], on = true): number {
  const still = useStill();
  const beat = useBeats(times, on);
  return still && on ? times.length : beat;
}

/** Around a whole screen. With less motion on, everything in it is where it ends up. */
export const Still = ({ children }: { children: ReactNode }) => <div className={m.still}>{children}</div>;

/** About how many letters fit on a line of a short name tag. */
const FITS = 10;

/** A name for a cursor's tag, on two lines if it's long. What still doesn't fit is cut off by `m.short`. */
export function tag(name: string): string {
  const letters = [...name];
  if (letters.length <= FITS) return name;
  const at = (i: number) => [letters.slice(0, i).join("").trim(), letters.slice(i).join("").trim()];
  const longest = (i: number) => Math.max(...at(i).map((line) => [...line].length));
  // Between words, as evenly as it goes. If there's no good place, at the last space that fits, or in the middle of a single long word.
  const breaks = letters.flatMap((letter, i) => (i > 0 && letter === " " ? [i] : [])).sort((a, b) => longest(a) - longest(b));
  const best = breaks.length > 0 && longest(breaks[0]) <= FITS + 1 ? breaks[0] : (breaks.filter((i) => i <= FITS).sort((a, b) => b - a)[0] ?? Math.min(FITS, Math.ceil(letters.length / 2)));
  return at(best).join("\n");
}

/** How far apart the rows of a name are, and what it takes up in all, in ems. */
const ROW = 0.88;
export const tall = ({ size, rows }: Name) => size * (1.02 + (rows.length - 1) * ROW);

/** A name in big letters, selected. `x` is its middle and `y` its top. */
export function Title({
  name,
  x = 546,
  y,
  color,
  back,
  fill = WHITE,
  delay,
}: {
  name: Name;
  x?: number;
  y: number;
  /** The selection box's. */
  color: string;
  /** The color of the screen behind. */
  back: string;
  fill?: string;
  delay?: number;
}) {
  const { size, rows, width } = name;
  const base = (row: number) => y + size * (0.76 + row * ROW);
  const box = { x: x - width / 2 - 14, y, w: width + 28, h: tall(name) };
  const lines = rows.flatMap((row, i) =>
    typeof row === "string"
      ? []
      : [{ line: row, x: x - row.width / 2, y: base(i) }],
  );

  return (
    <Rise delay={delay}>
      {lines.map((row, i) => (
        <Glyphs key={i} line={row.line} x={row.x} y={row.y} fill={fill} label={i === 0 ? name.text : undefined} />
      ))}
      {lines.length === 0 && (
        <p
          className={cx(css.abs, css.center, m.plain)}
          style={{ left: x, top: y, height: box.h, fontSize: size, color: fill, lineHeight: ROW + 0.1 }}
        >
          {rows.join("\n")}
        </p>
      )}
      <Select {...box} color={color} fill={back} />
    </Rise>
  );
}
