"use client";

import Image from "next/image";
import { BLACK, cx, WHITE } from "@/wrapped/parts";
import css from "@/wrapped/wrapped.module.css";
import y from "./you.module.css";

/** Someone's profile picture as a circle, or their first letter if there's none. `x` and `y` are its corner. */
export function Face({ person, x, y: top, size, hue = WHITE, className }: { person: { name: string; face: string | null }; x: number; y: number; size: number; hue?: string; className?: string }) {
  return (
    <span data-tap className={cx(css.abs, y.face, className)} style={{ left: x, top, width: size, height: size, background: hue, color: BLACK, fontSize: size * 0.46 }}>
      {person.face ? <Image src={person.face} width={Math.round(size)} height={Math.round(size)} loading="eager" alt="" /> : [...person.name][0]}
    </span>
  );
}

/** The size mono text needs to fit in `width`, up to `most`. */
export const fitted = (text: string, width: number, most: number) =>
  Math.min(most, ...text.split("\n").map((line) => width / Math.max(1, [...line].length * 0.6)));
