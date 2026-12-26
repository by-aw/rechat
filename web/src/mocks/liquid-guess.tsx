"use client";

import { useState, type ReactNode } from "react";
import { Glass } from "@/liquid/glass";
import { GlassButton } from "@/liquid/press";

type Props = {
  post: ReactNode;
  clocks: number;
  options: { name: string; label: ReactNode }[];
  answer: string;
  /** The button, after a right or a wrong answer. */
  next: { right: ReactNode; wrong: ReactNode };
};

/** Guess who posted it. The right name fills with green, and a wrong guess with pink. */
export function LiquidOptions({ post, clocks, options, answer, next }: Props) {
  const [picked, setPicked] = useState<string>();
  const won = picked === answer;

  return (
    <>
      <Glass className="mb-auto rounded-[2rem] p-6">
        <blockquote className="text-[min(9cqw,4.6cqh)] leading-[0.95] text-balance">{post}</blockquote>
        <p className="mt-4 text-lg leading-snug font-medium" aria-live="polite">
          {!picked ? `${clocks} people clocked this. Who posted it?` : won ? "You know your girls." : `It was ${answer}. Awkward.`}
        </p>
      </Glass>
      {options.map(({ name, label }) => (
        <GlassButton
          key={name}
          disabled={!!picked}
          onPress={() => setPicked(name)}
          tint={!picked ? undefined : name === answer ? "green" : name === picked ? "pink" : undefined}
          className={`flex h-14 w-full shrink-0 items-center justify-between rounded-full px-6 text-left text-[1.5rem] leading-none ${picked && name === answer ? "text-black" : ""}`}
        >
          <span>{label}</span>
          {picked === name && <span className="text-base font-medium">your guess</span>}
        </GlassButton>
      ))}
      {picked ? (
        <GlassButton tint="atelier" className="flex h-16 w-full shrink-0 items-center justify-between rounded-full px-7 text-[1.6rem] leading-none">
          <span>{won ? next.right : next.wrong}</span>
          <span aria-hidden>→</span>
        </GlassButton>
      ) : (
        // As tall as the button that replaces it, so the names don't move when you answer.
        <p className="flex h-16 shrink-0 items-center font-medium">Trust your gut. Gossip counts as research.</p>
      )}
    </>
  );
}
