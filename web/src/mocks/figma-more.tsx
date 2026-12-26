import type { CSSProperties, ReactNode } from "react";
import { ChaletText } from "@/text/chalet-text";
import { Cursor, cursorColors, type CursorColor } from "./figma-cursor";
import { Counter, Go, GuessSet } from "./figma-more-client";
import styles from "./figma-more.module.css";
import { Note, OutlineWord, Swipe, TopBar } from "./figma-parts";
import { Selection } from "./figma-selection";
import { Chalet, Screen, type ScreenProps } from "./parts";
import { Reaction } from "./reaction";
import { member, question, server } from "./sample";

/**
 * The rest of the sequence, tried in the Figma style. Each screen is built on one thing from Figma: its panel, its
 * comments, a component set, a group, a text layer, a review, and the export box.
 */

/** Who's in the file on these screens: the made-up people from sample.ts. */
const file = [member.name, ...member.top.by].map((name) => ({ name }));
const Bar = () => <TopBar people={file} more={server.members - file.length} />;

const at = (delay: number, more?: Record<string, string>) => ({ "--delay": `${delay}ms`, ...more }) as CSSProperties;
const count = (n: number) => n.toLocaleString("en-US");

/** A section of Figma's panel on the right: a title, then rows. */
function Panel({ title, children, className = "" }: { title: string; children: ReactNode; className?: string }) {
  return (
    <div className={`shrink-0 bg-charcoal font-mono text-xs ${className}`}>
      <p className="border-b border-white/15 px-3 py-2 font-semibold">{title}</p>
      <div className="flex flex-col gap-2 px-3 py-2.5">{children}</div>
    </div>
  );
}

/** One row of it: what the value is, and the value in a box. */
function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center gap-2">
      <span className="w-24 shrink-0 text-silver">{label}</span>
      <span className="min-w-0 flex-1 truncate bg-black px-2 py-1.5">{children}</span>
    </div>
  );
}

/**
 * A comment left on the canvas: the pin with who it's from, and what they said beside it. `label` replaces the name
 * above it. `even` makes the space at the bottom the same as at the sides, for a bubble that ends in a box, not text.
 */
function Comment({ name, label = name, color, even, children, className = "", style }: { name: string; label?: string; color: CursorColor; even?: boolean; children: ReactNode; className?: string; style?: CSSProperties }) {
  return (
    <div className={`flex items-start gap-2 ${className}`} style={style}>
      <span aria-hidden className={`grid size-7 shrink-0 place-items-center rounded-full rounded-bl-none text-xs font-bold text-black ${cursorColors[color].bg}`}>
        {[...name][0].toUpperCase()}
      </span>
      <div className={`min-w-0 rounded-xl rounded-tl-none bg-charcoal px-3 pt-2 ${even ? "pb-3" : "pb-2.5"}`}>
        <p className="mb-1 font-mono text-[0.625rem] leading-none text-silver">{label}</p>
        {children}
      </div>
    </div>
  );
}

/** Total clocks: the number is a selected layer, and the panel underneath has its values. It runs up as if scrubbed. */
export function FigmaClocks({ animate }: ScreenProps) {
  const glyphs = Array.from({ length: 10 }, (_, digit) => (
    <Chalet key={digit} size="30cqw">
      {String(digit)}
    </Chalet>
  ));
  const move = (name: keyof typeof styles) => (animate ? styles[name] : "");
  return (
    <Screen>
      <Bar />
      <p className="sr-only">
        You got clocked {member.clocks} times, and gave out {member.given}.
      </p>
      <div aria-hidden className="flex min-h-0 flex-1 flex-col justify-center gap-[5cqh]">
        <p className="text-[1.75rem] leading-none">
          <ChaletText>you got clocked</ChaletText>
        </p>
        <Selection label="clocks" className="flex justify-center self-center px-[6cqw] py-[3cqh]">
          <Counter value={member.clocks} animate={animate} glyphs={glyphs} delay={500} />
        </Selection>
      </div>
      <div aria-hidden className="relative">
        <Panel title="Design">
          <Field label="Clocks">
            <Counter value={member.clocks} animate={animate} delay={500} />
          </Field>
          <Field label="Given">{member.given}</Field>
        </Panel>
        {/* Drags along the first row, which is what runs the number up. */}
        <div className={`absolute top-[3.1rem] left-[58%] ${move("arrive")}`} style={at(500, { "--fx": "-38cqw", "--fy": "0", "--move": "1500ms" })}>
          <Cursor name={member.duo.name} color="cyan" />
        </div>
      </div>
      <Swipe />
    </Screen>
  );
}

/** Where the cursors that clocked it end up, just under the bubble pointing up at the reaction, and where they come from. */
const clockers = [
  { left: "6%", top: "calc(100% + 1.25rem)", fx: "50cqw", fy: "20cqh", color: "cyan" },
  { left: "24%", top: "calc(100% + 3.25rem)", fx: "60cqw", fy: "10cqh", color: "yellow" },
  { left: "42%", top: "calc(100% + 1.5rem)", fx: "-60cqw", fy: "24cqh", color: "sky" },
  { left: "60%", top: "calc(100% + 3.5rem)", fx: "40cqw", fy: "30cqh", color: "green" },
] as const;

/** Top clock: the question is a comment pinned on the canvas, the answer is the layer it's on, and everyone who clocked it comes over. */
export function FigmaTopClock({ animate }: ScreenProps) {
  const { start, end, clocks, to, asked, by } = member.top;
  const move = (name: keyof typeof styles) => (animate ? styles[name] : "");
  return (
    <Screen>
      <Bar />
      <div className="flex min-h-0 flex-1 flex-col justify-center gap-[4cqh] pt-6">
        <h2 className="text-[1.75rem] leading-none">
          <ChaletText>your top clocked message</ChaletText>
        </h2>
        <Comment name={to} color="cyan" className={move("pop")} style={at(300)}>
          <p className="leading-snug font-medium">“{asked}?”</p>
        </Comment>
        <Comment name={member.name} label={`${member.name.toLowerCase()}, calmly`} color="green" even className={`mb-[4.5rem] ${move("late")}`} style={at(1000)}>
          <blockquote className="text-[min(9cqw,4.8cqh)] leading-[0.92]">
            <ChaletText>{`${start} ${end}`}</ChaletText>
          </blockquote>
          {/* The reaction sits under the message, as on Discord, and the cursors that clocked it land under the bubble. */}
          <div aria-hidden className="relative mt-4 flex text-[1.75rem]">
            <Reaction count={clocks} animate={animate} />
            {clockers.map(({ left, top, fx, fy, color }, i) => (
              <div key={i} className={`absolute ${move("arrive")}`} style={{ left, top, ...at(1700 + i * 260, { "--fx": fx, "--fy": fy }) }}>
                <Cursor name={by[i]} color={color} />
              </div>
            ))}
          </div>
        </Comment>
      </div>
      <p className="font-mono text-sm leading-snug font-light">
        {clocks} clocks, your most ever. Thank {by.slice(0, 3).join(", ")} and {clocks - 3} more.
      </p>
      <Swipe />
    </Screen>
  );
}

/** Guess the clock: the post is a frame, and the four authors are the variants of a component set. */
export function FigmaGuess({ picked }: ScreenProps & { picked?: string }) {
  return (
    <Screen>
      <Bar />
      <div className="flex min-h-0 flex-1 flex-col pt-7">
        {/* The pin is a question mark, so it doesn't give away who posted it. */}
        <Comment name="?" label="clocked post" color="atelier" className="mb-3">
          <blockquote className="text-[min(8.6cqw,4.6cqh)] leading-[0.95] text-balance">
            <ChaletText>{question.post}</ChaletText>
          </blockquote>
        </Comment>
        <GuessSet
          clocks={question.clocks}
          answer={question.answer}
          picked={picked}
          options={question.options.map((name) => ({ name, label: <ChaletText>{name}</ChaletText> }))}
        />
      </div>
    </Screen>
  );
}

/** Your duo: both names selected as one group, and your two cursors going everywhere together. */
export function FigmaDuo({ animate }: ScreenProps) {
  const { name, replies, next } = member.duo;
  return (
    <Screen>
      <Bar />
      <div className="relative flex min-h-0 flex-1 flex-col justify-center">
        <h2>
          <span className="sr-only">
            {member.name} and {name}
          </span>
          <Selection label="Group · 2 layers" className="flex flex-col gap-[2.5cqh] px-4 pt-6 pb-7">
            <OutlineWord width={54} className="text-green">
              {member.name}
            </OutlineWord>
            <span aria-hidden className="self-center font-mono text-xl font-light text-silver">
              &amp;
            </span>
            <OutlineWord width={72} className="self-end text-cyan">
              {name}
            </OutlineWord>
          </Selection>
        </h2>
        <div aria-hidden className={`absolute top-[78%] left-[62%] ${animate ? styles.together : ""}`}>
          <Cursor name={member.name} color="green" />
          <Cursor name={name} color="cyan" className="absolute top-8 left-9" />
        </div>
      </div>
      <Note title={count(replies)}>
        replies to each other. Second place got {next}. Embarrassing for them.
      </Note>
      <Swipe />
    </Screen>
  );
}

/** Your word: a text layer that gets clicked into and typed, with Figma's find box counting it underneath. */
export function FigmaWord({ animate }: ScreenProps) {
  const { text, times, others } = member.word;
  const move = (name: keyof typeof styles) => (animate ? styles[name] : "");
  const [click, key, per] = [900, 1300, 190];
  const typed = key + [...text].length * per;
  return (
    <Screen>
      <Bar />
      <div className="relative flex min-h-0 flex-1 flex-col justify-center gap-[4cqh]">
        <p className="text-[1.75rem] leading-none">
          <ChaletText>your word of the year is</ChaletText>
        </p>
        <p className="sr-only">{text}</p>
        <div aria-hidden className={`self-start ${move("appear")}`} style={at(click)}>
          <Selection label="Text" className="flex min-h-[19cqw] px-2 pt-[5cqw] pb-[8cqw]">
            {[...text].map((letter, i) => (
              <span key={i} className={`-mr-[0.9cqw] block overflow-x-clip ${move("type")}`} style={at(key + i * per)}>
                <Chalet size="19cqw">{letter}</Chalet>
              </span>
            ))}
            {animate && <span className={`ml-[1.6cqw] w-px self-stretch bg-sky ${styles.caret}`} />}
          </Selection>
        </div>
        <div aria-hidden className={`absolute top-[62%] left-[70%] ${move("arrive")}`} style={at(100, { "--fx": "30cqw", "--fy": "24cqh", "--move": "800ms" })}>
          <Cursor name={member.name} color="atelier" />
        </div>
      </div>
      <div className={move("late")} style={at(typed + 300)}>
        <Panel title="Find">
          <Field label="Find">{text}</Field>
          <Field label="You">{times} results</Field>
          <Field label="Everyone else">{others} results</Field>
        </Panel>
      </div>
      <p className={`pt-5 font-mono text-sm leading-snug font-light ${move("late")}`} style={at(typed + 700)}>
        You said it {times} times. Everyone else, combined, managed {others}. Are you okay?
      </p>
      <Swipe />
    </Screen>
  );
}

/** Nib's roast: Nib reviewed your file and left comments. Its voice is lowercase, dry, and a bit too specific. */
export function FigmaRoast({ animate }: ScreenProps) {
  const move = (name: keyof typeof styles) => (animate ? styles[name] : "");
  const notes: ReactNode[] = [
    <ChaletText key="file">{`${member.name}. you named a file final-final-3 and then asked the room if it was done.`}</ChaletText>,
    <span key="no" className="block py-1 text-[3.25rem] leading-[0.8] text-pink">
      <ChaletText>no.</ChaletText>
    </span>,
    <ChaletText key="work">you’ve redesigned your portfolio four times and shipped it zero. your strongest work this year was a reply.</ChaletText>,
  ];
  return (
    <Screen>
      <Bar />
      <div className="relative mt-8 shrink-0">
        <p aria-hidden className="mb-1 font-mono text-[0.5625rem] leading-none text-silver">
          final-final-3
        </p>
        <div className="flex h-[13cqh] items-center justify-center border border-white/30">
          <h2 className="text-[1.75rem] leading-none">
            <ChaletText>nib read everything.</ChaletText>
          </h2>
        </div>
        {/* The pins Nib left on it, one for each comment. */}
        {["left-[8%] top-[30%]", "left-[46%] top-[78%]", "left-[86%] top-[40%]"].map((place, i) => (
          <span key={i} aria-hidden className={`absolute grid size-6 place-items-center rounded-full rounded-bl-none bg-pink font-mono text-[0.6875rem] font-bold text-black ${place} ${move("pop")}`} style={at(500 + i * 900)}>
            {i + 1}
          </span>
        ))}
      </div>
      <ol className="flex min-h-0 flex-1 flex-col justify-center gap-[2cqh] text-[min(5.8cqw,2.9cqh)] leading-none text-pretty">
        {notes.map((note, i) => (
          <li key={i}>
            <Comment name={`nib · ${i + 1}`} color="atelier" className={move("pop")} style={at(700 + i * 900)}>
              <div>{note}</div>
            </Comment>
          </li>
        ))}
      </ol>
      <p className={`font-mono text-sm leading-snug font-light text-pink ${move("late")}`} style={at(3600)}>
        still rating you {member.gay}% gay. it’s the only score you’ve improved.
      </p>
      <Swipe />
    </Screen>
  );
}

/** The card to share: the card is a selected frame named like its file, and Figma's export box saves it. */
export function FigmaShare({}: ScreenProps) {
  const name = `${member.name.toLowerCase()}-2026`;
  const credits = [
    ["Clocked", `${member.clocks} times`],
    ["Duo", member.duo.name],
    ["Word", member.word.text],
    ["Carried", member.artist.name],
    ["Gay", `${member.gay}%`],
  ];
  return (
    <Screen>
      <Bar />
      <div className="flex min-h-0 flex-1 flex-col justify-center pt-7 pb-8">
        <Selection label={`${name}.png`} className="flex flex-col gap-[2.2cqh] bg-black px-4 pt-5 pb-4">
          <Chalet width={50} className="text-atelier">
            {member.name}
          </Chalet>
          <p className="text-[1.5rem] leading-[0.95] text-balance">
            <ChaletText>did atelier in 2026, and atelier is still recovering</ChaletText>
          </p>
          <dl className="flex flex-col gap-[1.2cqh]">
            {credits.map(([label, value]) => (
              <div key={label} className="grid grid-cols-[5rem_1fr] items-baseline">
                <dt className="font-mono text-xs text-pink">{label}</dt>
                <dd className="text-[min(7.4cqw,3.9cqh)] leading-none">
                  <ChaletText>{value}</ChaletText>
                </dd>
              </div>
            ))}
          </dl>
        </Selection>
      </div>
      <Panel title="Export">
        <div className="flex gap-2">
          <span className="w-14 bg-black px-2 py-1.5">1x</span>
          <span className="flex-1 bg-black px-2 py-1.5">PNG</span>
        </div>
        <Go className="bg-cyan px-3 py-2 text-center font-semibold text-black active:bg-sky">Export {name}</Go>
      </Panel>
    </Screen>
  );
}
