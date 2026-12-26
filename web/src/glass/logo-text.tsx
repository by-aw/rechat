import type { Color } from "@/text/effects";
import { CAP_HEIGHT, FONT_SIZE, em } from "@/text/metrics";
import { TIGHT, outline } from "@/text/outline";
import { GlassCanvas } from "./glass-canvas";
import { glassLine } from "./glass-text";
import type { Drawing } from "./paint";
import { glassDefaults } from "./settings";
import { shapes } from "./shapes";

/**
 * How each logo goes around a word: its shape, how wide it is next to the word, and its glass.
 * `halo` keeps the light off the letters, in ems, for logos that go behind them.
 * A small `close` lets narrow gaps catch light too, like the petals between atelier's nibs.
 * In Figma the depth is 100. One line of text is further from the nibs than the three there, so it has to reach further.
 */
const logos = {
  atelier: { shape: "nibs", size: 1.12, depth: 170, refraction: 2, halo: 0.07, close: 0.05 },
  nib: { shape: "nib", size: 1.9, depth: (240 * 1140.6) / shapes.nib.width, refraction: 1.15, halo: 0, close: 0.18 },
} as const;

type Props = {
  /** A short word, kept on one line. */
  children: string;
  /** Atelier's eight nibs, or the four of Nib, the bot. */
  logo?: keyof typeof logos;
  color?: Color;
  /** The color of the logo. */
  body?: Color;
  /** The color of the light along the edges, which splits into orange and blue. */
  glow?: Color;
  /** Rocks the logo slowly, unless the reader has asked for less motion. */
  animate?: boolean;
  className?: string;
};

/**
 * A word in the middle of a logo made of glass, so its light smears along the edges of the nibs.
 * From "nib website" in the Atelier file. Sized by font-size, and the logo reaches far outside its box.
 */
export function LogoText({ children, logo = "atelier", color = "white", body = "black", glow = "magenta", animate = false, className }: Props) {
  const { d, width } = outline(glassLine(children), TIGHT);
  const { shape, size, depth, refraction, halo, close } = logos[logo];
  const art = shapes[shape];
  const wide = width * size;
  // Halfway up the small letters looks more centered than halfway up the tall ones.
  const center: [number, number] = [width / 2, CAP_HEIGHT - FONT_SIZE * 0.264];
  // The nibs stick out of the logo's box a little when it turns.
  const reach = wide * 0.54;
  const area = { x: center[0] - reach, y: center[1] - reach, width: reach * 2, height: reach * 2 };
  const settings = { ...glassDefaults, shape, color, depth, refraction, outline: 0, turn: 14 };
  const drawing: Drawing = { letters: d, center, size: wide, area, settings, body, glow, halo: halo * FONT_SIZE, close, sway: 4 };

  return (
    <span role="img" aria-label={children} className={`relative inline-block shrink-0 ${className ?? ""}`} style={{ width: em(width), height: em(CAP_HEIGHT) }}>
      <GlassCanvas
        drawing={drawing}
        animate={animate}
        style={{ left: em(area.x), top: em(area.y), width: em(area.width), height: em(area.height) }}
      />
      {/* The same without the smears, until the glass is drawn or if it can't be. */}
      <svg
        aria-hidden
        viewBox={`0 0 ${width.toFixed(1)} ${CAP_HEIGHT.toFixed(1)}`}
        className="absolute inset-0 size-full overflow-visible peer-data-drawn:invisible"
      >
        <path
          d={art.d}
          fill={`var(--color-${body})`}
          transform={`translate(${center[0] - wide / 2} ${center[1] - wide / 2}) scale(${wide / art.width})`}
        />
        <path d={d} fill={`var(--color-${color})`} />
      </svg>
    </span>
  );
}
