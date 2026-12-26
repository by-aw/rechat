"use client";

import { shapes } from "@/glass/shapes";
import { ATELIER, Backdrop, Bar, BLACK, Card, Cursor, cx, HOT, Rise, Swipe, T } from "@/wrapped/parts";
import css from "@/wrapped/wrapped.module.css";
import { Still, Title, useStory } from "../fm/fm-parts";
import type { Part } from "./story";

const { width, height, d } = shapes.nib;
const TOP = 560;
const EACH = 340;

/** 1: "nib has some notes". 2 to 4: the notes, with time to read each. 5: the end. 6: "Swipe". */
const BEATS = [600, 2000, 5000, 8000, 11000, 12000];

/** Nib goes through the member's year and leaves three notes on it. */
export function Roast({ roast: { notes, end } }: { roast: Part<"roast"> }) {
  const beat = useStory(BEATS);
  const at = Math.min(notes.length, Math.max(1, beat - 1)) - 1;
  return (
    <Still>
      <Backdrop color={ATELIER} />
      <Rise delay={150}>
        <svg className={css.abs} style={{ left: 426, top: 130 }} width="240" height="240" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="nib">
          <path d={d} fill={BLACK} />
        </svg>
      </Rise>
      {beat >= 1 && (
        <T x={546} y={410} size={58} color={BLACK} center typed>
          nib has some notes.
        </T>
      )}
      {notes.map(
        (note, i) =>
          beat >= i + 2 && (
            <Card key={i} x={118.5} y={TOP + EACH * i} w={855} h={300} bg={BLACK} label={null} className={css.arrive}>
              <T x={38} y={38} w={779} size={50} typed gap={18} delay={250}>
                {note}
              </T>
            </Card>
          ),
      )}
      {beat >= 2 && (
        // Without the cursors' shuffle sound, which clashes with the typing.
        <div data-silent style={{ display: "contents" }}>
          <Cursor x={830} y={TOP + EACH * at + 205} hue={HOT} name="nib" className={cx(css.step, css.slow)} />
        </div>
      )}
      {beat >= 5 && <Title name={end} y={1660} color={BLACK} back={ATELIER} fill={BLACK} />}
      <Bar />
      {beat >= 6 && <Swipe tone={BLACK} />}
    </Still>
  );
}
