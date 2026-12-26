"use client";

import Image from "next/image";
import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import type { Line } from "./type";
import { counted, key } from "./sound";
import css from "./wrapped.module.css";

/** What a screen can ask of the sequence it's in. */
export type Stage = {
  /** Which screen is showing, from 0. */
  index: number;
  /** How many screens there are. */
  count: number;
  next: () => void;
  goTo: (index: number) => void;
  /** A screen holds the gate open while the person may swipe on. */
  gate: (token: object, open: boolean) => void;
  /** Coins so far. */
  coins: number;
  /** Counts coins once for each `key`, however often it's called. */
  /** `quiet` leaves out the coin sound, for when the answer has just made its own. */
  earn: (key: string, coins: number, quiet?: boolean) => void;
  /** The notes the person left. */
  mine: string[];
  leave: (note: string) => void;
  /** Gives what's around the stage a color, up to behind the browser's own bars. */
  paint: (color: string) => void;
};

export const StageContext = createContext<Stage | null>(null);

export function useStage(): Stage {
  const stage = useContext(StageContext);
  if (!stage) throw new Error("This part only works inside Wrapped");
  return stage;
}

export const cx = (...names: (string | false | null | undefined)[]) =>
  names.filter(Boolean).join(" ");

/** CSS variables for `style`: `vars({ i: 2 })` sets `--i`. */
export const vars = (values: Record<string, string | number>) =>
  Object.fromEntries(
    Object.entries(values).map(([name, value]) => [`--${name}`, value]),
  ) as CSSProperties;

export const WHITE = "var(--color-white)";
export const BLACK = "var(--color-black)";
export const SKY = "var(--color-sky)";
export const YELLOW = "var(--color-yellow)";
export const ATELIER = "var(--color-atelier)";
export const GREEN = "var(--w-green)";
export const BLUE = "var(--w-blue)";
export const HOT = "var(--w-hot)";
export const INK = "var(--w-ink)";
/** The labels above frames, and quieter text. */
export const FAINT = "rgb(255 255 255 / 0.7)";

/** What's still to come on one screen, so a swipe can jump past it. */
export type Skips = {
  /** `jump` goes straight to the end of something that's playing. Returns how to take it back. */
  add: (jump: () => void) => () => void;
  /** Takes out everything that was added, to be jumped to its end. */
  take: () => (() => void)[];
};

export function makeSkips(): Skips {
  const jumps = new Set<() => void>();
  return {
    add: (jump) => {
      jumps.add(jump);
      return () => void jumps.delete(jump);
    },
    take: () => {
      const all = [...jumps];
      jumps.clear();
      return all;
    },
  };
}

/** Every screen has its own, so skipping one leaves the one that's sliding off alone. */
export const SkipsContext = createContext<Skips | null>(null);

/**
 * How many of `times` (in ms, counted from when it's switched on) have passed. A sequence is written as a list of
 * beats, and shows more as the count goes up. Swiping before the end jumps to the last beat.
 */
export function useBeats(times: readonly number[], on = true): number {
  const skips = useContext(SkipsContext);
  const [beat, setBeat] = useState(0);
  useEffect(() => {
    if (!on) return;
    const timers = times.map((time, i) => setTimeout(() => setBeat(i + 1), time));
    const stop = () => timers.forEach(clearTimeout);
    const undo = skips?.add(() => {
      stop();
      setBeat(times.length);
    });
    return () => {
      stop();
      undo?.();
    };
  }, [times, on, skips]);
  return beat;
}

/**
 * Counts from 0 up to `last`, a step every `ms`, once it's switched on. Swiping jumps to the end, unless `skippable` is
 * off: that's for a clock someone is playing against.
 */
export function useCount(last: number, ms: number, on = true, skippable = true): number {
  const skips = useContext(SkipsContext);
  const [count, setCount] = useState(0);
  /** How many steps have been heard. The timer goes on after the last one, and those are silent. */
  const heard = useRef(0);
  useEffect(() => {
    if (!on) return;
    const timer = setInterval(() => {
      if (heard.current < last) {
        heard.current++;
        counted(ms);
      }
      setCount((n) => (n < last ? n + 1 : n));
    }, ms);
    const undo = skippable
      ? skips?.add(() => {
          heard.current = last;
          setCount(last);
        })
      : undefined;
    return () => {
      clearInterval(timer);
      undo?.();
    };
  }, [last, ms, on, skippable, skips]);
  return count;
}

/** Fills the screen behind a scene, past the frame's own edges. What's around the stage takes the same color. */
export function Backdrop({
  color,
  was,
}: {
  color: string;
  /** The color it had before. It flickers between the two before it settles. */
  was?: string;
}) {
  const { paint } = useStage();
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    // Not from a screen that's on its way out.
    if (!ref.current?.closest("[inert]")) paint(color);
  }, [color, paint]);
  return (
    <div
      key={color}
      ref={ref}
      className={cx(css.bleed, was && css.flash)}
      style={{ background: color, ...(was ? vars({ was, to: color }) : null) }}
    />
  );
}

/**
 * How big lettering arrives: it glides up into place on a smooth curve. Put its selection box in with it, so they move as
 * one group.
 */
export function Rise({
  delay = 0,
  from,
  children,
}: {
  delay?: number;
  /** How far below its place it starts. */
  from?: number;
  children: ReactNode;
}) {
  return (
    <div
      className={css.rise}
      style={vars({ delay: `${delay}ms`, ...(from === undefined ? null : { rise: from }) })}
    >
      {children}
    </div>
  );
}

/** A line of Chalet, drawn as shapes. `x` is where it starts and `y` its baseline. It arrives in a `Rise`. */
export function Glyphs({
  line,
  x,
  y,
  fill = WHITE,
  className,
  label,
}: {
  line: Line;
  x: number;
  y: number;
  fill?: string;
  /** For every letter. */
  className?: string;
  label?: string;
}) {
  return (
    <svg
      className={cx(css.abs, css.type)}
      style={{ left: x, top: y }}
      width="1"
      height="1"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {line.glyphs.map((d, i) => (
        <path key={i} d={d} fill={fill} className={className} />
      ))}
    </svg>
  );
}

/** Lettering lifted from the frames as shapes, already in its place. `dx` and `dy` move it. It arrives in a `Rise`. */
export function Letters({
  paths,
  dx = 0,
  dy = 0,
  fill = WHITE,
  label,
}: {
  paths: string[];
  dx?: number;
  dy?: number;
  fill?: string;
  label: string;
}) {
  return (
    <svg
      className={cx(css.abs, css.letters)}
      style={{ left: dx, top: dy }}
      width="1"
      height="1"
      role="img"
      aria-label={label}
    >
      {paths.map((d, i) => (
        <path key={i} d={d} fill={fill} />
      ))}
    </svg>
  );
}

/**
 * Figma's selection box: a thin outline, a square handle on each corner and, for text, a line under it. It never comes
 * after what's in it: around big lettering, put both in a `Rise`. Around a `Card` that moves, put it inside without a place or size, and it sits on the card's edge.
 */
export function Select({
  x = 0,
  y = 0,
  w,
  h,
  color,
  fill = BLACK,
  handle = 16.7,
  stroke = 1.3,
  base,
  corners = "tl tr bl br",
}: {
  x?: number;
  y?: number;
  w?: number;
  h?: number;
  color: string;
  /** What's inside the handles: the color of the screen behind. */
  fill?: string;
  handle?: number;
  stroke?: number;
  /** The baselines of the text inside. */
  base?: { y: number; x1: number; x2: number }[];
  corners?: string;
}) {
  const edge = `${stroke}px solid ${color}`;

  return (
    <div
      className={css.select}
      style={{
        border: edge,
        ...(w === undefined || h === undefined
          ? // Out from inside the card's own 1px border.
            { inset: -1 - stroke / 2 }
          : {
              left: x - stroke / 2,
              top: y - stroke / 2,
              width: w + stroke,
              height: h + stroke,
            }),
      }}
    >
      {base?.map((line) => (
        <b
          key={line.y}
          style={{
            top: line.y - y - stroke,
            left: line.x1 - x - stroke / 2,
            right: x + (w ?? 0) - line.x2 - stroke / 2,
            borderTop: edge,
          }}
        />
      ))}
      {corners.split(" ").map((corner) => (
        <i
          key={corner}
          style={{
            left: corner[1] === "l" ? -stroke / 2 : `calc(100% + ${stroke / 2}px)`,
            top: corner[0] === "t" ? -stroke / 2 : `calc(100% + ${stroke / 2}px)`,
            width: handle,
            height: handle,
            background: fill,
            border: edge,
          }}
        />
      ))}
    </div>
  );
}

/** Text in the mono font. `y` is the top of its first line; with `center`, `x` is its middle. */
export function T({
  x,
  y,
  size = 72,
  color = WHITE,
  center,
  w,
  typed,
  gap,
  delay,
  lead,
  stay,
  className,
  style,
  children,
}: {
  x: number;
  y: number;
  size?: number;
  color?: string;
  center?: boolean;
  /** Wraps at this width. Without it, lines break only where the text says. */
  w?: number;
  /** Gets typed, as in Figma. The rest is for `Typed`. */
  typed?: boolean;
  gap?: number;
  delay?: number;
  lead?: number;
  stay?: number;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}) {
  return (
    <p
      className={cx(css.mono, css.abs, center && css.center, className)}
      style={{
        left: x,
        top: y,
        fontSize: size,
        color,
        width: w,
        whiteSpace: w ? "pre-wrap" : undefined,
        ...style,
      }}
    >
      {typed && typeof children === "string" ? (
        <Typed text={children} gap={gap} delay={delay} lead={lead} stay={stay} />
      ) : (
        children
      )}
    </p>
  );
}

/** A letter at a time, with "fi" and "fl" kept whole so the font can join them. */
const LETTERS = /f[il]|[\s\S]/gu;

/** The least a caret flashes before it types: on, then off. */
const FLASH = 360;

/**
 * Text that's typed the way it is in Figma: a caret flashes, and from the first letter there's a box around the text
 * that grows with it. Then someone clicks away, and both are gone. Inside a `Card` there's only the caret.
 *
 * Only what's typed so far is there, so the box is as big as the text, and centered text spreads to both sides.
 */
export function Typed({
  text,
  gap = 16,
  delay = 0,
  lead = 480,
  stay = 720,
}: {
  text: string;
  gap?: number;
  /** When the first letter comes, if there's been time for the caret to flash. */
  delay?: number;
  /** How long before that the caret shows up. */
  lead?: number;
  /** How long the caret and the box stay after the last letter. */
  stay?: number;
}) {
  const letters = text.match(LETTERS) ?? [];
  const last = letters.length;
  // How many letters there are. -1 is before the caret, and one more than there are letters is after it.
  const [count, setCount] = useState(-1);
  const skips = useContext(SkipsContext);

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const timer = setTimeout(() => setCount(last + 1), delay);
      const undo = skips?.add(() => setCount(last + 1));
      return () => {
        clearTimeout(timer);
        undo?.();
      };
    }
    const start = Math.max(delay, Math.min(lead, FLASH));
    const timers = [
      setTimeout(() => setCount(0), Math.max(0, start - lead)),
      setTimeout(() => setCount(last + 1), start + last * gap + stay),
    ];
    let typing: ReturnType<typeof setInterval> | undefined;
    timers.push(
      setTimeout(() => {
        const from = performance.now();
        const type = () => {
          const typed = Math.floor((performance.now() - from) / gap) + 1;
          if (typed <= last) key();
          setCount((count) => Math.max(count, Math.min(typed, last)));
          if (typed >= last) clearInterval(typing);
        };
        typing = setInterval(type, gap);
        type();
      }, start),
    );
    const stop = () => {
      timers.forEach(clearTimeout);
      clearInterval(typing);
    };
    const undo = skips?.add(() => {
      stop();
      setCount(last + 1);
    });
    return () => {
      stop();
      undo?.();
    };
  }, [last, gap, delay, lead, stay, skips]);

  const editing = count >= 0 && count <= last;
  return (
    <>
      <span className={css.unseen}>{text}</span>
      <span aria-hidden>
        {letters.slice(0, Math.max(0, count)).join("")}
        {editing && (
          <i
            className={cx(css.caret, (count === 0 || count === last) && css.idle)}
          />
        )}
      </span>
      {editing && count > 0 && <i className={css.bounds} />}
    </>
  );
}

/** A dark frame with its Figma name above it. Children are placed from its top left corner. */
export function Card({
  x,
  y,
  w,
  h,
  label = "Frame 2324322466",
  tone = FAINT,
  edge,
  bg,
  className,
  style,
  children,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  label?: string | null;
  /** The color of the name. */
  tone?: string;
  edge?: string;
  bg?: string;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
}) {
  return (
    <div
      // An empty one has its text on top of it, which wouldn't move along.
      data-tap={children ? "" : undefined}
      className={cx(css.card, className)}
      style={{
        left: x,
        top: y,
        width: w,
        height: h,
        borderColor: edge,
        background: bg,
        ...style,
      }}
    >
      {label && (
        <span className={css.label} style={{ color: tone }}>
          {label}
        </span>
      )}
      {children}
    </div>
  );
}

/** An atelier coin. `x` and `y` are its middle. With `flow` it sits in the line of text it's in. */
export function Coin({
  x,
  y,
  flow,
}: {
  x?: number;
  y?: number;
  flow?: boolean;
}) {
  return (
    <span
      className={cx(css.coin, css.mono, flow && css.flow)}
      style={{ left: x, top: y, fontSize: 47 }}
      aria-hidden
    >
      <span className={css.coinLetter}>a</span>
    </span>
  );
}

/** The line a frame ends on when it gives out coins: "+5 (coin) atelier coin". Placed inside a card. */
export function Prize({
  coins,
  x,
  y,
}: {
  coins: number;
  /** The middle of the coin. */
  x: number;
  y: number;
}) {
  return (
    <>
      <T x={x - 75.9} y={y - 26} size={47} color={YELLOW} center>
        +{coins}
      </T>
      <Coin x={x} y={y} />
      <T x={x + 211.3} y={y - 26} size={47} color={YELLOW} center>
        atelier coin
      </T>
    </>
  );
}

const ARROW_EDGE =
  "M10.9976 7.80002C12.3275 6.47006 14.3121 6.04019 16.0732 6.7006L51.2461 19.8904C53.212 20.6277 54.4699 22.5579 54.3505 24.6541C54.2311 26.7503 52.7622 28.5252 50.7253 29.0345L35.9307 32.7331L32.232 47.5277C31.7228 49.5646 29.9479 51.0336 27.8516 51.153C25.7554 51.2724 23.8252 50.0145 23.088 48.0485L9.89814 12.8756C9.23773 11.1145 9.6676 9.12997 10.9976 7.80002Z";
const ARROW_FILL =
  "M14.9504 9.69455C14.3634 9.47441 13.7019 9.6177 13.2586 10.061C12.8152 10.5043 12.6719 11.1659 12.8921 11.7529L26.0819 46.9258C26.3277 47.5811 26.9711 48.0004 27.6698 47.9606C28.3686 47.9208 28.9602 47.4312 29.1299 46.7522L33.2939 30.0964L49.9497 25.9324C50.6287 25.7627 51.1184 25.171 51.1582 24.4723C51.198 23.7735 50.7787 23.1301 50.1233 22.8844L14.9504 9.69455Z";

/** The arrow of a multiplayer cursor, `size` wide. */
export function Arrow({ hue, size = 63.95 }: { hue: string; size?: number }) {
  return (
    <svg
      className={css.arrow}
      style={{ top: size * 0.625, left: size * 0.575 }}
      width={size}
      height={size}
      viewBox="0 0 64 64"
      aria-hidden
    >
      <path d={ARROW_EDGE} fill={WHITE} fillRule="evenodd" />
      <path d={ARROW_FILL} fill={hue} fillRule="evenodd" />
    </svg>
  );
}

/** Someone's cursor, with their name on a tag, or in small print over what they're saying. `x` and `y` are the corner of its Figma layer. */
export function Cursor({
  x,
  y,
  hue,
  name,
  chat,
  rot,
  i = 0,
  className,
  style,
}: {
  x: number;
  y: number;
  hue: string;
  name?: string;
  chat?: ReactNode;
  /** Degrees it's tilted by. */
  rot?: number;
  i?: number;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <div
      className={cx(css.cursor, className)}
      style={{
        left: x,
        top: y,
        ...vars({ hue, i, ...(hue === HOT ? { edge: "#cb0b96" } : {}) }),
        ...style,
      }}
    >
      <div
        className={css.tilt}
        style={{ rotate: rot ? `${rot}deg` : undefined }}
      >
        <div className={css.boil}>
          <Arrow hue={hue} />
          {chat ? (
            <span className={cx(css.bubble, name && css.signed)}>
              {name && <span className={css.who}>{name}</span>}
              {chat}
            </span>
          ) : (
            name && <span className={css.tag}>{name}</span>
          )}
        </div>
      </div>
    </div>
  );
}

/** "Swipe ↓". While it shows, swiping goes on to the next screen. Before that, it skips to the end of this one. */
export function Swipe({ tone = YELLOW }: { tone?: string }) {
  const { gate, next } = useStage();
  useEffect(() => {
    const token = {};
    gate(token, true);
    return () => gate(token, false);
  }, [gate]);
  return (
    <button
      type="button"
      className={cx(css.swipe, css.pop)}
      style={{ color: tone }}
      onClick={next}
    >
      Swipe <span className={css.nod}>↓</span>
    </button>
  );
}

/** The bar along the bottom edge: how far through the screens you are. It's never a timer. */
export function Bar() {
  const { index, count } = useStage();
  const part = index / (count - 1);
  return (
    <div className={css.bottom}>
      <div
        className={css.bar}
        role="progressbar"
        aria-valuenow={Math.round(part * 100)}
      >
        <i style={{ width: `calc(${part * 100}% + ${part > 0 ? 1 : 0}px)` }} />
      </div>
    </div>
  );
}

/** The members whose avatars are in the file bar, as the frames have them. */
const AVATARS = [
  "oofus",
  "wumperzz",
  "superellipses",
  "caliafiore",
  "itsdrexel",
  "xerox",
  "kirdercee",
];

/** Figma's bar across the top: who's in the file, play and Share. */
export function TopBar({ shown }: { shown: number }) {
  return (
    <div className={css.top}>
      <div className={css.topbar} />
      {AVATARS.slice(0, shown).map((name, i) => (
        // Pictures ignore presses, so what gives when you tap it is the circle around it.
        <span
          key={name}
          className={cx(css.avatar, css.pop)}
          style={{ left: 38 + 66.09 * i, ...vars({ i, gap: "90ms" }) }}
        >
          <Image src={`/wrapped/avatars/${name}.png`} width={94} height={94} loading="eager" alt="" />
        </span>
      ))}
      {shown > AVATARS.length && (
        <span
          className={cx(css.avatar, css.more, css.pop)}
          style={{
            left: 38 + 66.09 * AVATARS.length,
            ...vars({ i: AVATARS.length, gap: "90ms" }),
          }}
        >
          +90
        </span>
      )}
      <svg
        className={css.abs}
        style={{ left: 752, top: 37 }}
        width="85"
        height="94"
        viewBox="752 37 85 94"
        aria-hidden
      >
        <path
          d="M825 84L764 119V49L825 84Z"
          fill="none"
          stroke={WHITE}
          strokeWidth="4"
        />
      </svg>
      <span className={css.share}>Share</span>
    </div>
  );
}

/** A picture from `public/wrapped`, at its place in the frame. */
export function Picture({
  src,
  x,
  y,
  w,
  h,
  className,
  style,
  children,
}: {
  src: string;
  x: number;
  y: number;
  w: number;
  h: number;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
}) {
  return (
    <div
      data-tap
      className={cx(css.abs, className)}
      style={{ left: x, top: y, width: w, height: h, ...style }}
    >
      <Image
        src={`/wrapped/${src}`}
        width={Math.round(w)}
        height={Math.round(h)}
        style={{ display: "block", width: "100%", height: "100%" }}
        loading="eager"
        draggable={false}
        alt=""
      />
      {children}
    </div>
  );
}
