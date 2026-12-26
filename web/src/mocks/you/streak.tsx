"use client";

import { Backdrop, Bar, BLACK, FAINT, Glyphs, GREEN, Rise, Swipe, T, useCount } from "@/wrapped/parts";
import css from "@/wrapped/wrapped.module.css";
import { Still, useStill, useStory } from "../fm/fm-parts";
import type { Part } from "./story";

/** Two weeks a row. */
const ROW = 14;
const TOP = 850;
const ROOM = 1090;

/** 1: the streak lights up, and the number with it. 2: "days in a row". 3: from when to when. 4: "Swipe". */
const BEATS = [1100, 2700, 3700, 4900];

/** The most days in a row the member posted, on a calendar of the year with a square for each day. */
export function Streak({ streak }: { streak: Part<"streak"> }) {
  const { days, from, counts, dates, ends, label } = streak;
  const still = useStill();
  const beat = useStory(BEATS);
  const last = counts.length - 1;
  const ticking = useCount(last, 140, beat >= 1);
  const { lit, line } = counts[still ? last : ticking];
  const pitch = Math.min(68, ROOM / Math.ceil(days.length / ROW));
  const wide = pitch * ROW - 8;
  const left = 546 - wide / 2;
  const hue = (posted: boolean, i: number) => (i >= from && i < from + lit ? GREEN : posted ? "rgb(255 255 255 / 0.42)" : "rgb(255 255 255 / 0.12)");

  return (
    <Still>
      <Backdrop color={BLACK} />
      {beat >= 1 && (
        <Rise>
          <Glyphs line={line} x={546 - line.width / 2} y={480} fill={GREEN} label={label} />
        </Rise>
      )}
      {beat >= 2 && (
        <T x={546} y={550} size={58} center typed>
          days in a row
        </T>
      )}
      {beat >= 3 && (
        <T x={546} y={640} size={47} color={FAINT} center typed>
          {dates}
        </T>
      )}
      <Rise delay={150}>
        <T x={left} y={TOP - 50} size={35} color={FAINT}>
          {ends[0]}
        </T>
        <T x={left + wide} y={TOP - 50} size={35} color={FAINT} style={{ translate: "-100% 0" }}>
          {ends[1]}
        </T>
        <svg className={css.abs} style={{ left, top: TOP }} width={wide} height={ROOM} role="img" aria-label={`${label} days in a row, ${dates}`}>
          {days.map((posted, i) => (
            <rect key={i} x={(i % ROW) * pitch} y={Math.floor(i / ROW) * pitch} width={pitch - 8} height={pitch - 8} fill={hue(posted, i)} />
          ))}
        </svg>
      </Rise>
      <Bar />
      {beat >= 4 && <Swipe />}
    </Still>
  );
}
