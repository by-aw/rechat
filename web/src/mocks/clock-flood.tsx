"use client";

import { useEffect, useState } from "react";
import { Made } from "@/wrapped/made";
import {
  ATELIER,
  Backdrop,
  Bar,
  BLACK,
  Card,
  cx,
  Glyphs,
  GREEN,
  Picture,
  Prize,
  Rise,
  Select,
  SKY,
  Swipe,
  T,
  useBeats,
  useStage,
  vars,
  WHITE,
  YELLOW,
} from "@/wrapped/parts";
import { Room } from "@/wrapped/room";
import type { Line, Lines } from "@/wrapped/type";
import { Player, type Sequence } from "@/wrapped/wrapped";
import css from "@/wrapped/wrapped.module.css";
import flood from "./clock-flood.module.css";

/*
 * Another way from "welcome to clockboard" to its question: the pile of clocks from frame 06 comes up from the bottom
 * instead of falling, and keeps growing until it's over the top of the screen. Then the clocks disappear from the bottom
 * up, and take the letters of the welcome with them. The question is a copy of the one in wrapped/clockboard.tsx. If this
 * version is picked, move the clocks there and delete this file.
 */

/** The pictures: the size that makes each clock as big as the others, and the middle of its face as a share of that. */
const FACES = [
  [456.8, 0.516, 0.508],
  [378.5, 0.492, 0.523],
  [378.5, 0.492, 0.523],
  [456.6, 0.508, 0.516],
  [443.3, 0.516, 0.508],
  [363.4, 0.5, 0.523],
  [362.7, 0.492, 0.523],
  [323, 0.5, 0.523],
] as const;

/** The pile in frame 06, where it is in wrapped/clockboard.tsx, the back one first: x and y of each picture. */
const PILE = [
  [237.2, 1804.4],
  [578.7, 1850.5],
  [200.2, 1343.8],
  [575.5, 1215.2],
  [48.5, 1573.8],
  [447.8, 1590.8],
  [733.1, 1565.9],
  [-39, 1874],
] as const;

/**
 * The ones on top of it, the lowest first: which picture, the middle of its face, and how it's tilted. A clock is 294
 * across without its bells and feet, and their middles are at least 296 apart, so they don't overlap. They go on past the
 * frame, for taller and wider screens.
 */
const MORE = [
  [6, 84, 1500, 15],
  [1, 1116, 1500, 10],
  [6, 552, 1292, 9],
  [4, 252, 1248, 5],
  [7, 1002, 1204, 14],
  [7, -30, 1144, 7],
  [2, 738, 1040, 8],
  [1, 432, 988, 15],
  [3, 1116, 920, -16],
  [2, 138, 888, 12],
  [4, 858, 764, -1],
  [5, 558, 712, 6],
  [4, -30, 636, 13],
  [7, 270, 616, 8],
  [7, 1122, 604, -7],
  [0, 750, 476, -5],
  [3, 462, 384, -6],
  [2, 102, 368, 9],
  [2, 1008, 328, 0],
  [5, 684, 184, 14],
  [6, 294, 120, 13],
  [5, -30, 100, -2],
  [6, 1122, 40, 7],
  [4, 840, -76, -4],
  [7, 528, -84, -11],
  [4, 150, -148, 4],
  [1, 1086, -256, -2],
] as const;

/** When the first clock comes, once there's been time to read the welcome. */
const START = 1100;
/** How long until the pile is at the top, and how long it takes to clear, not counting the last clock's own move. */
const FILL = 2100;
const CLEAR = 1100;
/** How long a clock takes to come up and to go, as in the CSS. */
const UP = 620;
const AWAY = 240;
/** The most a clock is late, so they don't move in rows. */
const LATE = 160;

/** The lowest clocks go as the last ones get to the top. */
const EMPTYING = START + FILL + LATE + UP - 250;
/** The clocks are gone and the question comes. */
const BEATS = [EMPTYING + CLEAR + LATE + AWAY];

/** Looks random, but is the same every time. From 0 to 1. */
const chance = (n: number) => ((n * 7919 + 104729) % 1009) / 1009;

const PLACES = [
  ...PILE.map(([x, y], face) => {
    const [size, cx, cy] = FACES[face];
    return { face, x: x + size * cx, y: y + size * cy, turn: 0 };
  }),
  ...MORE.map(([face, x, y, turn]) => ({ face, x, y, turn })),
];
const LOWEST = Math.max(...PLACES.map(({ y }) => y));
const HIGHEST = Math.min(...PLACES.map(({ y }) => y));

/** `x` and `y` are the middle of its face. */
const CLOCKS = PLACES.map((place, i) => {
  const height = (LOWEST - place.y) / (LOWEST - HIGHEST);
  const late = chance(i * 3 + 1) * LATE;
  return {
    ...place,
    in: START + height * FILL + late,
    out: EMPTYING + height * CLEAR + late,
  };
});

/** When a letter goes: with the clock that's closest to it. */
function leaves(x: number, y: number): number {
  const away = (clock: (typeof CLOCKS)[number]) => Math.hypot(clock.x - x, clock.y - y);
  return CLOCKS.reduce((best, clock) => (away(clock) < away(best) ? clock : best)).out;
}

/** A line of the welcome, like `Glyphs`, but each letter goes by itself. */
function Leaving({ line, x, y, label }: { line: Line; x: number; y: number; label: string }) {
  return (
    <svg
      className={cx(css.abs, css.type)}
      style={{ left: x, top: y }}
      width="1"
      height="1"
      role="img"
      aria-label={label}
    >
      {line.glyphs.map((d, i) => {
        // A letter's path starts somewhere on it, which is close enough. Its middle is about 50 above the baseline.
        const start = Number(/^M\s*(-?[\d.]+)/.exec(d)?.[1] ?? 0);
        return (
          <path
            key={i}
            d={d}
            fill={WHITE}
            className={flood.letter}
            style={vars({ out: `${leaves(x + start, y - 50)}ms` })}
          />
        );
      })}
    </svg>
  );
}

const OPTIONS = [
  { text: "asher’s buyout\nannouncement", hue: ATELIER, x: 118.25, y: 709.5 },
  { text: "eian’s mii showcase", hue: GREEN, x: 118.25, y: 1016.5 },
  { text: "aidak’s first message", hue: SKY, x: 118.25, y: 1323.5 },
];

/** The most clocked message of the year, in `OPTIONS`. */
const WINNER = 0;

/** After an answer: the winner's name, its clock and count, what happened, the coins, "Swipe". */
const TOLD = [1500, 2300, 2900, 4700, 5500];

/** Clocks pile up to the top of the clockboard and clear it again, then comes the question about the most clocked message. */
export function ClockFlood({ lines }: { lines: Lines }) {
  const { earn } = useStage();
  const [pick, setPick] = useState<number | null>(null);
  const beat = useBeats(BEATS);
  const told = useBeats(TOLD, pick !== null);
  const right = pick === WINNER;

  useEffect(() => {
    if (told >= 4) earn("clocked", right ? 5 : 0);
  }, [told, right, earn]);

  return (
    <>
      <Backdrop color={YELLOW} />
      <Room />

      {beat < 1 && (
        <>
          <Leaving line={lines.welcome[0]} x={26.5} y={406.2} label="welcome" />
          <Leaving line={lines.welcome[1]} x={26.5} y={583.9} label="to clockboard" />
          <div className={css.layer} aria-hidden>
            {CLOCKS.map((clock, i) => {
              const [size, cx, cy] = FACES[clock.face];
              const top = clock.y - size * cy;
              return (
                <Picture
                  key={i}
                  src={`clock${clock.face}.png`}
                  x={clock.x - size * cx}
                  y={top}
                  w={size}
                  h={size}
                  className={flood.clock}
                  style={{
                    transformOrigin: `${cx * 100}% ${cy * 100}%`,
                    ...vars({
                      top,
                      turn: `${clock.turn}deg`,
                      in: `${clock.in}ms`,
                      out: `${clock.out}ms`,
                    }),
                  }}
                />
              );
            })}
          </div>
        </>
      )}

      {beat >= 1 && (
        <>
          {pick === null && (
            <Rise>
              <Card x={119} y={205} w={854} h={376} edge={SKY} tone={SKY}>
                <T x={28} y={21.7}>
                  {"what do you think\nwas the most\nclocked message\nthis year?"}
                </T>
                <Select color={SKY} fill={YELLOW} />
              </Card>
              <span
                className={css.badge}
                style={{ left: 610.8, top: 536.3, width: 254.4, background: SKY }}
              >
                TRIVIA
              </span>
            </Rise>
          )}

          {OPTIONS.map((option, i) => {
            const wins = i === WINNER;
            const answered = pick !== null;
            if (answered && !wins && told >= 1) return null;
            return (
              <button
                key={i}
                type="button"
                disabled={answered}
                className={cx(
                  css.option,
                  css.step,
                  answered ? !wins && css.fall : css.arrive,
                )}
                style={{
                  left: answered && wins ? 119.2 : option.x,
                  top: answered && wins ? 820 : option.y,
                  width: answered && wins ? 854 : 855.5,
                  height: answered && wins ? 376 : 242,
                  background: option.hue,
                  borderColor: answered && wins ? SKY : undefined,
                  color: "var(--color-white)",
                  ...vars({ i, delay: answered ? "0ms" : "350ms", gap: "140ms" }),
                }}
                onClick={() => setPick(i)}
              >
                {answered && wins && told >= 1 ? null : option.text}
                {answered && wins && (
                  <>
                    <span className={css.label} style={{ color: SKY, left: -1.9 }}>
                      Frame 2324322466
                    </span>
                    <Select color={SKY} fill={YELLOW} corners="tl tr br" />
                  </>
                )}
              </button>
            );
          })}

          {pick !== null && (
            <>
              <T x={566} y={707.65} size={58} color={BLACK} center typed gap={55} delay={450}>
                the winner was...
              </T>
              {told >= 1 && (
                <>
                  {lines.winner.map((line, i) => (
                    // From close by, so they don't start outside their frame.
                    <Rise key={i} delay={i * 80} from={60}>
                      <Glyphs
                        line={line}
                        x={546.95 - line.width / 2}
                        y={i === 0 ? 995 : 1089}
                        label={i === 0 ? "asher’s buyout" : "announcement"}
                      />
                    </Rise>
                  ))}
                </>
              )}
              {told >= 2 && (
                <>
                  <Picture
                    src="clockw0.png"
                    x={31.5}
                    y={1094.2}
                    w={174.5}
                    h={174.5}
                    className={css.pop}
                  />
                  <span
                    className={cx(css.badge, css.pop)}
                    style={{
                      left: 217,
                      top: 1128.1,
                      width: 132.3,
                      background: SKY,
                      ...vars({ delay: "220ms" }),
                    }}
                  >
                    19
                  </span>
                </>
              )}
              {told >= 3 && (
                <T
                  x={557}
                  y={1273.07}
                  size={58}
                  color={BLACK}
                  center
                  typed
                  gap={22}
                >
                  {"it was $1.6k, take it\nor leave it.\nwe didn’t budge."}
                </T>
              )}
              {told >= 4 && (
                <Card x={129.7} y={1679.4} w={855} h={210} className={css.arrive}>
                  <T x={426.5} y={30.8} size={58} center>
                    {right ? "good job!" : "nope"}
                  </T>
                  <Prize coins={right ? 5 : 0} x={291.3} y={143.9} />
                </Card>
              )}
              {told >= 5 && <Swipe tone={BLACK} />}
            </>
          )}
        </>
      )}

      <Bar />
    </>
  );
}

/** Only this screen and the one after it, to see how it goes on. */
const SEQUENCE: Sequence<Lines> = { scenes: [ClockFlood, Made], morphs: [1] };

export function ClockFloodPlayer(props: { lines: Lines; className?: string }) {
  return <Player {...props} sequence={SEQUENCE} />;
}
