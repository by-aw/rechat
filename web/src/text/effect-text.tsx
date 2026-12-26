import type { Look } from "./drawing";
import { EffectWord } from "./effect-word";
import { defaults, type Color, type Effect, type Settings } from "./effects";
import { drawable, outline } from "./outline";

type Props<E extends Effect> = {
  children: string;
  effect: E;
  /** The inside of the letters. For hollow and scanline, the line itself. */
  color?: Color;
  /** Anything to change from how it is in Figma. Try them out at /motifs. */
  settings?: Partial<Settings[E]>;
  /** Makes it move, unless the reader has asked for less motion. */
  animate?: boolean;
  className?: string;
};

/** Text in one of atelier's effects. It's sized by font-size, and wraps between words. */
export function EffectText<E extends Effect>({ children, effect, color, settings, animate = false, className }: Props<E>) {
  const words = children.split(/\s+/).map(drawable).filter(Boolean);
  if (!words.length) return <span className={className}>{children}</span>;
  const look = { effect, settings: { ...defaults[effect], ...settings, ...(color && { color }) } } as unknown as Look;

  return (
    <span className={className}>
      <span className="sr-only">{children}</span>
      <span aria-hidden className="inline-flex flex-wrap gap-x-[0.25em] gap-y-[0.3em]">
        {words.map((word, i) => (
          <EffectWord key={i} outline={outline(word)} look={look} animate={animate} />
        ))}
      </span>
    </span>
  );
}
