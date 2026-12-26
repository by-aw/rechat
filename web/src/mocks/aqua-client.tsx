"use client";

import { use, useState, type ReactNode } from "react";
import { Advance } from "./advance";
import styles from "./aqua.module.css";

type PushProps = {
  children: ReactNode;
  /** The default button: blue, and breathing when `animate` is on. */
  primary?: boolean;
  animate?: boolean;
  /** Goes to the next screen. */
  advance?: boolean;
  disabled?: boolean;
  onClick?: () => void;
};

/** An Aqua push button. */
export function Push({ children, primary = false, animate = false, advance = false, disabled, onClick }: PushProps) {
  const next = use(Advance);
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => {
        onClick?.();
        if (advance) next();
      }}
      className={`${styles.button} ${primary && !disabled ? `${styles.primary} ${animate ? styles.pulse : ""}` : ""}`}
    >
      <span>{children}</span>
    </button>
  );
}

type GuessProps = {
  icon: ReactNode;
  post: string;
  clocks: number;
  options: string[];
  answer: string;
  picked?: string;
  animate: boolean;
};

/** Guess the clock as an alert: pick a radio button, press Guess, and it tells you. `picked` starts it answered. */
export function GuessAlert({ icon, post, clocks, options, answer, picked: start, animate }: GuessProps) {
  const [choice, setChoice] = useState(start);
  const [answered, setAnswered] = useState(!!start);
  const won = choice === answer;

  return (
    <div className={`${styles.body} flex flex-col gap-4`}>
      <div className="flex items-start gap-4">
        {icon}
        <div className="min-w-0 flex-1">
          <p className={`${styles.strong} text-[15px] leading-[19px] text-balance`}>“{post}”</p>
          <p className={`${styles.small} mt-2`} aria-live="polite">
            {!answered ? `${clocks} people clocked this. Who posted it?` : won ? "You know your girls." : `It was ${answer}. Awkward.`}
          </p>
        </div>
      </div>
      <div role="radiogroup" aria-label="Who posted it?" className="pl-[80px]">
        {options.map((name) => (
          <button key={name} type="button" role="radio" aria-checked={choice === name} disabled={answered} onClick={() => setChoice(name)} className={`${styles.option} ${answered && name !== answer && name !== choice ? styles.faded : ""}`}>
            <span className={`${styles.radio} ${choice === name ? styles.on : ""}`} />
            <span className={answered && name === answer ? styles.strong : ""}>{name}</span>
            {answered && name === answer && <span aria-hidden>✓</span>}
            {answered && name === choice && !won && <span className={styles.dim}>your guess</span>}
          </button>
        ))}
      </div>
      <div className={styles.buttons}>
        {answered ? (
          <Push primary animate={animate} advance>
            {won ? "Keep Going" : "Move On"}
          </Push>
        ) : (
          <Push primary animate={animate} disabled={!choice} onClick={() => setAnswered(true)}>
            Guess
          </Push>
        )}
      </div>
    </div>
  );
}
