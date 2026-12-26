import type { ReactNode } from "react";
import { GlassText, glassLine } from "@/glass/glass-text";
import type { GlassSettings } from "@/glass/settings";
import { shapes } from "@/glass/shapes";
import { EffectText } from "@/text/effect-text";
import type { Color, Effect, Settings } from "@/text/effects";
import { CAP_HEIGHT, FONT_SIZE, em } from "@/text/metrics";
import { TIGHT, drawable, outline } from "@/text/outline";

/** What every screen gets. Things only move in the player, so the overview stays calm and fast. */
export type ScreenProps = { animate: boolean };

/** One phone screen. It's sized by the frame around it, which is what `cqw` and `cqh` measure. */
export function Screen({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <section className={`relative flex size-full flex-col overflow-hidden px-5 pt-[calc(env(safe-area-inset-top)+3rem)] pb-[calc(env(safe-area-inset-bottom)+1.5rem)] ${className}`}>
      {children}
    </section>
  );
}

type FitProps<E extends Effect> = {
  children: string;
  effect: E;
  color?: Color;
  settings?: Partial<Settings[E]>;
  animate?: boolean;
  /** How much of the screen's width the text fills, from 0 to 100. */
  width?: number;
  /** The biggest its font size can get, so short names don't take over. */
  max?: string;
};

/** Effect text on one line, sized so it fills a width whatever it says. For names and other words we don't choose. */
export function Fit<E extends Effect>({ children, width = 88, max = "40cqh", ...look }: FitProps<E>) {
  const words = children.split(/\s+/).map(drawable).filter(Boolean);
  const ems = words.reduce((sum, word) => sum + outline(word).width / FONT_SIZE, 0) + (words.length - 1) * 0.25;
  // Nothing Chalet can draw, such as a name in emoji or another script.
  if (!words.length) return <p className="shrink-0 truncate text-[16cqw] leading-tight font-bold">{children}</p>;
  return (
    <div className="shrink-0 leading-[0] whitespace-nowrap" style={{ fontSize: `min(${(width / ems).toFixed(2)}cqw, ${max})` }}>
      <EffectText {...look}>{children}</EffectText>
    </div>
  );
}

/** The same, with each word on its own line and as big as it can go. */
export function Stack<E extends Effect>({ children, gap = "1.6cqh", ...props }: FitProps<E> & { gap?: string }) {
  return (
    <div className="flex shrink-0 flex-col" style={{ gap }}>
      {children.split(" ").map((word) => (
        <Fit key={word} {...(props as unknown as Omit<FitProps<E>, "children">)}>
          {word}
        </Fit>
      ))}
    </div>
  );
}

/** Text under glass, running down the right edge. `length` is how much of the height it fills. */
export function GlassSpine({ children, length, animate, settings }: { children: string; length: number; animate: boolean; settings?: Partial<GlassSettings> }) {
  const ems = outline(children).width / FONT_SIZE;
  return (
    <div
      className="absolute top-[6cqh] left-full origin-top-left rotate-90 leading-[0] whitespace-nowrap"
      style={{ fontSize: `${(length / ems).toFixed(2)}cqh` }}
    >
      <GlassText animate={animate} settings={settings}>
        {children}
      </GlassText>
    </div>
  );
}

/** Plain lowercase Chalet in the text color, for when an effect would be too much. Fills a width like `Fit`, or has a set size. */
export function Chalet({ children, width = 89, size, className = "" }: { children: string; width?: number; size?: string; className?: string }) {
  const { d, width: long } = outline(glassLine(children), TIGHT);
  return (
    <svg
      role="img"
      aria-label={children}
      viewBox={`0 0 ${long.toFixed(1)} ${CAP_HEIGHT.toFixed(1)}`}
      className={`shrink-0 overflow-visible fill-current ${className}`}
      style={{ fontSize: size ?? `${((width * FONT_SIZE) / long).toFixed(2)}cqw`, width: em(long), height: em(CAP_HEIGHT) }}
    >
      <path d={d} />
    </svg>
  );
}

/** The whole wheel of nibs as a flat shape. */
export function Wheel({ className }: { className?: string }) {
  const { width, height, d } = shapes.nibs;
  return (
    <svg aria-hidden viewBox={`0 0 ${width} ${height}`} className={className}>
      {/* The thin line hides the seams where the pieces of the path meet. */}
      <path d={d} fill="currentColor" stroke="currentColor" strokeWidth={1.5} />
    </svg>
  );
}

/** Only the top nib of the wheel, which points down. The clip runs through the gaps beside it. */
export function Nib({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="398 0 344 474" className={className}>
      <clipPath id="one-nib">
        <path d="M399 0V156.5C420 208 477 345 529.8 472.3H610.2C663 345 720 208 741 156.5V0Z" />
      </clipPath>
      <path d={shapes.nibs.d} fill="currentColor" clipPath="url(#one-nib)" />
    </svg>
  );
}
