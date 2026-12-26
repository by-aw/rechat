"use client";

import { useEffect, useState } from "react";
import { Backdrop, Bar, BLACK, Card, Coin, Cursor, cx, FAINT, Glyphs, GREEN, HOT, SKY, Swipe, T, useStage, vars, WHITE, YELLOW } from "@/wrapped/parts";
import { play } from "@/wrapped/sound";
import css from "@/wrapped/wrapped.module.css";
import { Still, tag, Title, useStory } from "../fm/fm-parts";
import m from "../fm/fm.module.css";
import { Face, fitted } from "./face";
import type { Part } from "./story";
import y from "./you.module.css";

const COINS = 5;
const HUES = [YELLOW, WHITE, GREEN, HOT];

/** 1: the hint. 2: the four people. */
const ASK = [900, 2100];
/** 1: the two of you. 2: closer. 3: their name. 4 and 5: the replies each way. 6: how much that is. 7: "Swipe". */
const TOLD = [100, 900, 1500, 2300, 3000, 3900, 5200];

/** The member guesses who their buddy is, and then sees the two of them. There's no clock on it. */
export function Buddy({ buddy }: { buddy: Part<"buddy"> }) {
  const [pick, setPick] = useState<number | null>(null);
  const [told, setTold] = useState(false);
  const { earn } = useStage();
  const right = pick === buddy.answer;

  useEffect(() => {
    if (pick === null) return;
    play(right ? "right" : "wrong");
    earn("buddy", right ? COINS : 0, true);
    const timer = setTimeout(() => setTold(true), 1900);
    return () => clearTimeout(timer);
  }, [pick, right, earn]);

  return (
    <Still>
      <Backdrop color={YELLOW} />
      {told ? <Told buddy={buddy} /> : <Guess buddy={buddy} pick={pick} onPick={setPick} />}
      <Bar />
    </Still>
  );
}

function Guess({ buddy: { title, options, answer }, pick, onPick }: { buddy: Part<"buddy">; pick: number | null; onPick: (i: number) => void }) {
  const beat = useStory(ASK);
  const over = pick !== null;
  return (
    <>
      <Title name={title} y={330} color={BLACK} back={YELLOW} fill={BLACK} delay={200} />
      {beat >= 1 && (
        <T x={546} y={590} size={47} color={BLACK} center typed>
          {"the one you reply to way more\nthan everyone else does."}
        </T>
      )}
      {beat >= 2 &&
        options.map((person, i) => (
          <button
            key={i}
            type="button"
            disabled={over}
            className={cx(css.option, y.pick, over && i !== answer ? css.fall : css.arrive)}
            style={{ left: 118 + (i % 2) * 444, top: 780 + Math.floor(i / 2) * 512, background: BLACK, color: WHITE, ...vars({ i: over ? 0 : i, gap: "110ms" }) }}
            onClick={() => onPick(i)}
          >
            <Face person={person} x={56} y={48} size={300} hue={HUES[i]} />
            <T x={206} y={390} size={fitted(person.name, 380, 47)} center>
              {person.name}
            </T>
          </button>
        ))}
      {over && (
        <Card x={pick === answer ? 335.5 : 436.2} y={1830} w={pick === answer ? 421 : 220} h={110} label={null} className={css.arrive}>
          {pick === answer ? (
            <>
              <T x={33} y={28.2} size={47} color={YELLOW}>
                correct
              </T>
              <T x={256.5} y={28.2} size={47} color={YELLOW}>
                +{COINS}
              </T>
              <Coin x={356.3} y={54} />
            </>
          ) : (
            <T x={109} y={28.2} size={47} color={YELLOW} center>
              nope
            </T>
          )}
        </Card>
      )}
    </>
  );
}

function Told({ buddy: { you, them, name, sent, back, says } }: { buddy: Part<"buddy"> }) {
  const beat = useStory(TOLD);
  const near = beat >= 2 ? 92 : 0;
  const move = cx(css.abs, css.step);
  return (
    <>
      {beat >= 1 && (
        <>
          <div className={move} style={{ left: 0, top: 0, transform: `translateX(${near}px)` }}>
            <Face person={you} x={90} y={190} size={400} hue={SKY} className={css.pop} />
            <Cursor x={90} y={500} hue={HOT} name="you" className={css.pop} />
          </div>
          <div className={move} style={{ left: 0, top: 0, transform: `translateX(${-near}px)` }}>
            <Face person={them} x={602} y={190} size={400} hue={GREEN} className={css.pop} />
            <Cursor x={780} y={500} hue={GREEN} name={tag(them.name)} className={cx(css.pop, m.short)} />
          </div>
        </>
      )}
      {beat >= 3 && <Title name={name} y={790} color={BLACK} back={YELLOW} fill={BLACK} />}
      {beat >= 4 && <Replies top={1080} says="you replied to them" replies={sent} />}
      {beat >= 5 && <Replies top={1420} says="they replied to you" replies={back} />}
      {beat >= 6 && says && (
        <T x={546} y={1770} size={47} color={BLACK} center typed gap={18}>
          {says}
        </T>
      )}
      {beat >= 7 && <Swipe tone={BLACK} />}
    </>
  );
}

function Replies({ top, says, replies }: { top: number; says: string; replies: Part<"buddy">["sent"] }) {
  return (
    <Card x={118.5} y={top} w={855} h={300} label={null} className={css.arrive}>
      <T x={38} y={28} size={47} color={FAINT}>
        {says}
      </T>
      <Glyphs line={replies.line} x={34} y={250} label={`${replies.label} times`} />
      <T x={34 + replies.line.width + 24} y={206} size={47} color={FAINT}>
        times
      </T>
    </Card>
  );
}
