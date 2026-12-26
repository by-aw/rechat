import { shapes } from "@/glass/shapes";
import type { Color } from "@/text/effects";
import { CAP_HEIGHT } from "@/text/metrics";
import { TIGHT, drawable, outline } from "@/text/outline";
import type { Layer } from "./scene";

// Things to put behind the glass. Server only, as the words are drawn from the font file.
// Lengths are in hundredths of the screen's width.

const paint = (color: Color) => `var(--color-${color})`;

/** What Chalet can draw of some text, in lowercase like the headlines. */
const line = (text: string) => text.split(/\s+/).map(drawable).filter(Boolean).join(" ").toLowerCase();

type Look = { x?: number; y?: number; height: number; color: Color };

/** A word in Chalet, with its capitals `height` tall and their top left at `x`, `y`. Also how wide it came out. */
export function word(text: string, { x = 0, y = 0, height, color }: Look) {
  const { d, width } = outline(line(text), TIGHT);
  const scale = height / CAP_HEIGHT;
  return { svg: `<path transform="translate(${x} ${y}) scale(${scale.toFixed(5)})" d="${d}" fill="${paint(color)}"/>`, width: width * scale };
}

/** A word that runs across the screen forever. `speed` is how far it moves each second, and to the left if it's negative. */
export function marquee(text: string, { y = 0, height, color, gap = height * 0.45, speed = 0, from, x = 0 }: Look & { gap?: number; speed?: number; from?: Layer["from"] }): Layer {
  const { svg, width } = word(text, { height, color, y: height * 0.3 });
  return { svg, width: width + gap, height: height * 1.6, x, y: y - height * 0.3, from, dx: speed, repeat: "across" };
}

/** Atelier's wheel of nibs, `size` wide, with its middle at `x`, `y`. `spin` is degrees a second. */
export function wheel({ x, y, size, color, spin = 0, from }: { x: number; y: number; size: number; color: Color; spin?: number; from?: Layer["from"] }): Layer {
  const { d, width, height } = shapes.nibs;
  const tall = (size * height) / width;
  // A square with room to turn in.
  const side = Math.hypot(size, tall);
  const svg = `<g transform="translate(${(side - size) / 2} ${(side - tall) / 2}) scale(${(size / width).toFixed(5)})"><path d="${d}" fill="${paint(color)}" stroke="${paint(color)}" stroke-width="1.5"/></g>`;
  return { svg, width: side, height: side, x: x - side / 2, y: y - side / 2, from, spin };
}
