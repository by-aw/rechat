"use client";

import { useEffect, type ReactNode } from "react";
import { Card, Coin, cx, Glyphs, Rise, Select, SKY, T, useBeats } from "./parts";
import type { Line } from "./type";
import { play } from "./sound";
import css from "./wrapped.module.css";

/** 1: a word on the score. 2: its coins. 3: how to go on. */
const SCORED = [900, 1700, 2500];

/** After a game's last question: the score, a word on it, its coins, and then `children`, to go on. */
export function Score({
  line,
  score,
  of,
  none,
  still = false,
  children,
}: {
  /** "2 of 3", in Chalet. */
  line: Line;
  score: number;
  of: number;
  /** What it says when nothing was right. */
  none: string;
  /** Shows everything right away. */
  still?: boolean;
  children: ReactNode;
}) {
  const played = useBeats(SCORED);
  useEffect(() => {
    if (!still) play("score", { delay: 0.2 });
  }, [still]);
  const beat = still ? SCORED.length : played;
  const x = 546 - line.width / 2;
  return (
    <>
      <Rise>
        <Glyphs line={line} x={x} y={850} label={`${score} of ${of}`} />
        <Select x={x - 16} y={618} w={line.width + 32} h={300} color={SKY} />
      </Rise>
      {beat >= 1 && (
        <T x={546} y={990} size={58} center typed gap={24}>
          {score === of ? "nothing gets past you." : score === 0 ? none : "could be worse."}
        </T>
      )}
      {beat >= 2 && (
        <Card x={118.5} y={1180} w={855} h={150} className={cx(css.tally, css.mono, css.arrive)}>
          +{score * 5}
          <Coin flow />
          <span>atelier coins</span>
        </Card>
      )}
      {beat >= 3 && children}
    </>
  );
}
