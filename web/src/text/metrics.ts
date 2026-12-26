/** The size the effects were drawn at in Figma. Every length in their settings is at this size. */
export const FONT_SIZE = 234.9;
export const CAP_HEIGHT = FONT_SIZE * 0.694;

/** A length at that size, in ems. */
export const em = (n: number) => `${(n / FONT_SIZE).toFixed(4)}em`;
