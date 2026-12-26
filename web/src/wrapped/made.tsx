"use client";

import { useEffect, useState } from "react";
import { concepts, phone, yall } from "./art";
import {
  ATELIER,
  Backdrop,
  Bar,
  BLACK,
  Card,
  cx,
  Glyphs,
  GREEN,
  Letters,
  Picture,
  Prize,
  Rise,
  Select,
  SKY,
  Swipe,
  T,
  useBeats,
  useCount,
  useStage,
  vars,
  WHITE,
  YELLOW,
} from "./parts";
import type { Lines } from "./type";
import { play } from "./sound";
import css from "./wrapped.module.css";

/** The three rounded shapes of frames 09 and 10: big, then squashed. Each is its width, its radius, and both heights. */
const SHAPES = [
  { hue: YELLOW, w: 992.9, r: 146, tall: [1907.8, 659.6] },
  { hue: ATELIER, w: 832.7, r: 205, tall: [1387.9, 321] },
  { hue: GREEN, w: 690.7, r: 99, tall: [964.6, 66.1] },
] as const;

/**
 * How tall a shape is next to the yellow one, as that goes from the whole frame (0) to flat (1): `share` at the start, and
 * `lean` more by the end. It's the straight line through what frames 09 and 10 have.
 */
function shareOf([big, small]: readonly [number, number]) {
  const [yellowBig, yellowSmall] = SHAPES[0].tall;
  const lean = (small / yellowSmall - big / yellowBig) / ((yellowBig - yellowSmall) / 2197);
  return { share: big / yellowBig - lean * (1 - yellowBig / 2197), lean };
}

/** The phone concepts, the back one first. Each turns around its top left corner, which is where it's placed. */
const PHOTOS = [
  { src: "phone-cream.jpg", w: 657.4, h: 760, rot: -9.39, at: [[2.1, 1762.4], [-167.5, 1328.2], [-507.5, 760]], z: [1, 1, 0] },
  { src: "phone-white.jpg", w: 342.4, h: 610.4, rot: -4.4, at: [[413.7, 1475.2], [411, 1158], [310.7, 344]], z: [2, 2, 1] },
  { src: "phone-green.jpg", w: 503.5, h: 757.2, rot: 9.87, at: [[673.5, 1711.4], [805.4, 1286], [870.5, 633.1]], z: [0, 0, 2] },
] as const;

const POLL = [
  { name: "beephone", hue: ATELIER, ink: BLACK, share: 14 },
  { name: "cherg", hue: YELLOW, ink: BLACK, share: 6 },
  { name: "kirphone", hue: GREEN, ink: BLACK, share: 22 },
  { name: "pepper", hue: BLACK, ink: WHITE, share: 12 },
  { name: "iphone 18 (elsie)", hue: YELLOW, ink: BLACK, share: 46 },
];

/**
 * The shapes collapse from the first moment, in one stop-motion move (`collapse` in the CSS). 1: "y’all made", selected, is behind
 * them, and gets uncovered. 2: "9+", in the room they've just left. 3: the shapes are gone. 4: "9+" turns pink. 5: "phone
 * concepts". 6: the phones climb up from below the screen and out of the top, without stopping (`climb` in the CSS). 7:
 * they're gone, and it's the poll.
 *
 * 2 plays while the shapes are still collapsing, so it doesn't wait for them. They're flat at 1320, and 3 is
 * well after that in case the animation starts late.
 */
const BEATS = [200, 900, 1800, 1900, 2900, 4460, 7160];

/** After a vote: the winner, its tag, the rows, the note, the coins, "Swipe". */
const VOTED = [300, 1200, 1700, 3000, 3600, 4300];

/** Frames 09 to 19: how many phone concepts were made, a poll for the favorite, and how the vote stands. */
export function Made({ lines }: { lines: Lines }) {
  const { earn } = useStage();
  const beat = useBeats(BEATS);
  const [vote, setVote] = useState<number | null>(null);
  const voted = useBeats(VOTED, vote !== null);
  const thanked = voted >= 5;
  useEffect(() => {
    if (thanked) play("coin");
  }, [thanked]);
  // The bars and their numbers grow in five jumps.
  const grown = useCount(5, 130, voted >= 3);

  const polling = beat >= 7 && vote === null;

  return (
    <>
      <Backdrop color={polling ? SKY : BLACK} was={beat >= 7 ? (polling ? BLACK : SKY) : undefined} />

      {/* All of this lettering is centered and stays put. The frames have it in slightly different places each time. */}
      {/* This and "9+" are behind the shapes, so they're uncovered as those collapse. */}
      {beat >= 1 && beat < 7 && (
        <>
          <Letters paths={yall} label="y’all made" />
          {beat < 2 && (
            <Select
              x={111.1}
              y={101.9}
              w={869.8}
              h={213.4}
              color={YELLOW}
              handle={13.1}
              stroke={1.02}
              base={[{ y: 271.8, x1: 117.5, x2: 970 }]}
            />
          )}
        </>
      )}

      {beat >= 2 && beat < 7 && (
        <Rise>
          <Glyphs
            line={lines.nine}
            x={402.6}
            y={608.9}
            fill={beat < 4 ? WHITE : ATELIER}
            className={beat >= 4 ? css.flickPink : undefined}
            label="9+"
          />
          {beat < 5 && (
            <Select
              x={407.7}
              y={405.1}
              w={276.3}
              h={271.7}
              color={ATELIER}
              base={[{ y: 621.5, x1: 409.3, x2: 681 }]}
            />
          )}
        </Rise>
      )}

      {beat < 3 &&
        SHAPES.map(({ hue, w, r, tall }, i) => (
          <div
            key={i}
            className={cx(css.abs, css.collapse)}
            style={{ background: hue, ...vars({ i, w, r, whole: i === 0 ? 1 : 0, ...shareOf(tall) }) }}
          />
        ))}

      {beat >= 5 && beat < 7 && (
        <Rise>
          <Letters paths={phone} dx={2.3} label="phone" />
          <Letters paths={concepts} dx={2.3} label="concepts" />
          <Select
            x={111.1}
            y={719.5}
            w={869.8}
            h={387.5}
            color={GREEN}
            handle={13.1}
            stroke={1.02}
            base={[
              { y: 889.4, x1: 117.5, x2: 970 },
              { y: 1081.3, x1: 117.5, x2: 970 },
            ]}
          />
        </Rise>
      )}

      <div className={css.layer}>
        {beat >= 6 &&
        beat < 7 &&
        PHOTOS.map((photo, i) => {
          const [first, second, third] = photo.at;
          return (
            <Picture
              key={photo.src}
              src={photo.src}
              x={first[0]}
              y={first[1]}
              w={photo.w}
              h={photo.h}
              className={css.climb}
              style={{
                rotate: `${photo.rot}deg`,
                transformOrigin: "0 0",
                ...vars({
                  i,
                  x1: first[0],
                  y1: first[1],
                  z1: photo.z[0],
                  x2: second[0],
                  y2: second[1],
                  z2: photo.z[1],
                  x3: third[0],
                  y3: third[1],
                  z3: photo.z[2],
                }),
              }}
            />
          );
        })}
      </div>

      <Bar />

      {/* The question's frame is yellow in Figma. Mason wanted it pink. */}
      {polling && (
        <>
          <Card
            x={119}
            y={205.5}
            w={854}
            h={281}
            edge={ATELIER}
            tone={ATELIER}
            className={css.arrive}
          >
            <T x={28.5} y={21.2} typed delay={250}>
              {"which phone concept\nof 2026 was your\nfavorite?"}
            </T>
            <Select color={ATELIER} fill={SKY} />
          </Card>
          <span
            className={cx(css.badge, css.pop)}
            style={{
              left: 548.2,
              top: 446.6,
              width: 353.6,
              background: GREEN,
              ...vars({ delay: "1100ms" }),
            }}
          >
            LIVE POLL
          </span>
          {POLL.map((option, i) => (
            <button
              key={i}
              type="button"
              className={cx(css.option, css.arrive)}
              style={{
                left: 118.3,
                top: 622.9 + 261 * i,
                background: option.hue,
                color: option.ink,
                ...vars({ i, delay: "1300ms", gap: "110ms" }),
              }}
              onClick={() => {
                setVote(i);
                play("vote");
                // The coin sound waits for the coins to show, below, so the vote is only its stamp.
                earn("poll", 5, true);
              }}
            >
              {option.name}
            </button>
          ))}
        </>
      )}

      {voted >= 1 && (
        <Rise>
          <Card
            x={118.7}
            y={110.5}
            w={854}
            h={254}
            edge={SKY}
            tone={SKY}
            bg={ATELIER}
          />
          <Glyphs line={lines.elsie} x={178.1} y={271.5} label="iphone 18 (elsie)" />
          <Select x={118.7} y={110.5} w={854} h={254} color={SKY} />
        </Rise>
      )}
      {voted >= 2 && (
        <span
          className={cx(css.badge, css.pop)}
          style={{ left: 369, top: 320.6, width: 353.6, background: GREEN }}
        >
          IS WINNING
        </span>
      )}
      {voted >= 3 &&
        POLL.map((option, i) => (
          <div
            key={i}
            className={cx(css.row, css.arrive)}
            style={{ top: 490 + 170 * i, ...vars({ i, gap: "90ms" }) }}
          >
            <i style={{ width: `${(option.share * grown) / 5}%` }} />
            <T x={427.75} y={vote === i ? 18 : 41.6} size={58} center>
              {option.name}
            </T>
            {vote === i && (
              <T x={427.75} y={80} size={47} color="rgb(255 255 255 / 0.65)" center>
                you voted
              </T>
            )}
            <T x={825.4} y={52} size={43} style={{ translate: "-100% 0" }}>
              {Math.round((option.share * grown) / 5)}%
            </T>
          </div>
        ))}
      {voted >= 4 && (
        <Card x={118.4} y={1447.2} w={855} h={185} className={css.arrive}>
          <T x={426.5} y={39.8} size={47} color="rgb(255 255 255 / 0.65)" center>
            {"final results will be posted\nin #announcements soon."}
          </T>
        </Card>
      )}
      {voted >= 5 && (
        <Card x={118.7} y={1687.2} w={855} h={210} className={css.arrive}>
          <T x={426.5} y={30.8} size={58} center>
            thanks for voting!
          </T>
          <Prize coins={5} x={291.2} y={144} />
        </Card>
      )}
      {voted >= 6 && <Swipe />}
    </>
  );
}
