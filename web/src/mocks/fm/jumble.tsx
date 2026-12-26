"use client";

import { useEffect, useState } from "react";
import { ATELIER, Backdrop, Bar, BLACK, cx, Rise, Select, SKY, Swipe, T, useStage, vars, WHITE, YELLOW } from "@/wrapped/parts";
import { Score } from "@/wrapped/score";
import { play } from "@/wrapped/sound";
import { Ask } from "@/wrapped/trivia";
import css from "@/wrapped/wrapped.module.css";
import { Still, useStill, useStory } from "./fm-parts";
import m from "./fm.module.css";
import type { Part } from "./story";

/** Longer than trivia's 4 seconds, as there's a word to untangle and hints to read. */
const SECONDS = 9;
/** Another hint comes every so many seconds. */
const HINTS = 2;

/**
 * When each part of a round comes in, in ms, from top to bottom: "who's this?" is typed, the box and then its letters
 * one at a time, the first hint once the last letter is in, and only then the answers. The answers used to come at
 * 500ms, while the letters were still arriving and before the hint (Mason, Dec 25).
 */
const LETTERS = 350;
const EACH = 45;
function pace(word: string) {
  const hint = LETTERS + [...word].length * EACH + 150;
  return { hint, answers: hint + 350 };
}

/** 1 and 2: the title's letters slide to other places, which takes 760ms. 3: they fall. 4: the first round. */
const INTRO = [600, 1700, 3300, 3900];

/** Guess the artist from mixed up letters. It's the same for everyone, whatever they listen to. */
export function Jumble({ jumble }: { jumble: Part<"jumble"> }) {
  const { title, rounds, scores } = jumble;
  const { index, count, goTo } = useStage();
  // It is at /mocks/music, but not at `/`.
  const ends = index === count - 1;
  const still = useStill();
  const beat = useStory(INTRO);
  const [asked, setAsked] = useState(0);
  const [score, setScore] = useState(0);
  const order = Math.min(beat, title.widths.length - 1);
  // The title's letters make a sound each time they slide to other places, on beats 1 and 2.
  useEffect(() => {
    if (order > 0 && !still) play("shuffle");
  }, [order, still]);
  const wide = Math.max(...title.widths);

  return (
    <Still>
      <Backdrop color={BLACK} />
      {beat < INTRO.length && (
        <>
          <Rise delay={200}>
            <svg className={cx(css.abs, css.type)} style={{ left: 546, top: 1150 }} width="1" height="1" role="img" aria-label={title.word}>
              {title.letters.map(({ d, at }, i) => (
                <g key={i} className={cx(css.step, css.slow)} style={{ transform: `translateX(${at[order] - title.widths[order] / 2}px)` }}>
                  <path d={d} fill={WHITE} className={beat >= 3 ? css.fall : undefined} />
                </g>
              ))}
            </svg>
            {beat < 3 && <Select x={546 - wide / 2 - 16} y={918} w={wide + 32} h={310} color={YELLOW} />}
          </Rise>
          <Bar />
        </>
      )}
      {beat >= INTRO.length && asked < rounds.length && (
        <Ask
          key={asked}
          game="jumble"
          question={rounds[asked].question}
          number={asked}
          seconds={SECONDS}
          lead={pace(rounds[asked].question.word).answers}
          onDone={(right) => {
            if (right) setScore(score + 1);
            setAsked(asked + 1);
          }}
          prompt={(left, over) => (
            <Letters round={rounds[asked]} over={over} shown={over || still ? 3 : 1 + Math.floor((SECONDS - left) / HINTS)} />
          )}
        />
      )}
      {asked === rounds.length && (
        <>
          <Score line={scores[score]} score={score} of={rounds.length} none="the letters won." still={still}>
            {ends ? (
              <button type="button" className={cx(css.option, css.arrive)} style={{ left: 118.3, top: 1420, background: ATELIER }} onClick={() => goTo(0)}>
                from the top
              </button>
            ) : (
              <Swipe />
            )}
          </Score>
          <Bar />
        </>
      )}
    </Still>
  );
}

/** What's asked: the letters, which slide into place once it's over, and the hints so far. */
function Letters({ round, over, shown }: { round: Part<"jumble">["rounds"][number]; over: boolean; shown: number }) {
  const { places } = round;
  const word = over && !places ? round.solved : round.question.word;
  // Both are as long, so the box stays the same.
  const count = [...round.question.word].length;
  const size = Math.min(72, 900 / (count * 0.6));
  const wide = Math.max(312.4, count * size * 0.6 + 90);
  return (
    <>
      <T x={546} y={372} center typed gap={22}>
        {round.question.ask}
      </T>
      <span
        className={cx(css.tagbox, css.pop)}
        style={{ left: 546 - wide / 2, top: 510, width: wide, background: over ? YELLOW : SKY, fontSize: size, ...vars({ delay: "250ms" }) }}
      >
        <span key={word} role="img" aria-label={over ? round.solved : word}>
          {[...word].map((letter, i) => (
            // Every letter is as wide, so a place is 100%.
            <span key={i} className={cx(css.step, css.slow, m.letter)} style={{ transform: `translateX(${over && places ? (places[i] - i) * 100 : 0}%)` }} aria-hidden>
              <span className={cx(css.pop, m.letter)} style={vars({ i, gap: `${EACH}ms`, delay: `${LETTERS}ms` })}>
                {letter}
              </span>
            </span>
          ))}
        </span>
      </span>
      <div className={cx(css.mono, m.hints)}>
        {round.hints.slice(0, shown).map((hint, i) => (
          <p key={i} className={css.pop} style={vars({ delay: i === 0 ? `${pace(round.question.word).hint}ms` : "0ms" })}>
            {hint}
          </p>
        ))}
      </div>
    </>
  );
}
