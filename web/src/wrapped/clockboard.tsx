"use client";

import { useEffect, useState } from "react";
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
  YELLOW,
} from "./parts";
import { Room } from "./room";
import type { Lines } from "./type";
import { play } from "./sound";
import css from "./wrapped.module.css";

/** The pile of clocks in frame 06, the back one first: x, y and size. */
const CLOCKS = [
  [237.2, 1804.4, 456.8],
  [578.7, 1850.5, 378.5],
  [200.2, 1343.8, 378.5],
  [575.5, 1215.2, 456.6],
  [48.5, 1573.8, 443.3],
  [447.8, 1590.8, 363.4],
  [733.1, 1565.9, 362.7],
  [-39, 1874, 323],
] as const;

/** The order they land in: the ones at the bottom first. */
const LANDS = [0, 1, 7, 4, 5, 6, 2, 3];

const OPTIONS = [
  { text: "asher’s buyout\nannouncement", hue: ATELIER, x: 118.25, y: 709.5 },
  { text: "eian’s mii showcase", hue: GREEN, x: 118.25, y: 1016.5 },
  { text: "aidak’s first message", hue: SKY, x: 118.25, y: 1323.5 },
];

/** The most clocked message of the year, in `OPTIONS`. */
const WINNER = 0;

/** How long the welcome stays before the room with the question. */
const HELLO = [4200];
/** When the first room goes at the latest, in ms. The slide takes 567, and normally its end takes the room away. */
const GONE = 1000;
/** After an answer: the winner's name, its clock and count, what happened, the coins, "Swipe". */
const TOLD = [1500, 2300, 2900, 4700, 5500];

/**
 * Frames 06 to 08: clocks pile up in the clockboard, then the room next to it slides in with a question about the most
 * clocked message.
 */
export function Clockboard({ lines }: { lines: Lines }) {
  const { earn } = useStage();
  const [pick, setPick] = useState<number | null>(null);
  const asking = useBeats(HELLO) >= 1;
  /** The first room is out of the frame. */
  const [gone, setGone] = useState(false);
  const told = useBeats(TOLD, pick !== null);
  const right = pick === WINNER;

  // Without the slide's end, the two rooms would stay on top of each other.
  useEffect(() => {
    if (!asking) return;
    const timer = setTimeout(() => setGone(true), GONE);
    return () => clearTimeout(timer);
  }, [asking]);

  useEffect(() => {
    if (told >= 4) earn("clocked", right ? 5 : 0);
  }, [told, right, earn]);

  useEffect(() => {
    if (pick !== null) play(right ? "right" : "wrong");
  }, [pick, right]);

  return (
    <>
      <Backdrop color={YELLOW} />

      {!gone && (
        <div
          className={cx(css.scene, asking && css.panOff)}
          data-slides
          inert={asking}
          onAnimationEnd={(event) => {
            // Not the clocks landing.
            if (asking && event.target === event.currentTarget) setGone(true);
          }}
        >
          <Room />
          {/* Already in place as the screen comes in: only the clocks move. */}
          <Glyphs line={lines.welcome[0]} x={26.5} y={406.2} label="welcome" />
          <Glyphs line={lines.welcome[1]} x={26.5} y={583.9} label="to clockboard" />
          {CLOCKS.map(([x, y, size], i) => (
            <Picture
              key={i}
              src={`clock${i}.png`}
              x={x}
              y={y}
              w={size}
              h={size}
              className={css.drop}
              style={vars({ i: LANDS.indexOf(i), low: y + size, delay: "1200ms" })}
            />
          ))}
        </div>
      )}

      {asking && (
        <div className={cx(css.scene, css.panIn)} data-slides>
          <Room />
          {/* The question comes in with its room. The answers follow once it's there. */}
          {pick === null && (
            <>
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
            </>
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
                  ...vars({ i, delay: answered ? "0ms" : "800ms", gap: "140ms" }),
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
        </div>
      )}

      <Bar />
    </>
  );
}
