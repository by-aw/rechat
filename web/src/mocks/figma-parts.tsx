import Image from "next/image";
import type { CSSProperties, ReactNode } from "react";
import { CAP_HEIGHT, FONT_SIZE, em } from "@/text/metrics";
import { TIGHT, outline } from "@/text/outline";
import { Cursor, cursorColors, type CursorColor } from "./figma-cursor";
import { dots, parsePath } from "./figma-path";
import styles from "./figma.module.css";

const palette = Object.keys(cursorColors) as CursorColor[];

/** When the cursor at `i` comes in, in milliseconds: the `first` ones are there already, then a beat, then one at a time. */
const arrival = (i: number, first: number) => (i < first ? 0 : 1100 + (i - first) * 230);

/** One cursor on the screen: where its tip is, in hundredths of the field, and what it says if it's chatting. */
export type Spot = { name: string; x: number; y: number; color?: CursorColor; chat?: ReactNode };

/**
 * Everyone's cursors over the screen, like a busy Figma file. With `animate`, `first` of them are there from the
 * start and the rest fly in from the sides one after another, then they all wander.
 */
export function Cursors({ spots, animate, first = spots.length }: { spots: Spot[]; animate: boolean; first?: number }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      {spots.map(({ name, x, y, color, chat }, i) => {
        // Different for each cursor, and the same every time.
        const roll = (n: number) => (((i + 1) * n) % 17) - 8;
        const moving = {
          "--delay": `${arrival(i, first)}ms`,
          // From past the nearer side, a little above or below.
          "--fx": `${x < 50 ? -(x + 45) : 145 - x}cqw`,
          "--fy": `${roll(3) * 2}cqh`,
          "--time": `${7 + (i % 5) * 1.3}s`,
          "--ax": `${roll(5) * 1.1}cqw`,
          "--ay": `${roll(7) * 0.7}cqh`,
          "--bx": `${roll(11) * 0.9}cqw`,
          "--by": `${roll(13) * 0.6}cqh`,
        } as CSSProperties;
        return (
          <div key={i} className={`absolute ${animate ? styles.wander : ""}`} style={{ left: `${x}%`, top: `${y}%`, ...moving }}>
            <Cursor name={name} color={color ?? palette[i % palette.length]} chat={chat} className={`origin-top-left ${animate && i >= first ? styles.arrive : ""}`} />
          </div>
        );
      })}
    </div>
  );
}

/** The bar along the top of a Figma file: who's in it, the play button, and Share. `more` is how many don't fit. */
export function TopBar({ people, more = 0, animate = false, first = people.length }: { people: { id?: string; name: string }[]; more?: number; animate?: boolean; first?: number }) {
  /** With `animate`, the avatars after the `first` ones pop in as their cursors arrive, and the count after them. */
  const pop = (i: number) => (animate && i >= first ? { className: styles.pop, style: { "--delay": `${arrival(i, first)}ms` } as CSSProperties } : { className: "" });
  return (
    <div aria-hidden className="relative -mx-5 flex h-11 shrink-0 items-center gap-3 bg-charcoal px-3">
      <div className="flex items-center">
        {people.map(({ id, name }, i) =>
          id ? (
            <Image key={i} src={`/mocks/avatars/${id}`} alt="" width={48} height={48} draggable={false} style={pop(i).style} className={`-ml-1.5 size-6 rounded-full bg-black object-cover outline-2 outline-charcoal first:ml-0 ${pop(i).className}`} />
          ) : (
            <span key={i} style={pop(i).style} className={`-ml-1.5 grid size-6 place-items-center rounded-full text-[0.6875rem] font-bold text-black outline-2 outline-charcoal first:ml-0 ${cursorColors[palette[i % palette.length]].bg} ${pop(i).className}`}>
              {[...name][0]?.toUpperCase()}
            </span>
          ),
        )}
        {more > 0 && <span style={pop(people.length).style} className={`-ml-1.5 grid h-6 min-w-6 place-items-center rounded-full bg-white px-1.5 font-mono text-[0.625rem] font-semibold text-black outline-2 outline-charcoal ${pop(people.length).className}`}>+{more}</span>}
      </div>
      <svg viewBox="0 0 16 16" fill="none" className="ml-auto size-4 stroke-white">
        <path d="M3.5 2.2 13 8 3.5 13.8Z" strokeWidth="1.2" strokeLinejoin="round" />
      </svg>
      <span className="rounded-sm bg-cyan px-3 py-1.5 text-xs leading-none font-semibold text-black">Share</span>
    </div>
  );
}

/** A dark text frame with its layer name above it, like one left on the canvas. */
export function Note({ title, children, frame = "Frame 4827", className = "" }: { title?: string; children: ReactNode; frame?: string; className?: string }) {
  return (
    <div className={`relative ${className}`}>
      <p aria-hidden className="mb-1 font-mono text-[0.5625rem] leading-none text-silver">
        {frame}
      </p>
      <div className="bg-charcoal px-3 pt-2.5 pb-3 font-mono">
        {title && <h2 className="text-[1.375rem] leading-[1.15] font-light">{title}</h2>}
        <p className={title ? "mt-3 text-[0.8125rem] leading-snug font-light" : "text-[1.125rem] leading-[1.2] font-light"}>{children}</p>
      </div>
    </div>
  );
}

/**
 * A word in lowercase Chalet as Figma's outline mode shows it: only the line of each letter, and a dot on every point.
 * It fills `width` hundredths of the screen.
 */
export function OutlineWord({ children, width = 80, className = "" }: { children: string; width?: number; className?: string }) {
  const { d, width: long } = outline(children.toLowerCase(), TIGHT);
  const points = parsePath(d).filter(({ type }) => type !== "Z").map(({ points }) => [points[points.length - 2], points[points.length - 1]] as const);
  return (
    <svg
      role="img"
      aria-label={children}
      viewBox={`0 0 ${long.toFixed(1)} ${CAP_HEIGHT.toFixed(1)}`}
      fill="none"
      className={`block shrink-0 overflow-visible stroke-current ${className}`}
      style={{ fontSize: `${((width * FONT_SIZE) / long).toFixed(2)}cqw`, width: em(long), height: em(CAP_HEIGHT) }}
    >
      <path d={d} strokeWidth={1} vectorEffect="non-scaling-stroke" />
      <path d={dots(points)} strokeWidth={3} strokeLinecap="square" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/** What to do next, at the bottom of a screen. */
export function Swipe({ late }: { late?: number }) {
  return (
    <p className={`shrink-0 pt-6 pb-4 text-center font-mono text-base text-yellow ${late === undefined ? "" : styles.late}`} style={{ "--delay": `${late ?? 0}ms` } as CSSProperties}>
      Swipe ↓
    </p>
  );
}
