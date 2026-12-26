"use client";

import { useEffect, useEffectEvent, useState, type ReactNode } from "react";
import {
  ATELIER,
  Backdrop,
  Bar,
  BLACK,
  Card,
  Coin,
  cx,
  Glyphs,
  GREEN,
  Rise,
  Select,
  SKY,
  Swipe,
  T,
  useBeats,
  useCount,
  useStage,
  vars,
  YELLOW,
} from "./parts";
import { QUESTIONS, type Question } from "./questions";
import { Score } from "./score";
import type { Lines } from "./type";
import { play } from "./sound";
import css from "./wrapped.module.css";

/** The words of frame 20, the back one first. */
const WORDS = [
  { text: "a mess", hue: YELLOW, x: 740.3, y: 266.4, w: 312.4 },
  { text: "clockboard", hue: YELLOW, x: 263.3, y: 1372.2, w: 477.1 },
  { text: "kiki", hue: YELLOW, x: 716.1, y: 765.4, w: 230.2 },
  { text: "bouba", hue: YELLOW, x: 156, y: 1794.8, w: 269 },
  { text: "IGDS", hue: SKY, x: 48.5, y: 117.9, w: 312.4 },
  { text: "chromeless", hue: ATELIER, x: 48.5, y: 608.2, w: 484.1 },
  { text: "could be flatter", hue: GREEN, x: 373.9, y: 1264.5, w: 687.6 },
  { text: "godlan dye", hue: ATELIER, x: 10.9, y: 1616.2, w: 483.8 },
  { text: "bruja", hue: SKY, x: 822.4, y: 1833.1, w: 269.6 },
];

/** The order they turn up in. */
const TURNS = [4, 0, 5, 2, 6, 1, 7, 3, 8];

const HUES = [ATELIER, YELLOW, GREEN];

/** How long there is to answer, as the timer in the frames starts on. */
const SECONDS = 4;

/** 1: the title. 2: the words drop away. 3: the first question. */
const INTRO = [1500, 3700, 4300];

/** Frames 20 to 28: the server's own words, then six quick questions about them, and the score. */
export function Trivia({ lines }: { lines: Lines }) {
  const beat = useBeats(INTRO);
  const [asked, setAsked] = useState(0);
  const [score, setScore] = useState(0);

  return (
    <>
      <Backdrop color={BLACK} />
      {beat < 3 && (
        <>
          {WORDS.map((word, i) => (
            <span
              key={i}
              className={cx(css.tagbox, beat >= 2 ? css.fall : css.pop)}
              style={{
                left: word.x,
                top: word.y,
                width: word.w,
                background: word.hue,
                ...vars({ i: TURNS.indexOf(i), gap: "140ms" }),
              }}
            >
              {word.text}
            </span>
          ))}
          {beat === 1 && (
            <Rise>
              <Glyphs
                line={lines.trivia}
                x={112.2}
                y={1151.6}
                label="trivia time"
              />
              <Select
                x={111.1}
                y={992}
                w={869.8}
                h={213.4}
                color={YELLOW}
                handle={13.1}
                stroke={1.02}
                base={[{ y: 1161.9, x1: 117.5, x2: 970 }]}
              />
            </Rise>
          )}
          <Bar />
        </>
      )}
      {beat >= 3 && asked < QUESTIONS.length && (
        <Ask
          key={asked}
          question={QUESTIONS[asked]}
          number={asked}
          onDone={(right) => {
            if (right) setScore(score + 1);
            setAsked(asked + 1);
          }}
        />
      )}
      {asked === QUESTIONS.length && (
        <>
          <Score line={lines.scores[score]} score={score} of={QUESTIONS.length} none="do you even go here?">
            <Swipe />
          </Score>
          <Bar />
        </>
      )}
    </>
  );
}

/** How long a letter of the question takes to type, and how long its caret flashes first. */
const LETTER = 22;
const CARET = 200;

/**
 * When each part of a question comes in, from top to bottom: what's asked, the word once that's typed, the rest once
 * the word is nearly in place, then the answers. The clock starts when the last answer is nearly in place.
 */
function pace({ ask, after }: Question) {
  const word = CARET + ask.length * LETTER;
  const rest = word + 260;
  // After the word's typing sound has ended, when the word is the last of the question.
  const answers = after ? rest + after.length * LETTER + 40 : word + 260;
  return { word, rest, answers, start: [answers + 400] };
}

/** The same with a `prompt`, which has its own timing: the answers come once it's in, after `lead` ms. */
const prompted = (lead: number) => ({ word: 0, rest: 0, answers: lead, start: [lead + 400] });

export function Ask({
  question,
  number,
  onDone,
  game = "trivia",
  seconds = SECONDS,
  prompt,
  lead = 500,
}: {
  question: Question;
  number: number;
  onDone: (right: boolean) => void;
  /** What its coins are counted under, along with `number`. */
  game?: string;
  /** How long there is to answer. */
  seconds?: number;
  /** Takes the place of what's asked and the word, given the seconds left and whether it's over. */
  prompt?: (left: number, over: boolean) => ReactNode;
  /** How long the `prompt` takes to come in, in ms. The answers wait for it. */
  lead?: number;
}) {
  const { earn } = useStage();
  const [pick, setPick] = useState<number | null>(null);
  // Kept, so the clock's beat isn't set again on every render.
  const [times] = useState(() => (prompt ? prompted(lead) : pace(question)));
  const started = useBeats(times.start) >= 1;
  const left = seconds - useCount(seconds, 1000, started && pick === null, false);
  const over = pick !== null || left === 0;
  const right = pick === question.answer;
  const done = useEffectEvent(onDone);
  // Running out of time is silent, like the rest of the timer.
  const outcome = pick === null ? null : right ? "right" : "wrong";

  useEffect(() => {
    if (!over) return;
    if (outcome) play(outcome);
    // Without the coin sound, which clashed with the one for a right answer.
    earn(`${game} ${number}`, right ? 5 : 0, true);
    const timer = setTimeout(() => done(right), 1700);
    return () => clearTimeout(timer);
  }, [over, right, outcome, game, number, earn]);

  const wide = question.wide ?? 312.4;
  const round = 2 * Math.PI * 70.6;

  return (
    <>
      {/* The ring loses a piece with every second. */}
      <svg
        className={css.abs}
        style={{ left: 0, top: 0 }}
        width="1092"
        height="300"
        aria-hidden
      >
        <circle
          cx="546"
          cy="220"
          r="70.6"
          fill="none"
          stroke={SKY}
          strokeWidth="5"
          strokeDasharray={round}
          strokeDashoffset={(round * (seconds - left)) / seconds}
          transform="rotate(-90 546 220)"
        />
      </svg>
      {/* The timer makes no sound, so this keeps the pop of each second quiet. It takes up no room of its own. */}
      <div data-silent style={{ display: "contents" }}>
        <T key={left} x={546} y={188} size={58} color={SKY} center className={css.pop}>
          {left}s
        </T>
      </div>

      {prompt ? (
        prompt(left, over)
      ) : (
        <>
          <T x={546} y={question.after ? 460.6 : 534.8} center typed gap={LETTER} lead={CARET} stay={120}>
            {question.ask}
          </T>
          <span
            className={cx(css.tagbox, css.arrive)}
            style={{
              left: 546 - wide / 2,
              top: question.after ? 608.7 : 682.7,
              width: wide,
              background: SKY,
              ...vars({ delay: `${times.word}ms` }),
            }}
          >
            {question.word}
          </span>
          {question.after && (
            <T x={546} y={797.5} center typed gap={LETTER} delay={times.rest} lead={120}>
              {question.after}
            </T>
          )}
        </>
      )}

      {question.options.map((option, i) => (
        <button
          key={i}
          type="button"
          disabled={over}
          className={cx(
            css.option,
            over ? i !== question.answer && css.fall : css.arrive,
          )}
          style={{
            left: 118.3,
            top: 972.3 + 261 * i,
            background: HUES[i],
            ...vars({ i, delay: over ? "0ms" : `${times.answers}ms`, gap: "120ms" }),
          }}
          onClick={() => setPick(i)}
        >
          {option}
        </button>
      ))}

      {over &&
        (right ? (
          <Card x={335.5} y={1952} w={421} h={110} label={null} className={css.arrive}>
            <T x={33} y={28.2} size={47} color={YELLOW}>
              correct
            </T>
            <T x={256.5} y={28.2} size={47} color={YELLOW}>
              +5
            </T>
            <Coin x={356.3} y={54} />
          </Card>
        ) : (
          <Card x={436.2} y={1952} w={220} h={110} label={null} className={css.arrive}>
            <T x={109} y={28.2} size={47} color={YELLOW} center>
              nope
            </T>
          </Card>
        ))}

      <Bar />
    </>
  );
}
