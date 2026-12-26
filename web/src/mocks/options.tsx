"use client";

import { useState, type ReactNode } from "react";
import { Slab } from "./advance";

type Props = {
  post: ReactNode;
  clocks: number;
  options: { name: string; label: ReactNode }[];
  answer: string;
  picked?: string;
  /** The big word before an answer, and after a right or a wrong one. */
  ask: ReactNode;
  right: ReactNode;
  wrong: ReactNode;
  /** The button, after a right or a wrong answer. */
  next: { right: ReactNode; wrong: ReactNode };
};

export function Options({ post, clocks, options, answer, picked: start, ask, right, wrong, next }: Props) {
  const [picked, setPicked] = useState(start);
  const won = picked === answer;

  return (
    <>
      <div className="flex h-[22cqh] shrink-0 items-center" aria-live="polite">
        {!picked ? ask : won ? right : wrong}
      </div>
      <blockquote className="flex flex-1 flex-col justify-center gap-3">
        <p className="text-[min(10cqw,5.6cqh)] leading-[0.95] text-balance">{post}</p>
        <p className="text-lg font-medium text-sky">
          {!picked ? `${clocks} people clocked this. Who posted it?` : won ? "You know your girls." : `It was ${answer}. Awkward.`}
        </p>
      </blockquote>
      <ul className="-mx-5">
        {options.map(({ name, label }) => (
          <li key={name} className="border-t border-white/30">
            <button
              type="button"
              disabled={!!picked}
              onClick={() => setPicked(name)}
              className={`relative z-20 flex w-full cursor-pointer items-baseline justify-between gap-4 px-5 py-[1.3cqh] text-left text-[1.9rem] leading-tight outline-offset-[-4px] outline-white focus-visible:outline-2 active:bg-white active:text-black disabled:cursor-default ${
                picked && name === answer ? "bg-green text-black" : picked && name !== picked ? "text-white/60" : ""
              }`}
            >
              <span className="relative">
                {label}
                {picked === name && !won && <span aria-hidden className="absolute inset-x-0 top-[58%] h-1 bg-pink" />}
              </span>
              {picked === name && <span className="text-base font-medium">your guess</span>}
            </button>
          </li>
        ))}
      </ul>
      {picked ? <Slab>{won ? next.right : next.wrong}</Slab> : (
        // As tall as the button that replaces it, so the names don't move when you answer.
        <p className="-mb-6 flex h-18 shrink-0 items-center">Trust your gut. Gossip counts as research.</p>
      )}
    </>
  );
}
