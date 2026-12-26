"use client";

import { useEffect } from "react";
import Image from "next/image";
import { Backdrop, Bar, BLACK, Card, Cursor, cx, FAINT, GREEN, HOT, Glyphs, Select, SKY, Swipe, T, TopBar, useCount, vars, WHITE, YELLOW } from "@/wrapped/parts";
import { play } from "@/wrapped/sound";
import css from "@/wrapped/wrapped.module.css";
import { Still, tag, tall, Title, useStill, useStory } from "./fm-parts";
import m from "./fm.module.css";
import type { Part } from "./story";

const LEFT = 118.5;
const WIDE = 855;
const TALL = 300;
const THEIRS = 890;
const YOURS = 1390;

/** The crown's size, and where the cursor holds it. */
const CROWN = { w: 260, h: 190 };
const HOLD = [190, 112];

/** How something is off from where it rests: right, down, and turned. */
type Off = readonly [number, number, number];
const REST: Off = [0, 0, 0];

type Pose = {
  crown: Off;
  /** Where the tip of the cursor is. Without it, it's holding the crown. */
  tip?: readonly [number, number];
  yours?: Off;
  theirs?: Off;
};

/**
 * The whole heist, 120ms a pose. The crown, the cursor and both layers change on the same one, so it's one move: it
 * comes in, grabs, pulls twice while your layer hangs on, gets the crown loose, drops it on theirs and lets go.
 */
const POSES: Pose[] = [
  { crown: [560, 1218, 0], tip: [1330, 930] },
  { crown: [560, 1218, 0], tip: [1140, 1040] },
  { crown: [560, 1218, 0], tip: [960, 1160] },
  { crown: [560, 1218, 0], tip: [820, 1270] },
  { crown: [560, 1218, 0] },
  { crown: [560, 1218, 0] },
  { crown: [560, 1214, -5] },
  { crown: [562, 1216, 4] },
  { crown: [576, 1184, 8], yours: [4, -16, -1.2] },
  { crown: [592, 1150, 13], yours: [8, -34, -2.2] },
  { crown: [578, 1178, 7], yours: [4, -18, -1] },
  { crown: [580, 1172, 9], yours: [4, -20, -1.2] },
  { crown: [606, 1126, 17], yours: [10, -46, -3] },
  { crown: [634, 990, 24], yours: [0, 18, 1.6] },
  { crown: [648, 860, 13], yours: [0, -8, -0.7] },
  { crown: [640, 750, -3], yours: [0, 3, 0.2] },
  { crown: [612, 660, -13] },
  { crown: [584, 620, -8] },
  { crown: [562, 640, -3] },
  { crown: [560, 724, 0], theirs: [0, 16, 1] },
  { crown: [560, 706, -4], theirs: [0, -6, -0.5] },
  { crown: [560, 718, 0] },
  { crown: [560, 718, 0] },
  { crown: [560, 718, 0], tip: [790, 780] },
  { crown: [560, 718, 0], tip: [828, 700] },
  { crown: [560, 718, 0], tip: [820, 712] },
];
/** From when to when the crown is selected, and when it's theirs. */
const GRABBED = 5;
/** The first pose the crown moves in, where its sound starts. */
const TUG = 6;
const LANDED = 19;
const LET_GO = 22;

const POSE = 120;
/** 1: the artist, once the line above is typed. 2: your layer, with the crown. 3: theirs. 4: their plays climb. 5: the heist. 6: how close it was. 7: "Swipe". */
const START = 5200;
const DONE = START + POSES.length * POSE;
const BEATS = [850, 1700, 2900, 3700, START, DONE + 200, DONE + 1500];

const placed = ([x, y, turn]: Off) => ({ transform: `translate(${x}px, ${y}px) rotate(${turn}deg)` });

/** The size mono text needs to fit in `width`, up to 58. Japanese, Korean and emoji are about an em wide, the rest 0.6. */
const fitted = (text: string, width: number) =>
  Math.min(58, width / [...text].reduce((sum, letter) => sum + (letter.codePointAt(0)! > 0x1100 ? 1.05 : 0.6), 0));

/** Someone passes your plays for an artist, and drags the crown off your layer onto theirs. */
export function Heist({ heist }: { heist: Part<"heist"> }) {
  const { artist, thief, faces, by, yours, theirs } = heist;
  const still = useStill();
  const beat = useStory(BEATS);
  const climbing = useCount(theirs.length - 1, 160, beat >= 4);
  const playing = useCount(POSES.length - 1, POSE, beat >= 5);
  const at = still ? POSES.length - 1 : playing;
  const their = theirs[still ? theirs.length - 1 : climbing];
  const pose = POSES[at];
  const [x, y] = pose.tip ?? [pose.crown[0] + HOLD[0], pose.crown[1] + HOLD[1]];
  const taken = at >= LANDED;
  // The sound follows the poses from the first tug on, so it starts on that one. A swipe that skips jumps past it.
  useEffect(() => {
    if (at === TUG && !still) play("crown");
  }, [at, still]);

  return (
    <Still>
      <Backdrop color={BLACK} />
      <T x={546} y={226} size={58} color={FAINT} center typed gap={24}>
        your crown for
      </T>
      {beat >= 1 && <Title name={artist} y={412 - tall(artist) / 2 + (artist.rows.length > 1 ? 30 : 0)} color={SKY} back={BLACK} />}

      {/* A longer label would go behind the crown. */}
      {beat >= 3 && (
        <Layer y={THEIRS} name={thief} label={[...thief].length > 26 ? thief : `${thief}’s layer`} plays={their} off={pose.theirs} edge={taken ? YELLOW : undefined} />
      )}
      {beat >= 2 && <Layer y={YOURS} name="you" label="your layer" plays={yours} off={pose.yours} edge={taken ? undefined : YELLOW} />}

      {beat >= 2 && (
        <div className={css.abs} style={{ left: 0, top: 0, width: CROWN.w, height: CROWN.h, transformOrigin: `${HOLD[0]}px ${HOLD[1]}px`, ...placed(pose.crown) }}>
          <div className={css.pop} style={vars({ delay: "300ms" })} data-tap>
            <svg className={m.crown} width={CROWN.w} height={CROWN.h} viewBox="0 0 260 190" role="img" aria-label={taken ? `${thief} has the crown` : "you have the crown"}>
              <path d="M26 176 14 52l62 50 54-84 54 84 62-50-12 124z" fill={YELLOW} stroke={BLACK} strokeWidth="6" strokeLinejoin="round" />
              <path d="M24 146h212" stroke={BLACK} strokeWidth="6" />
              <g fill={YELLOW} stroke={BLACK} strokeWidth="6">
                <circle cx="17" cy="46" r="13" />
                <circle cx="130" cy="18" r="15" />
                <circle cx="243" cy="46" r="13" />
              </g>
            </svg>
          </div>
          {at >= GRABBED && at < LET_GO && <Select x={0} y={0} w={CROWN.w} h={CROWN.h} color={HOT} />}
        </div>
      )}

      {beat >= 5 && <Cursor x={x - 46} y={y - 46} hue={HOT} name={tag(thief)} className={m.short} />}

      {beat >= 6 && (
        <T x={546} y={1766} size={fitted(thief, 960)} center typed gap={24}>
          {`${thief}\ntook it by ${by.toLocaleString("en-US")} play${by === 1 ? "" : "s"}.`}
        </T>
      )}

      <Bar />
      <TopBar shown={0} />
      <div className={css.top} aria-hidden>
        <Face url={faces.you} name="you" hue={GREEN} place={0} />
        {beat >= 3 && <Face url={faces.thief} name={thief} hue={HOT} place={1} />}
      </div>
      {beat >= 7 && <Swipe />}
    </Still>
  );
}

/** Who's in the file: their profile picture, or their first letter if there's none. */
function Face({ url, name, hue, place }: { url: string | null; name: string; hue: string; place: number }) {
  const left = 38 + 66.09 * place;
  return url ? (
    <span className={cx(css.avatar, css.pop)} style={{ left }}>
      <Image src={url} width={94} height={94} loading="eager" alt="" />
    </span>
  ) : (
    <span className={cx(css.avatar, css.more, css.pop)} style={{ left, background: hue, color: WHITE }}>
      {[...name][0]}
    </span>
  );
}

function Layer({ y, name, label, plays, off = REST, edge }: { y: number; name: string; label: string; plays: Part<"heist">["yours"]; off?: Off; edge?: string }) {
  return (
    <div className={css.abs} style={{ left: LEFT, top: y, width: WIDE, height: TALL, ...placed(off) }}>
      <Card x={0} y={0} w={WIDE} h={TALL} label={label} edge={edge} tone={edge} className={css.arrive}>
        <T x={38} y={28 + (58 - fitted(name, WIDE - 76)) / 2} size={fitted(name, WIDE - 76)} className={m.clip} style={{ width: WIDE - 76 }}>
          {name}
        </T>
        <Glyphs line={plays.line} x={34} y={250} label={`${plays.label} plays`} />
        <T x={34 + plays.line.width + 24} y={206} size={47} color={FAINT}>
          plays
        </T>
      </Card>
    </div>
  );
}
