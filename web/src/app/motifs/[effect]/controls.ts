import type { GlassSettings } from "@/glass/settings";
import { shapes } from "@/glass/shapes";
import { colors, type Effect, type Settings } from "@/text/effects";

export type Control = {
  folder: string;
  label: string;
  options?: Record<string, string>;
  min?: number;
  max?: number;
  step?: number;
};

const pick = (folder: string, label: string, names: readonly string[]): Control => ({
  folder,
  label,
  options: Object.fromEntries(names.map((name) => [name, name])),
});
const color = (label: string) => pick("Colors", label, colors);
const slide = (folder: string, label: string, min: number, max: number, step: number): Control => ({ folder, label, min, max, step });

type Controls = { [E in Effect]: Record<keyof Settings[E], Control> } & { glass: Record<keyof GlassSettings, Control> };

/** What the panel shows for every setting, in order. */
export const controls: Controls = {
  neon: {
    color: color("Letters"),
    glow: color("Glow"),
    dabSize: slide("Brush", "Dab size", 4, 60, 0.1),
    dabVariety: slide("Brush", "Size variety", 0, 0.9, 0.01),
    dabGap: slide("Brush", "Gap", 2, 40, 0.1),
    wobble: slide("Brush", "Wobble", 0, 30, 0.1),
    every: slide("Motion", "Seconds a frame", 0.02, 1, 0.01),
  },
  hollow: {
    color: color("Line"),
    dabSize: slide("Brush", "Dab size", 4, 60, 0.1),
    dabVariety: slide("Brush", "Size variety", 0, 0.9, 0.01),
    dabGap: slide("Brush", "Gap", 2, 40, 0.1),
    wobble: slide("Brush", "Wobble", 0, 30, 0.1),
    squirm: slide("Motion", "Squirm", 0, 10, 0.1),
    every: slide("Motion", "Seconds a frame", 0.02, 1, 0.01),
  },
  glitch: {
    color: color("Letters"),
    edge: color("Edge"),
    back: color("Back"),
    backShift: slide("Edge", "Back offset", 0, 40, 0.1),
    edgeWidth: slide("Edge", "Width", 0, 40, 0.1),
    spikeWidth: slide("Spikes", "Width", 0.5, 60, 0.1),
    spikeLength: slide("Spikes", "Length", 2, 400, 1),
    reach: slide("Spikes", "Reach", 0, 120, 0.1),
    detail: slide("Spikes", "Detail", 1, 4, 1),
    speed: slide("Motion", "Spike speed", -200, 200, 1),
    waveSpeed: slide("Motion", "Wave speed", -400, 400, 1),
    waveLength: slide("Motion", "Wave length", 50, 1500, 10),
    quiet: slide("Motion", "Quiet parts", 0, 1, 0.01),
  },
  melt: {
    color: color("Letters"),
    edge: color("Edge"),
    edgeWidth: slide("Edge", "Width", 0, 60, 0.1),
    dripWidth: slide("Drips", "Width", 0.5, 60, 0.1),
    dripLength: slide("Drips", "Length", 2, 400, 1),
    reach: slide("Drips", "Reach", 0, 120, 0.1),
    detail: slide("Drips", "Detail", 1, 4, 1),
    speed: slide("Motion", "Speed", -200, 200, 1),
  },
  frayed: {
    color: color("Letters"),
    edge: color("Edge"),
    edgeWidth: slide("Edge", "Width", 0, 80, 0.1),
    grain: slide("Roughness", "Grain", 0.5, 60, 0.1),
    reach: slide("Roughness", "Reach", 0, 60, 0.1),
    detail: slide("Roughness", "Detail", 1, 4, 1),
    every: slide("Motion", "Seconds a frame", 0.02, 1, 0.01),
  },
  scanline: {
    color: color("Line"),
    lineWidth: slide("Line", "Width", 0.5, 20, 0.1),
    split: slide("Line", "Split", 0, 60, 0.1),
    sliceWidth: slide("Slices", "Width", 1, 400, 1),
    sliceHeight: slide("Slices", "Height", 0.5, 60, 0.1),
    reach: slide("Slices", "Reach", 0, 60, 0.1),
    detail: slide("Slices", "Detail", 1, 4, 1),
    every: slide("Motion", "Seconds a frame", 0.02, 1, 0.01),
  },
  glass: {
    color: color("Letters"),
    shape: pick("Shape", "Shape", Object.keys(shapes)),
    size: slide("Shape", "Size", 0.5, 6, 0.01),
    x: slide("Shape", "Across", -1, 6, 0.01),
    y: slide("Shape", "Up", -1, 2, 0.01),
    angle: slide("Shape", "Angle", -180, 180, 1),
    depth: slide("Glass", "Depth", 10, 250, 5),
    refraction: slide("Glass", "Refraction", 0, 2, 0.01),
    dispersion: slide("Glass", "Dispersion", 0, 3, 0.01),
    curve: slide("Glass", "Curve", 0.5, 8, 0.1),
    outline: slide("Glass", "Dark edge", 0, 10, 0.1),
    turn: slide("Motion", "Seconds a turn", 5, 300, 1),
  },
};
