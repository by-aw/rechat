"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  Arrow,
  ATELIER,
  Backdrop,
  BLACK,
  cx,
  GREEN,
  INK,
  SKY,
  useStage,
  vars,
  WHITE,
  YELLOW,
} from "./parts";
import { play } from "./sound";
import css from "./wrapped.module.css";

type Note = {
  text: string;
  hue: string;
  ink?: string;
  by?: string;
  /** How far the frame has it from where its row would put it. */
  dy?: number;
};

/** Shakes the bubble from side to side, a pose at a time, for a letter that doesn't fit. */
function shake(bubble: HTMLElement) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  // Holding a key down keeps it shaking, instead of starting over each time and never getting past the first pose.
  if (bubble.getAnimations().some(({ id }) => id === "shake")) return;
  bubble.animate(
    [-24, 20, -14, 8, 0, 0].map((x) => ({
      transform: `translateX(${x}px)`,
      easing: "step-end",
    })),
    { id: "shake", duration: 350 },
  );
}

/** How long each pose of a wiggle is held, in ms, and how far from its place a cursor goes at most. */
const POSE = 120;
const REACH = 14;

/**
 * Moves a note's cursor about a little, a pose at a time, and puts it back. It uses `translate`, as `pop` has `transform`
 * and `tap` has `scale` and `rotate`. The id keeps a skip from cutting it short.
 */
function wiggle(note: HTMLElement): Animation {
  const count = 4 + Math.floor(Math.random() * 3);
  const start = Math.random() * Math.PI * 2;
  const way = Math.random() < 0.5 ? -1 : 1;
  const poses = Array.from({ length: count }, (_, i) => {
    // Part of the way around each time, so no two poses in a row are in nearly the same place.
    const angle = start + way * i * (1.4 + Math.random() * 0.8);
    const far = REACH * (0.5 + Math.random() * 0.5);
    return `${Math.cos(angle) * far}px ${Math.sin(angle) * far}px`;
  });
  return note.animate(
    [...poses, "0px 0px"].map((translate) => ({
      translate,
      easing: "step-end",
    })),
    { id: "wiggle", duration: POSE * count },
  );
}

/** Wiggles one random note in view at a time, with a pause after each. Returns how to stop. */
function fidget(list: HTMLElement): () => void {
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let last: HTMLElement | undefined;
  let stopped = false;
  let timer: ReturnType<typeof setTimeout>;
  const rest = () => {
    if (!stopped) timer = setTimeout(turn, 300 + Math.random() * 900);
  };
  const turn = () => {
    if (!calm.matches) {
      const view = list.getBoundingClientRect();
      const seen = [
        ...list.querySelectorAll<HTMLElement>("[data-note]"),
      ].filter((note) => {
        const { top, bottom } = note.getBoundingClientRect();
        return note !== last && top >= view.top && bottom <= view.bottom;
      });
      const note = seen[Math.floor(Math.random() * seen.length)];
      if (note) {
        last = note;
        // Not a timer, as an animation can start late, and then two would move at once.
        wiggle(note).finished.then(rest, rest);
        return;
      }
    }
    rest();
  };
  // Once they've all popped in.
  timer = setTimeout(turn, 1600);
  return () => {
    stopped = true;
    clearTimeout(timer);
  };
}

/** How much higher than its row the frame has a note with two lines. */
const TWO_LINES = -17.7;

/** The notes in frame 29. They stand in for other members' until notes are stored somewhere. */
const SAMPLE: Note[] = [
  { text: "2026 was a mess ns", hue: SKY },
  { text: "love y’all, tysm", hue: ATELIER },
  { text: "it was craaaz", hue: GREEN },
  {
    text: "2uewdyyfwefyewf\nwefyweyfyfwyefț",
    hue: ATELIER,
    dy: TWO_LINES,
  },
  { text: "2026 was a mess ns", hue: SKY },
  { text: "love y’all, tysm", hue: YELLOW, ink: BLACK },
  { text: "it was craaaz", hue: GREEN },
  {
    text: "2uewdyyfwefyewf\nwefyweyfyfwyefț",
    hue: ATELIER,
    dy: TWO_LINES,
  },
];

/** Where the frame's four rows of notes start. The ones after them are as far apart as these are on average. */
const ROWS = [781.9, 1129.9, 1457.9, 1805.9];
const rowTop = (row: number) =>
  ROWS[row] ?? ROWS[ROWS.length - 1] + (row - ROWS.length + 1) * 341.3;

/** The most letters on a line of a note, so two notes fit next to each other, and in a whole note, which is two lines. */
const LINE = 16;
const LONGEST = LINE * 2;

/** Puts a long note on two lines. It breaks at a space, unless the rest wouldn't fit on the second line then. */
function fold(text: string): string {
  const letters = Array.from(text);
  if (letters.length <= LINE) return text;
  const space = letters.lastIndexOf(" ", LINE);
  const at = space > 0 && letters.length - space - 1 <= LINE ? space : LINE;
  return `${letters.slice(0, at).join("").trim()}\n${letters.slice(at).join("").trim()}`;
}

/** Where the two columns start, and the widest a note can be in each. The gap has room for the right one's cursor. */
const COLUMNS = [
  { left: 121.5, most: 454 },
  { left: 648.1, most: 412 },
];

/** The colors your own notes take, in turn. */
const MINE = [YELLOW, SKY, GREEN, ATELIER];

/** Frame 29: leave a note the way you'd cursor chat in Figma, under everyone else's. */
export function Notes() {
  const { next, mine, leave } = useStage();
  const [draft, setDraft] = useState("");
  const field = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);

  useEffect(() => fidget(list.current!), []);

  // The field turns down letters past its limit by itself, without saying so. These are how to tell. They're native
  // events, as React's own beforeinput doesn't have what's being typed over.
  useEffect(() => {
    const input = field.current!;
    const reject = () => shake(input.form!);
    const before = (event: InputEvent) => {
      // Phone keyboards write a word at a time and can go past the limit while they do. `after` sees that.
      if (event.isComposing || !event.inputType.startsWith("insert")) return;
      const text = event.data ?? event.dataTransfer?.getData("text") ?? "";
      const over = input.selectionEnd! - input.selectionStart!;
      if (text && input.value.length - over + text.length > LONGEST) reject();
    };
    const after = () => {
      if (input.value.length > LONGEST) reject();
    };
    input.addEventListener("beforeinput", before);
    input.addEventListener("input", after);
    return () => {
      input.removeEventListener("beforeinput", before);
      input.removeEventListener("input", after);
    };
  }, []);

  const send = (event: FormEvent) => {
    event.preventDefault();
    const note = draft.slice(0, LONGEST).trim();
    if (!note) return;
    leave(note);
    play("note");
    setDraft("");
  };

  const notes: (Note & { key: string })[] = [
    ...mine.map((note, i) => {
      const text = fold(note);
      const hue = MINE[(mine.length - 1 - i) % MINE.length];
      return {
        text,
        hue,
        ink: hue === YELLOW ? BLACK : WHITE,
        by: "you",
        dy: text.includes("\n") ? TWO_LINES : 0,
        key: `mine ${mine.length - i}`,
      };
    }),
    ...SAMPLE.map((note, i) => ({ ...note, key: `sample ${i}` })),
  ];
  const rows = Math.ceil(notes.length / 2);

  return (
    <>
      <Backdrop color={BLACK} />
      <div ref={list} className={css.scroll} data-scrolls>
        {/* Down to the last row's names, and a little room above the button. */}
        <div
          className={css.scrolled}
          style={{ height: rowTop(rows - 1) + 330 }}
        >
          <div
            className={cx(css.cursor, css.pop)}
            style={{ left: -13.5, top: 223 }}
          >
            <Arrow hue={INK} size={87.5} />
          </div>
          <form className={cx(css.compose, css.pop)} onSubmit={send}>
            <input
              ref={field}
              className={css.input}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="leave a cursor note..."
              aria-label="Leave a cursor note"
              maxLength={LONGEST}
              enterKeyHint="send"
              autoComplete="off"
              autoCapitalize="off"
            />
          </form>

          {notes.map((note, slot) => {
            const { left, most } = COLUMNS[slot % 2];
            return (
              <div
                key={note.key}
                data-note
                className={cx(css.noted, css.pop)}
                style={{
                  top: rowTop(slot >> 1) + (note.dy ?? 0),
                  left,
                  ...vars({
                    hue: note.hue,
                    ink: note.ink ?? WHITE,
                    lines: note.text.split("\n").length,
                    i: note.by ? 0 : slot,
                    delay: note.by ? "0ms" : "300ms",
                  }),
                }}
              >
                <span className={css.pin}>
                  <Arrow hue={note.hue} />
                </span>
                <span
                  className={cx(css.bubble, css.note)}
                  style={{ maxWidth: most }}
                >
                  {note.text}
                </span>
                <span className={css.by}>-{note.by ?? "user"}</span>
              </div>
            );
          })}
        </div>
      </div>

      <button type="button" className={css.slab} onClick={next}>
        <span>next</span>
      </button>
    </>
  );
}
