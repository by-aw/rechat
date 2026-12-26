import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "opentype.js";
import { CAP_HEIGHT, FONT_SIZE } from "./metrics";

/** Letter spacing in ems: what the effects were drawn with in Figma, and the tighter one for plain headlines. */
const TRACKING = -0.04;
export const TIGHT = -0.05;

export type Point = [number, number];
/** A closed outline, flattened to points, with the distance along it at each one. */
export type Contour = { points: Point[]; distance: number[]; length: number };

/** A word as an SVG path and as flattened outlines. */
export type Outline = { d: string; contours: Contour[]; width: number };

const file = readFileSync(join(process.cwd(), "fonts/Chalet-LondonSixty.otf"));
const font = parse(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer);
const scale = FONT_SIZE / font.unitsPerEm;

/** The characters of a word that Chalet can draw. Names can have emoji and other scripts in them. */
export function drawable(word: string) {
  return [...word.normalize("NFC").toUpperCase()].filter((c) => font.charToGlyphIndex(c) > 0).join("");
}

/** A word as outlines. The baseline is at CAP_HEIGHT, so capitals fill 0 to CAP_HEIGHT. */
export function outline(word: string, tracking = TRACKING): Outline {
  const glyphs = font.stringToGlyphs(word);
  const contours: Contour[] = [];
  let d = "";
  let x = 0;

  glyphs.forEach((glyph, i) => {
    const path = glyph.getPath(x, CAP_HEIGHT, FONT_SIZE);
    d += path.toPathData(1).replace(/Z/g, "").replace(/(?!^)M/g, "ZM");
    if (path.commands.length) d += "Z";
    contours.push(...flatten(path.commands));
    const next = glyphs[i + 1];
    x += (glyph.advanceWidth ?? 0) * scale;
    if (next) x += font.getKerningValue(glyph, next) * scale + tracking * FONT_SIZE;
  });

  return { d, contours, width: x };
}

type Command = ReturnType<ReturnType<typeof font.getPath>["commands"]["slice"]>[number];

function flatten(commands: Command[]) {
  const contours: Contour[] = [];
  let points: Point[] = [];
  // Chalet's outlines don't say where they close (the next one just starts), which is also why
  // outline() adds the Z. Without it, the last edge of every letter has no stroke.
  const close = () => {
    if (points.length > 2) contours.push(measure(points));
    points = [];
  };

  for (const c of commands) {
    const [x0, y0] = points[points.length - 1] ?? [0, 0];
    if (c.type === "M") {
      close();
      points = [[c.x, c.y]];
    } else if (c.type === "L") points.push([c.x, c.y]);
    else if (c.type === "C" || c.type === "Q") {
      // A quadratic curve is a cubic one with both handles two thirds of the way to its own.
      const [x1, y1, x2, y2] =
        c.type === "C"
          ? [c.x1, c.y1, c.x2, c.y2]
          : [x0 + (2 / 3) * (c.x1 - x0), y0 + (2 / 3) * (c.y1 - y0), c.x + (2 / 3) * (c.x1 - c.x), c.y + (2 / 3) * (c.y1 - c.y)];
      const steps = Math.max(4, Math.ceil(Math.hypot(c.x - x0, c.y - y0) / 5));
      for (let i = 1; i <= steps; i++) {
        const t = i / steps;
        const u = 1 - t;
        const at = (a: number, b: number, e: number, f: number) => u ** 3 * a + 3 * u * u * t * b + 3 * u * t * t * e + t ** 3 * f;
        points.push([at(x0, x1, x2, c.x), at(y0, y1, y2, c.y)]);
      }
    } else if (c.type === "Z") close();
  }
  close();
  return contours;
}

function measure(open: Point[]): Contour {
  // Figma runs outlines the other way round from the font, which decides where a brush starts.
  const ring = open.filter(([x, y], i) => i === 0 || Math.hypot(x - open[i - 1][0], y - open[i - 1][1]) > 0.01);
  const [first, last] = [ring[0], ring[ring.length - 1]];
  if (Math.hypot(first[0] - last[0], first[1] - last[1]) < 0.01) ring.pop();
  const points = [ring[0], ...ring.slice(1).reverse(), ring[0]];

  const distance = [0];
  for (let i = 1; i < points.length; i++) {
    distance.push(distance[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  }
  return { points, distance, length: distance[distance.length - 1] };
}
