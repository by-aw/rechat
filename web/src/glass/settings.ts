import type { Color } from "@/text/effects";
import type { ShapeName } from "./shapes";

/** The glass on "event" in the Atelier file. Positions and sizes are in ems. */
export const glassDefaults = {
  color: "white" as Color,
  shape: "nibs" as ShapeName,
  /** How wide the glass is. */
  size: 2.377,
  /** The middle of the glass, from the start of the word and up from its baseline. */
  x: 0.4125,
  y: 0.2543,
  /** Figma's depth: how far in from the edge it bends, and how much. On the shape at its size in Figma. */
  depth: 100,
  /** How strongly it bends, from 0 for flat. */
  refraction: 1,
  /** How far the colors split. */
  dispersion: 1,
  /** How sharply the bend picks up toward the edge. */
  curve: 2.7,
  /** The fine dark line around the glass. */
  outline: 1.7,
  /** Degrees to the right. */
  angle: 0,
  /** Seconds to turn all the way round, when it moves. */
  turn: 90,
};

export type GlassSettings = typeof glassDefaults;
