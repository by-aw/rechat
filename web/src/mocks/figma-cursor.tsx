import type { CSSProperties, ReactNode } from "react";

/** The colors a cursor can be. All of them are bright enough for black text. */
export const cursorColors = {
  atelier: { fill: "fill-atelier", bg: "bg-atelier" },
  sky: { fill: "fill-sky", bg: "bg-sky" },
  yellow: { fill: "fill-yellow", bg: "bg-yellow" },
  cyan: { fill: "fill-cyan", bg: "bg-cyan" },
  green: { fill: "fill-green", bg: "bg-green" },
  magenta: { fill: "fill-magenta", bg: "bg-magenta" },
  mint: { fill: "fill-mint", bg: "bg-mint" },
} as const;
export type CursorColor = keyof typeof cursorColors;

type Props = {
  /** Who it is. Left out, it's only the arrow. */
  name?: string;
  color: CursorColor;
  /** What they're saying, like Figma's cursor chat. It takes the place of the name. */
  chat?: ReactNode;
  className?: string;
  style?: CSSProperties;
};

/** Someone else's cursor, like in a Figma file: an arrow with their name on a tag. Its tip is at its top left corner. */
export function Cursor({ name, color, chat, className = "", style }: Props) {
  const { fill, bg } = cursorColors[color];
  return (
    <span aria-hidden className={`pointer-events-none block w-max ${className}`} style={style}>
      <svg viewBox="0 0 16 16" className={`block size-4 stroke-black ${fill}`}>
        <path d="M1.2 1.2 5.6 14.4 8 9.2 13.6 7Z" strokeWidth="1" strokeLinejoin="round" />
      </svg>
      {chat ? (
        <span className={`ml-3 block w-max max-w-[60cqw] rounded-[1.1em] rounded-tl-[3px] px-3 py-1.5 text-[0.8125rem] leading-tight font-medium text-black ${bg}`}>{chat}</span>
      ) : (
        name && <span className={`-mt-0.5 ml-3 block max-w-[9em] truncate px-1.5 py-0.5 text-[0.6875rem] leading-tight font-medium text-black ${bg}`}>{name}</span>
      )}
    </span>
  );
}
