import type { Effect, Settings } from "./effects";
import { CAP_HEIGHT } from "./metrics";
import type { Outline } from "./outline";
import { scatter, stretch } from "./strokes";

/** Everything the browser needs to draw a word. */
export type Drawing = {
  /** The letters, as an SVG path. */
  letters: string;
  /** The broken line around them, for melt and frayed. */
  brush?: string;
  /** Where the brush dabs go, for neon and hollow: a list of x, y, x, y... for each way a dab can be turned. */
  dabs?: number[][];
  /** The letters with room around them for the effect. */
  area: { x: number; y: number; width: number; height: number };
  look: Look;
};

/** An effect together with its own settings. */
export type Look = { [E in Effect]: { effect: E; settings: Settings[E] } }[Effect];

/** How many different ways a dab can be turned. */
const DAB_TURNS = 16;

export function drawWord({ d, contours, width }: Outline, look: Look): Drawing {
  const { effect, settings } = look;
  // How far the effect can go past the letters.
  let room = 60;
  let brush: string | undefined;
  let dabs: number[][] | undefined;

  if (effect === "neon" || effect === "hollow") {
    dabs = scatter(contours, settings.dabGap, DAB_TURNS, settings.wobble);
    const squirm = effect === "hollow" ? settings.squirm * 2 : 0;
    room = Math.max(room, (settings.dabSize * (1 + settings.dabVariety)) / 2 + settings.wobble + squirm);
  } else {
    if (effect === "melt" || effect === "frayed") brush = stretch(contours, settings.edgeWidth);
    const edge = effect === "scanline" ? settings.split + settings.lineWidth : settings.edgeWidth;
    room = Math.max(room, settings.reach * 1.2 + edge);
  }
  const area = { x: -room, y: -room, width: width + room * 2, height: CAP_HEIGHT + room * 2 };
  return { letters: d, brush, dabs, area, look };
}
