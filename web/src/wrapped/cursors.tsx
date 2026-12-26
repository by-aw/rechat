"use client";

import Image from "next/image";
import type { ReactNode } from "react";
import {
  Backdrop,
  Bar,
  BLACK,
  BLUE,
  Card,
  Cursor,
  cx,
  Glyphs,
  HOT,
  Rise,
  Select,
  SKY,
  Swipe,
  T,
  TopBar,
  useBeats,
  useCount,
  vars,
  YELLOW,
} from "./parts";
import type { Lines } from "./type";
import css from "./wrapped.module.css";

type Spot = readonly [x: number, y: number];

type Who = {
  hue: string;
  name?: string;
  chat?: ReactNode;
  /** Where they are in frames 02, 03, 04 and 05. Null is off the screen. */
  at: readonly [Spot | null, Spot | null, Spot | null, Spot | null];
  rot?: number;
};

const orange = (
  <Image src="/wrapped/orange.png" width={37} height={37} loading="eager" alt="🍊" />
);

/** Who's chatting. The frames don't say, so it's the same stand-in as under the notes in frame 29. */
const SOMEONE = "user";

/** Everyone's cursor, the back one first. */
const CURSORS: Who[] = [
  { hue: BLUE, name: "calia", at: [null, [29, 127], [29, 127], null] },
  { hue: HOT, name: "Luca", rot: -3.32, at: [[446.6, 446.8], [562, 1482], [562, 1482], null] },
  { hue: SKY, name: "oofus", rot: 2.57, at: [[330.5, 508.5], [-35, 229], [393, 732], null] },
  { hue: SKY, name: "kirdercee", at: [null, [866.7, 1736.7], [866.7, 1736.7], [52.9, 1597.1]] },
  { hue: HOT, name: "Farouk", at: [null, [744, 822], [744, 822], [712.8, 1078.6]] },
  { hue: BLUE, name: "Juniper", at: [null, [-17, 1201], [-17, 1201], null] },
  { hue: HOT, name: SOMEONE, chat: "No shade", at: [null, [-2, 1464], [-2, 1464], [1.8, 927]] },
  { hue: HOT, name: "drexel", at: [null, [916.1, 483.1], [916.1, 483.1], null] },
  { hue: YELLOW, name: SOMEONE, chat: "BYEEEE", at: [null, [330, 830], [330, 830], [819.8, 1483.9]] },
  { hue: SKY, name: SOMEONE, chat: "IGDS", at: [null, [871, 188], [871, 188], null] },
  { hue: SKY, name: SOMEONE, chat: "member order is random", at: [null, [493, 1047], [493, 1047], null] },
  { hue: BLUE, name: "avery", at: [null, [520, 132], [520, 132], null] },
  { hue: SKY, name: SOMEONE, chat: orange, at: [null, [92, 782.1], [92, 782.1], null] },
  { hue: YELLOW, name: "Wump", rot: 3.85, at: [[472.7, 664.8], [700, 1678], [700, 1678], null] },
  { hue: YELLOW, name: "kuka", at: [null, [80, 991], [80, 991], null] },
];

/**
 * The one that drags the note in: oofus. Its tip is on the note, just inside the bottom edge, so its name covers no text.
 * It travels as far as the note does. In frame 04 "BYEEEE" is the one next to the note. Here that one is
 * just below where the note lands from the start, so it doesn't have to move (frame 03 has it where the note goes).
 */
const DRAGS = CURSORS.findIndex((who) => who.name === "oofus");

/** Where the note and the cursor that drags it wait. A screen can be wider than a frame, so it's counted from its edge. */
const offscreen = (x: number) => `calc(${x}px - var(--pad-x) * 1px)`;

/** A cursor that isn't in a frame waits straight out from the middle of the screen, past the edge. */
function away(who: Who): Spot {
  const [x, y] = who.at.find((spot) => spot !== null)!;
  const dx = x + 90 - 546;
  const dy = y + 90 - 1098;
  const far = 2000 / Math.hypot(dx, dy);
  return [546 + dx * far, 1098 + dy * far];
}

/**
 * 1: everyone else arrives. 2: one cursor goes to fetch the note. 3: it drags it in, with its text already on it. 4: most leave, and the count
 * starts, in a selection box that grows with it. 5: "total members". 6: "Swipe".
 *
 * 4 comes soon after the note lands. With a longer pause there, it looks like a finished screen waiting for a swipe. The
 * note stays up, so there's still time to read it.
 */
const BEATS = [1700, 4300, 5100, 6600, 7900, 8700];

/** Frames 02 to 05: three cursors, then everyone's, then a note about them and how many members there are. */
export function Cursors({ lines }: { lines: Lines }) {
  const beat = useBeats(BEATS);
  const frame = beat < 1 ? 0 : beat < 3 ? 1 : beat < 4 ? 2 : 3;
  const fetching = beat === 2;
  const counted = useCount(lines.members.length - 1, 120, beat >= 4);
  const number = lines.members[counted];
  const final = lines.members[lines.members.length - 1];
  const left = 400.2 + (final.width - number.width) / 2;

  return (
    <>
      <Backdrop color={BLACK} />
      {beat >= 1 && <Bar />}

      {beat >= 2 && (
        <Card
          // Centered, and it stays there. Frames 04 and 05 have it in two slightly different places. It starts as far to the
          // left as the cursor that drags it, so the two move together.
          x={beat < 3 ? -897.5 : 118.5}
          y={339}
          w={855}
          h={471}
          className={cx(css.step, css.slow)}
          style={beat < 3 ? { left: offscreen(-897.5) } : undefined}
        >
          <T x={29} y={21.7} className={css.over}>
            {"that’s a lot of\ncursors."}
          </T>
          <T x={29} y={212} size={47} className={css.over}>
            {
              "since atelier started\nearlier this year, we’ve\naveraged around 3 new members\nper week."
            }
          </T>
        </Card>
      )}

      {beat >= 4 && (
        <Rise>
          {/* A new one for every number: the same one would slide over to each new place. */}
          <Glyphs key={counted} line={number} x={left} y={1436.5} label="110" />
          <Select
            x={left - 3.3}
            y={1230.1}
            w={number.width + 335.6 - final.width}
            h={271.7}
            color={SKY}
            base={[{ y: 1446.5, x1: left - 1.2, x2: left + number.width + 328.5 - final.width }]}
          />
        </Rise>
      )}
      {/* Under the middle of the number. The frame has it 11 units further right. */}
      {beat >= 5 && (
        <T x={568.1} y={1596.2} size={47} center typed gap={30}>
          total members
        </T>
      )}

      {CURSORS.map((who, i) => {
        // It leaves the way it came, so it doesn't cross the note's text.
        const waiting = i === DRAGS && (fetching || frame === 3);
        const [x, y] = waiting ? [-623, 732] : (who.at[frame] ?? away(who));
        return (
          <Cursor
            key={i}
            x={x}
            y={y}
            hue={who.hue}
            name={who.name}
            chat={who.chat}
            rot={frame === 0 ? who.rot : undefined}
            i={i}
            className={cx(css.step, css.slow, frame === 0 && css.appear)}
            style={{
              // The first three show up one after another. After that everyone moves a little out of time.
              ...(frame === 0
                ? vars({ gap: "320ms", i: i === 1 ? 0 : i === 2 ? 1 : 2 })
                : null),
              ...(waiting ? { left: offscreen(x) } : null),
              transitionDelay:
                frame === 1 ? `${(i * 53) % 400}ms` : i === DRAGS ? "0ms" : `${(i * 37) % 200}ms`,
            }}
          />
        );
      })}

      <TopBar shown={frame === 0 ? 3 : 8} />
      {beat >= 6 && <Swipe />}
    </>
  );
}
