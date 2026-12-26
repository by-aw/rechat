"use client";

import { createContext, use, type ReactNode } from "react";

/** Goes to the next screen. Does nothing in the overview. */
export const Advance = createContext<() => void>(() => {});

/** The one big button on a screen: a slab along the bottom edge. White, or `dark` on a bright background. `tall` fills about half the screen. */
export function Slab({ children, dark = false, tall = false }: { children: ReactNode; dark?: boolean; tall?: boolean }) {
  const advance = use(Advance);
  return (
    <button
      type="button"
      onClick={advance}
      className={`relative z-20 -mx-5 -mb-[calc(env(safe-area-inset-bottom)+1.5rem)] flex shrink-0 cursor-pointer justify-between px-5 pt-5 pb-[calc(env(safe-area-inset-bottom)+1.25rem)] text-left outline-offset-[-6px] focus-visible:outline-3 ${tall ? "min-h-[46cqh] items-end text-[min(18cqw,9.5cqh)] leading-[0.98]" : "items-center text-[1.75rem] leading-none"} ${
        dark ? "bg-black text-white outline-white active:bg-charcoal" : "bg-white text-black outline-black active:bg-silver"
      }`}
    >
      <span>{children}</span>
      <span aria-hidden>→</span>
    </button>
  );
}
