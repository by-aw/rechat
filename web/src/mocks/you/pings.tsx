"use client";

import { ATELIER, Backdrop, Bar, BLACK, cx, FAINT, Glyphs, Rise, SKY, Swipe, T, useCount, WHITE } from "@/wrapped/parts";
import css from "@/wrapped/wrapped.module.css";
import { Still, Title, useStill, useStory } from "../fm/fm-parts";
import { Face, fitted } from "./face";
import type { Part } from "./story";
import y from "./you.module.css";

/** What each half does, in ms from when it starts. 1: the picture, and the count. 2: the name. 3: the next two. */
const HALF = [1000, 2000, 2700];
/** When the pink slides up over the lower half. What's on it is all there already, and gets uncovered. */
const TURN = 4200;
const ONE = [0, ...HALF, 3500];
const TWO = [0, ...HALF, TURN, TURN + 2400];

/** Who the member pinged the most, then the other way around on the lower half. */
export function Pings({ pings }: { pings: Part<"pings"> }) {
  const both = pings.length > 1;
  const beat = useStory(both ? TWO : ONE);
  return (
    <Still>
      <Backdrop color={BLACK} />
      <Half part={pings[0]} beat={beat} top={both ? 100 : 560} />
      {/* There from the start, so the picture has loaded by the time it's uncovered. */}
      {both && (
        <div className={cx(y.half, beat < 5 && y.waiting)} style={{ background: ATELIER }} aria-hidden={beat < 5}>
          <div className={y.placed}>
            <Half part={pings[1]} beat={HALF.length + 1} top={1060} dark />
          </div>
        </div>
      )}
      <Bar />
      {beat >= (both ? TWO : ONE).length && <Swipe tone={both ? BLACK : undefined} />}
    </Still>
  );
}

/** `dark` is the one on pink, which doesn't build up: it's all in place as it's uncovered. */
function Half({ part, beat, top, dark }: { part: Part<"pings">[number]; beat: number; top: number; dark?: boolean }) {
  const still = useStill();
  const last = part.counts.length - 1;
  const ticking = useCount(last, 120, beat >= 2 && !dark);
  const [fill, back] = dark ? [BLACK, ATELIER] : [WHITE, BLACK];
  return (
    <>
      {beat >= 1 && (
        <T x={118} y={top + 100} size={fitted(part.says, 860, 58)} color={fill} typed={!dark} gap={20}>
          {part.says}
        </T>
      )}
      {beat >= 2 && (
        <>
          <Face person={{ name: part.who, face: part.face }} x={118} y={top + 206} size={240} hue={SKY} className={css.pop} />
          <Rise>
            <Glyphs line={part.counts[still || dark ? last : ticking]} x={400} y={top + 430} fill={dark ? BLACK : ATELIER} label={`${part.label} pings`} />
          </Rise>
        </>
      )}
      {beat >= 3 && <Title name={part.name} x={132 + part.name.width / 2} y={top + 490} color={dark ? BLACK : SKY} back={back} fill={fill} />}
      {beat >= 4 && part.rest && (
        <T x={118} y={top + 700} size={fitted(part.rest, 860, 47)} color={dark ? BLACK : FAINT} typed={!dark} gap={14}>
          {part.rest}
        </T>
      )}
    </>
  );
}
