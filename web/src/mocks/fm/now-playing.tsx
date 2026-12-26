"use client";

import { useMemo } from "react";
import { Backdrop, Bar, BLACK, cx, GREEN, SKY, Swipe, T, vars, YELLOW } from "@/wrapped/parts";
import css from "@/wrapped/wrapped.module.css";
import { CoverArt } from "./cover";
import { Still, Title, useStory } from "./fm-parts";
import m from "./fm.module.css";
import type { Part } from "./story";

/** Where the covers land, in the order they fall: x, y and how far they're turned. */
const SPOTS = [
  [70, 1440, -7],
  [676, 1470, 6],
  [374, 1500, -2],
  [34, 1010, 5],
  [712, 1040, -6],
  [364, 1030, 3],
  [104, 590, -5],
  [640, 610, 7],
  [372, 540, -3],
];
const SMALL = 340;
const BIG = 600;

/** When the first cover falls, the time between them, and the wait before the big one. */
const FIRST = 1300;
const GAP = 560;
const HOLD = 700;
/** How far into its fall a cover lands (`drop` in wrapped.module.css). */
const LANDS = 312;

/** Covers fall onto the pile in the order they were posted, and the one posted most comes last. */
export function NowPlaying({ playing }: { playing: Part<"playing"> }) {
  const { title, covers, top } = playing;
  const last = FIRST + covers.length * GAP + HOLD;
  // 1: the big one lands, and the rest hop. 2: what it is. 3: how often. 4: "Swipe".
  const beats = useMemo(() => [last + LANDS, last + 900, last + 1500, last + 2500], [last]);
  const beat = useStory(beats);

  return (
    <Still>
      <Backdrop color={GREEN} />
      <Title name={title} y={150} color={BLACK} back={GREEN} delay={400} />
      <T x={546} y={372} size={47} color={BLACK} center typed delay={750}>
        songs you posted, in order
      </T>

      {covers.map((cover, i) => {
        const [x, y, turn] = SPOTS[i];
        return (
          <div
            key={i}
            className={cx(css.abs, css.drop)}
            style={{ left: x, top: y, ...vars({ low: y + SMALL, delay: `${FIRST + i * GAP}ms` }) }}
          >
            <div className={cx(m.cover, beat >= 1 && m.hop)} style={{ width: SMALL, transform: `rotate(${turn}deg)`, ...vars({ i: i % 3 }) }} data-tap>
              <CoverArt url={cover.cover} size={SMALL} />
              <div className={m.strip}>
                <p>{cover.track}</p>
                <p>{cover.artist}</p>
              </div>
            </div>
          </div>
        );
      })}

      <div className={cx(css.abs, css.drop)} style={{ left: 546 - BIG / 2, top: 830, ...vars({ low: 1630, delay: `${last}ms` }) }}>
        <div className={cx(m.cover, m.big)} style={{ width: BIG }} data-tap>
          <CoverArt url={top.cover} size={BIG} />
          <div className={m.below}>
            <p>{top.track}</p>
            <p>{top.artist}</p>
          </div>
        </div>
      </div>
      {beat >= 2 && (
        <span className={cx(css.badge, css.pop)} style={{ left: 176, top: 772, width: 440, background: SKY }}>
          {top.times > 1 ? "MOST POSTED" : "LAST POSTED"}
        </span>
      )}
      {beat >= 3 && top.times > 1 && (
        <span className={cx(css.badge, css.pop)} style={{ left: 616, top: 772, width: 300, background: YELLOW, color: BLACK }}>
          {top.times} times
        </span>
      )}

      <Bar />
      {beat >= 4 && <Swipe tone={BLACK} />}
    </Still>
  );
}
