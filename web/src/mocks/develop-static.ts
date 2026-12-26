import { CAP_HEIGHT } from "@/text/metrics";

/**
 * Static that hides a stat, for the blend ideas.
 *
 * A plate is two layers of noise, a base and a cover, in cells. Each layer alone is only noise. The stat is in how the
 * two relate, cell by cell, and each plate has one blend mode that turns that into a picture: its key. In that mode
 * everything outside the stat blends to one flat tone and the stat doesn't. In other modes both are noise, with at
 * most a faint ghost.
 *
 * The blending is done here, a cell at a time, with the formulas browsers use. That's what lets two modes be mixed in
 * any amount, which CSS and canvas can't do.
 */

export type Shape = { d: string; width: number };
type Blend = (base: number, cover: number) => number;

const screen: Blend = (b, s) => b + s - b * s;
const hardLight: Blend = (b, s) => (s <= 0.5 ? b * 2 * s : screen(b, 2 * s - 1));

/** The blend modes that work on each color channel alone, in the order of Figma's menu. From the CSS compositing spec. */
export const blends = {
  normal: (_b, s) => s,
  darken: Math.min,
  multiply: (b, s) => b * s,
  "color burn": (b, s) => (b >= 1 ? 1 : s <= 0 ? 0 : 1 - Math.min(1, (1 - b) / s)),
  lighten: Math.max,
  screen,
  "color dodge": (b, s) => (b <= 0 ? 0 : s >= 1 ? 1 : Math.min(1, b / (1 - s))),
  overlay: (b, s) => hardLight(s, b),
  "soft light": (b, s) => (s <= 0.5 ? b - (1 - 2 * s) * b * (1 - b) : b + (2 * s - 1) * ((b <= 0.25 ? ((16 * b - 12) * b + 4) * b : Math.sqrt(b)) - b)),
  "hard light": hardLight,
  difference: (b, s) => Math.abs(b - s),
  exclusion: (b, s) => b + s - 2 * b * s,
} satisfies Record<string, Blend>;

export type Mode = keyof typeof blends;

/**
 * How a plate hides its stat, named for the mode that shows it:
 * - multiply: outside the stat, one of the two layers is black, so they multiply to black. Inside, both can be bright.
 * - screen: the same turned over. Outside, one is white, so they screen to white.
 * - difference: outside, the layers are the same, so the difference is black. Inside, they're far apart.
 * - latent: nothing is hidden by the cover. The stat is in the base, too faint to see until it's stacked on itself.
 */
export type Key = "multiply" | "screen" | "difference" | "latent";

/** Every mode that flattens a plate, not only its key: the rest of its group in Figma's menu works the same way on it. */
export const opens: Record<Key, Mode[]> = {
  multiply: ["darken", "multiply", "color burn"],
  screen: ["lighten", "screen", "color dodge"],
  difference: ["difference"],
  latent: [],
};

/** Numbers from 0 to 1, the same every time for one seed. */
export function shuffle(seed: number) {
  let state = seed * 2654435761;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Where the stat sits on a plate: its scale from the shape's own units to cells, as big as `size` of the width allows. */
export const fit = (shape: Shape, columns: number, rows: number, size: number) => Math.min((columns * size) / shape.width, (rows * 0.6) / CAP_HEIGHT);

/** Which cells are inside the stat. */
function inside(shape: Shape, columns: number, rows: number, size: number) {
  const canvas = document.createElement("canvas");
  canvas.width = columns;
  canvas.height = rows;
  const context = canvas.getContext("2d", { willReadFrequently: true })!;
  const scale = fit(shape, columns, rows, size);
  context.translate((columns - shape.width * scale) / 2, (rows - CAP_HEIGHT * scale) / 2);
  context.scale(scale, scale);
  context.fill(new Path2D(shape.d));
  const { data } = context.getImageData(0, 0, columns, rows);
  return Uint8Array.from({ length: columns * rows }, (_, i) => (data[i * 4 + 3] >= 110 ? 1 : 0));
}

export type Field = { columns: number; rows: number; base: Float32Array; cover: Float32Array };

/** How often a cell of a multiply or screen plate is the flat tone, inside the stat or out. */
const FLAT = 0.38;
/** How bright the fog around a latent stat is, at most. It comes up too, far slower than the stat. */
const FOG = 0.00025;

/** The two layers of a plate. */
export function field(shape: Shape, columns: number, rows: number, size: number, key: Key, seed: number, strength = 0.1): Field {
  const stat = inside(shape, columns, rows, size);
  const random = shuffle(seed);
  const base = new Float32Array(columns * rows);
  const cover = new Float32Array(columns * rows);
  const bright = () => 0.62 + 0.38 * random();

  for (let i = 0; i < stat.length; i++) {
    if (key === "latent") {
      // Uneven, like grain: some cells come up long before their neighbors.
      base[i] = stat[i] ? Math.min(0.9, strength * (0.15 - 0.85 * Math.log(1 - random()))) : FOG * random() ** 3;
    } else if (key === "difference") {
      base[i] = random();
      cover[i] = stat[i] ? (base[i] + 0.36 + 0.28 * random()) % 1 : base[i];
    } else {
      // Worked out for multiply, with black as the flat tone. Screen is the same with both layers inverted.
      const flat = random() < FLAT;
      let b = stat[i] || flat ? bright() : 0;
      let c = flat ? 0 : bright();
      // Half the time the black cell is in the base instead, so neither layer has more of them where the stat is.
      if (flat && random() < FLAT) b = 0;
      if (key === "screen") [b, c] = [1 - b, 1 - c];
      base[i] = b;
      cover[i] = c;
    }
  }
  return { columns, rows, base, cover };
}

/** Blends the two layers of a plate into gray pixels, one per cell. */
export function develop(pixels: Uint8ClampedArray, { base, cover }: Field, blend: Blend) {
  for (let i = 0; i < base.length; i++) {
    const value = blend(base[i], cover[i]) * 255;
    pixels[i * 4] = pixels[i * 4 + 1] = pixels[i * 4 + 2] = value;
    pixels[i * 4 + 3] = 255;
  }
}

/** Two or more modes at once, each by its share. */
export const mixed =
  (shares: [Mode, number][]): Blend =>
  (b, s) => {
    let sum = 0;
    for (const [mode, share] of shares) if (share) sum += share * blends[mode](b, s);
    return sum;
  };
