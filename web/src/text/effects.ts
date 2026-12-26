export const colors = [
  "atelier",
  "pink",
  "magenta",
  "cyan",
  "sky",
  "green",
  "mint",
  "yellow",
  "purple",
  "navy",
  "maroon",
  "silver",
  "white",
  "charcoal",
  "black",
] as const;
export type Color = (typeof colors)[number];

const color = (name: Color) => name;

/**
 * Every effect with its settings, as they are in Figma. Lengths are at FONT_SIZE, and times in seconds.
 * The words after each name are where it's used in the pride wall.
 */
export const defaults = {
  /** A fuzzy glow over a solid letter. SUPPORT, LOVED, ICONIC */
  neon: {
    color: color("cyan"),
    glow: color("pink"),
    /** The size of each dab of the brush, how much the sizes differ, and how far apart they are. */
    dabSize: 20.3,
    dabVariety: 0.11,
    dabGap: 7.1,
    /** How far the line of dabs wanders to either side of the letter's edge. */
    wobble: 0,
    /** Between one drawing and the next. */
    every: 0.09,
  },
  /** A wobbly glow with nothing inside. SAFE */
  hollow: {
    color: color("pink"),
    dabSize: 20.3,
    dabVariety: 0.11,
    dabGap: 4.615,
    wobble: 6,
    /** How far the line bends from one drawing to the next. */
    squirm: 1.6,
    every: 0.14,
  },
  /** Torn up and down, in two colors slightly apart. FREE */
  glitch: {
    color: color("yellow"),
    edge: color("cyan"),
    back: color("pink"),
    /** How far the back color peeks out above. */
    backShift: 4.9,
    edgeWidth: 11.07,
    /** The spikes: how wide, how long before they change, how far they reach, and how many smaller ones are on them. */
    spikeWidth: 3.8572,
    spikeLength: 92.2772,
    reach: 35.0838,
    detail: 2,
    /** How fast the spikes travel through the word, per second. */
    speed: 34,
    /** The louder stretches: how fast they roll past, how far apart they are, and how loud it is between them. */
    waveSpeed: 85,
    waveLength: 520,
    quiet: 0.3,
  },
  /** Dragged down, with a thin broken edge. AWARE */
  melt: {
    color: color("mint"),
    edge: color("cyan"),
    edgeWidth: 13.84,
    dripWidth: 4.743,
    dripLength: 92.2772,
    reach: 17.588,
    detail: 2,
    speed: 22,
  },
  /** Rough letters inside broken lines. PROTECTION */
  frayed: {
    color: color("yellow"),
    edge: color("pink"),
    edgeWidth: 27.68,
    grain: 3.6911,
    reach: 3.6911,
    detail: 3,
    every: 0.13,
  },
  /** A thin outline, split sideways. BOUNDARIES */
  scanline: {
    color: color("pink"),
    lineWidth: 2.77,
    /** How far apart the two copies of the outline are. */
    split: 6.3,
    sliceWidth: 56.8981,
    sliceHeight: 1.5,
    reach: 3.6911,
    detail: 1,
    every: 0.08,
  },
};

export type Settings = typeof defaults;
export type Effect = keyof Settings;
export const effects = Object.keys(defaults) as Effect[];
