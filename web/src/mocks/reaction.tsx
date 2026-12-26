import { ChaletText } from "@/text/chalet-text";
import styles from "./reaction.module.css";

const format = (n: number) => n.toLocaleString("en-US");

/**
 * A clock reaction like the ones under a Discord message, in atelier's colors. Sized by font-size.
 * With `animate`, it starts one short, then gets pressed and goes up by one.
 */
export function Reaction({ count, animate }: { count: number; animate: boolean }) {
  const move = (name: keyof typeof styles) => (animate ? styles[name] : "");

  return (
    <span aria-hidden className="block w-max">
      <span className={`relative flex items-center gap-[0.35em] rounded-[0.5em] bg-charcoal px-[0.4em] py-[0.25em] leading-none ${move("button")}`}>
        <span className={`absolute inset-0 rounded-[inherit] border-[0.07em] border-cyan bg-navy ${move("given")}`} />
        <Clock className={`relative size-[1.15em] ${move("clock")}`} />
        <span className="relative grid overflow-clip py-[0.14em]">
          <span className={`col-start-1 row-start-1 -translate-y-full text-silver opacity-0 ${move("before")}`}><ChaletText>{format(count - 1)}</ChaletText></span>
          <span className={`col-start-1 row-start-1 text-sky ${move("after")}`}><ChaletText>{format(count)}</ChaletText></span>
        </span>
      </span>
    </span>
  );
}

/** The alarm clock emoji, redrawn in the palette so it looks the same on every phone. */
export function Clock({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 36 36" className={className}>
      <path d="M10 30 7.5 34M26 30l2.5 4" className="stroke-yellow" strokeWidth="3" strokeLinecap="round" />
      <path d="M18 1.5v4" className="stroke-yellow" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M2.5 12.5a6 6 0 0 1 9-8.5zM33.5 12.5a6 6 0 0 0-9-8.5z" className="fill-yellow" />
      <circle cx="18" cy="19.5" r="14" className="fill-pink" />
      <circle cx="18" cy="19.5" r="10.2" className="fill-white" />
      <path d="M18 12v7.5h5" className="stroke-charcoal" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
  );
}
