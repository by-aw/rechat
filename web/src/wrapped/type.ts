import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "opentype.js";
import { QUESTIONS } from "./questions";

/** A line of Chalet as shapes: one path per letter, with the baseline at 0 and the line starting at 0. */
export type Line = { glyphs: string[]; width: number };

/** The letter spacing of every Chalet line in the Wrapped frames, in ems. */
const TRACKING = -0.07;

const file = readFileSync(join(process.cwd(), "fonts/Chalet-LondonSixty.otf"));
const font = parse(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer);

/**
 * A line of Chalet at `size`, in the frames' units. Browsers never get the font, only these shapes, so this only
 * runs on the server: pass the result to the client components.
 */
export function chalet(text: string, size: number): Line {
  const scale = size / font.unitsPerEm;
  const glyphs = font.stringToGlyphs(text);
  const paths: string[] = [];
  let x = 0;

  glyphs.forEach((glyph, i) => {
    const d = glyph.getPath(x, 0, size).toPathData(2);
    if (d) paths.push(d);
    const next = glyphs[i + 1];
    x += (glyph.advanceWidth ?? 0) * scale;
    if (next) x += font.getKerningValue(glyph, next) * scale + TRACKING * size;
  });

  return { glyphs: paths, width: x };
}

/** Every Chalet line the screens need, set once on the server. */
export function lines() {
  return {
    // The member count, and the numbers it jumps through on its way up.
    members: ["4", "19", "37", "58", "83", "101", "110"].map((n) => chalet(n, 285)),
    welcome: [chalet("welcome", 182.3), chalet("to clockboard", 182.3)],
    winner: [chalet("asher’s buyout", 117), chalet("announcement", 117)],
    nine: chalet("9+", 285),
    elsie: chalet("iphone 18 (elsie)", 117),
    trivia: chalet("trivia time", 231.2),
    // Every score trivia can end on, from none right to all of them.
    scores: Array.from({ length: QUESTIONS.length + 1 }, (_, right) => chalet(`${right} of ${QUESTIONS.length}`, 285)),
  };
}

export type Lines = ReturnType<typeof lines>;
