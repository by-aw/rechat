"use client";

import { use, useEffect, useState, type ReactNode } from "react";
import { Advance } from "./advance";

/**
 * A number that runs up from zero, like one being scrubbed in Figma's panel. With `glyphs`, the digits 0 to 9 drawn
 * some other way (in Chalet, on the server), it's made of those. Still, it's the number.
 */
export function Counter({ value, animate, glyphs, delay = 0 }: { value: number; animate: boolean; glyphs?: ReactNode[]; delay?: number }) {
  const [shown, setShown] = useState(animate ? 0 : value);

  useEffect(() => {
    if (!animate || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const frame = requestAnimationFrame(() => setShown(value));
      return () => cancelAnimationFrame(frame);
    }
    let frame = 0;
    let began = 0;
    const tick = (now: number) => {
      began ||= now;
      const t = Math.min(1, Math.max(0, now - began - delay) / 1500);
      setShown(Math.round(value * (1 - (1 - t) ** 3)));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, animate, delay]);

  if (!glyphs) return <>{shown.toLocaleString("en-US")}</>;
  return (
    <span aria-hidden className="flex gap-[0.04em]">
      {[...String(shown)].map((digit, i) => (
        <span key={i}>{glyphs[Number(digit)]}</span>
      ))}
    </span>
  );
}

/** A plain button that goes to the next screen. */
export function Go({ children, className = "" }: { children: ReactNode; className?: string }) {
  const advance = use(Advance);
  return (
    <button type="button" onClick={advance} className={`relative z-20 cursor-pointer outline-offset-2 outline-white focus-visible:outline-2 ${className}`}>
      {children}
    </button>
  );
}

type GuessProps = {
  options: { name: string; label: ReactNode }[];
  answer: string;
  clocks: number;
  picked?: string;
};

/**
 * Guess the clock as a component set: the four authors are its variants, inside the dashed box. Pick one, and the
 * "author" property in the panel underneath is set to it.
 */
export function GuessSet({ options, answer, clocks, picked: start }: GuessProps) {
  const [picked, setPicked] = useState(start);
  const won = picked === answer;

  return (
    <>
      <p className="font-mono text-sm font-light text-sky" aria-live="polite">
        {!picked ? `${clocks} people clocked this. Who posted it?` : won ? "You know your girls." : `It was ${answer}. Awkward.`}
      </p>
      <div className="relative mt-7">
        <p aria-hidden className="absolute bottom-full left-0 mb-1.5 font-mono text-[0.625rem] leading-none text-magenta">
          ❖ who ate
        </p>
        <ul className="flex flex-col gap-2 border border-dashed border-magenta p-2">
          {options.map(({ name, label }) => {
            const right = picked && name === answer;
            return (
              <li key={name}>
                <button
                  type="button"
                  disabled={!!picked}
                  onClick={() => setPicked(name)}
                  className={`relative z-20 flex w-full cursor-pointer items-baseline justify-between gap-3 border px-3 py-[1.1cqh] text-left text-[1.6rem] leading-tight outline-offset-2 outline-white focus-visible:outline-2 active:bg-white active:text-black disabled:cursor-default ${
                    right ? "border-green bg-green text-black" : picked === name ? "border-sky" : picked ? "border-transparent text-white/50" : "border-transparent"
                  }`}
                >
                  <span className="relative">
                    {label}
                    {picked === name && !won && <span aria-hidden className="absolute inset-x-0 top-[58%] h-1 bg-pink" />}
                  </span>
                  <span aria-hidden className={`font-mono text-[0.625rem] ${right ? "text-black" : "text-magenta"}`}>
                    {picked === name ? "your guess" : "variant"}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
      <div className="mt-auto flex items-center gap-2 bg-charcoal px-3 py-2.5 font-mono text-xs">
        <span className="w-16 text-silver">author</span>
        <span className="flex-1 bg-black px-2 py-1.5">{picked ? answer : "?"}</span>
        {picked && <Go className="bg-cyan px-3 py-1.5 font-semibold text-black">{won ? "Keep going" : "Move on"} →</Go>}
      </div>
    </>
  );
}
