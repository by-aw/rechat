"use client";

import { ATELIER, Backdrop, Bar, BLACK, BLUE, Cursor, cx, Glyphs, GREEN, HOT, Rise, SKY, Swipe, T, useCount, vars, YELLOW } from "@/wrapped/parts";
import css from "@/wrapped/wrapped.module.css";
import { Still, tag, tall, Title, useStill, useStory } from "./fm-parts";
import m from "./fm.module.css";
import type { Part } from "./story";

/** The line the columns stand on, how tall yours gets, and where each column is. */
const FLOOR = 1874;
const TALLEST = 760;
const YOURS = { x: 38, w: 226 };
const THEIRS = [300, 560, 820];
const WIDE = 200;
/** A cursor stands on its column, with its name tag this far above it. */
const STANDS = 9;

const HUES = [BLUE, GREEN, HOT];

/** 1: their columns. 2: yours shoots up, and the number with it. 3: "of atelier’s last.fm plays for". 4: the artist, once that's typed. 5: how many. 6: "Swipe". */
const BEATS = [500, 1700, 3000, 3900, 5000, 5800];

/** The share of the server's plays you have for one artist, with everyone's plays as columns, to scale. */
export function Carried({ carried }: { carried: Part<"carried"> }) {
  const { artist, percent, percents, you, others } = carried;
  const still = useStill();
  const beat = useStory(BEATS);
  // In step with your column, which is at its top after six poses too.
  const ticking = useCount(percents.length - 1, 127, beat >= 2);
  const counted = still ? percents.length - 1 : ticking;
  const line = percents[counted];
  const scale = (plays: number) => Math.max(6, (TALLEST * plays) / you.plays);
  const yours = beat >= 2 ? TALLEST : scale(others[others.length - 1].plays) / 2;

  return (
    <Still>
      <Backdrop color={YELLOW} />
      <T x={546} y={118} size={58} color={BLACK} center typed>
        you’re
      </T>
      {beat >= 2 && (
        <Rise>
          <Glyphs key={counted} line={line} x={546 - line.width / 2} y={500} fill={ATELIER} label={`${percent}%`} />
        </Rise>
      )}
      {beat >= 3 && (
        <T x={546} y={560} size={58} color={BLACK} center typed gap={18}>
          of atelier’s last.fm plays for
        </T>
      )}
      {beat >= 4 && (
        <Title name={artist} y={760 - tall(artist) / 2 + (artist.rows.length > 1 ? 45 : 0)} color={BLACK} back={YELLOW} fill={BLACK} />
      )}

      {others.map((other, i) => {
        const height = scale(other.plays);
        return (
          beat >= 1 && (
            <div key={i}>
              <div className={cx(css.abs, css.pop)} style={{ left: THEIRS[i], top: FLOOR - height, width: WIDE, height, background: BLACK, ...vars({ i, gap: "160ms" }) }} />
              <Cursor x={THEIRS[i] - 58} y={FLOOR - height - STANDS} hue={HUES[i]} name={tag(other.name)} i={i} className={cx(css.pop, m.short, m.stands)} style={vars({ gap: "160ms", delay: "120ms" })} />
            </div>
          )
        );
      })}
      <div
        className={cx(css.abs, css.step, css.slow)}
        style={{ left: YOURS.x, top: FLOOR - yours, width: YOURS.w, height: yours, background: ATELIER }}
      />
      {/* It rides up on your bar without the cursors' shuffle sound, which clashed with the count's clicks (Mason, Dec 25). */}
      <div data-silent style={{ display: "contents" }}>
        <Cursor x={YOURS.x + 6} y={FLOOR - yours - STANDS} hue={SKY} name="you" className={cx(css.step, css.slow, m.short, m.stands)} />
      </div>

      {beat >= 5 &&
        [you, ...others].map(({ label }, i) => (
          <T key={i} x={i === 0 ? YOURS.x + YOURS.w / 2 : THEIRS[i - 1] + WIDE / 2} y={FLOOR + 16} size={47} color={BLACK} center className={css.pop} style={vars({ i, gap: "120ms" })}>
            {label}
          </T>
        ))}

      <Bar />
      {beat >= 6 && <Swipe tone={BLACK} />}
    </Still>
  );
}
