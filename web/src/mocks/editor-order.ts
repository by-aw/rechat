/** How far apart the clips start on the timeline, in pixels. One clip is one screen. */
export const STEP = 340;

/** The editor's screens in order, with what each one's clip says. The same order as `paths.editor` in index.ts, after the sign-in screen, which has no timeline. */
export const order = [
  { id: "cover", clip: "move slider" },
  { id: "clocks", clip: "total clocks" },
  { id: "top-clock", clip: "top clock" },
  { id: "guess", clip: "guess the clock" },
  { id: "duo", clip: "your duo" },
  { id: "word", clip: "your word" },
  { id: "roast", clip: "nib’s roast" },
  { id: "share", clip: "share" },
] as const;

export type EditorId = (typeof order)[number]["id"];
