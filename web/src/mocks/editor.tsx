import { ChaletText } from "@/text/chalet-text";
import { EffectText } from "@/text/effect-text";
import { Count, LinkMedia, Pill } from "./editor-client";
import styles from "./editor.module.css";
import { LogoText } from "@/glass/logo-text";
import { Bounds, Dialog, Editor, Logo, Splash } from "./editor-parts";
import { Chalet, type ScreenProps } from "./parts";
import { Clock } from "./reaction";
import { member, question, server } from "./sample";

/**
 * The sequence as a video editor, cut down for a phone, from Mason's sketch. After the splash screen, every screen is the same two things: the
 * viewer, a big card with the whole visual in it, and under it a timeline with a clip for each screen. Drag the
 * timeline under the playhead, or press an arrow, to move on. Anything that isn't the main visual is a dialog, a
 * window in the style of After Effects and Premiere Pro: the guess, Nib's error and the export. The parts are in editor-parts.tsx.
 */

const count = (n: number) => n.toLocaleString("en-US");
const mono = "font-mono text-[13px] leading-tight";

/** Sign-in as the splash screen an Adobe app opens with: the artwork, the name and the small print. The button's ours. */
export function EditorSignIn({ animate }: ScreenProps) {
  return (
    <Splash
      name="Atelier Wrapped"
      by="Made in atelier"
      print={
        <>
          <p>© 2026 atelier. All clocks reserved.</p>
          <p>Artwork by atelier. Sign in with Discord to open your year.</p>
        </>
      }
      action={
        <Pill primary advance>
          Sign In with Discord
        </Pill>
      }
    >
      <div className="absolute inset-0 bg-maroon" />
      <div className="relative text-[30cqw] leading-[0]">
        <LogoText animate={animate}>2026</LogoText>
      </div>
    </Splash>
  );
}

/** The cover: the title, selected, as if you'd just clicked it. */
export function EditorCover({ animate }: ScreenProps) {
  return (
    <Editor id="cover" animate={animate} className="items-center justify-center gap-[3.5cqh] bg-atelier text-black">
      <Logo className="w-[30cqw]" />
      <h1>
        <span className="sr-only">Atelier Wrapped 2026</span>
        <Bounds color="black">
          <Chalet width={56}>atelier</Chalet>
        </Bounds>
      </h1>
      <p aria-hidden className={mono}>
        wrapped 2026 · {member.name}’s cut · {server.members} members
      </p>
    </Editor>
  );
}

/** Total clocks: the number, and what you got and gave as two curves that are drawn as they count up. */
export function EditorClocks({ animate }: ScreenProps) {
  const gave = member.given / member.clocks;
  const ease = (top: number) => `M0 100C45 100 40 ${top} 100 ${top}`;
  return (
    <Editor id="clocks" animate={animate} className="justify-between bg-navy p-[7cqw]">
      <p className="text-lg leading-snug font-medium">You got clocked</p>
      <p className="self-center">
        <span className="sr-only">{member.clocks}</span>
        <Bounds color="pink">
          <Chalet size="min(32cqw, 15cqh)">{String(member.clocks)}</Chalet>
        </Bounds>
      </p>
      <p className="text-lg leading-snug font-medium text-balance">times. Nobody asked you to be this correct.</p>
      <div className="flex items-end gap-4">
        <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className={`${styles.graph} h-[12cqh] min-w-0 flex-1 overflow-visible ${animate ? styles.drawn : ""}`}>
          <path d={ease(0)} className="stroke-pink" />
          <path d={ease(100 - gave * 100)} className="stroke-cyan" />
        </svg>
        <dl className={`${mono} flex shrink-0 flex-col gap-1`}>
          <div className="text-pink">
            <dt className="inline">got </dt>
            <dd className="inline">
              <Count to={member.clocks} animate={animate} />
            </dd>
          </div>
          <div className="text-cyan">
            <dt className="inline">gave </dt>
            <dd className="inline">
              <Count to={member.given} animate={animate} />
            </dd>
          </div>
        </dl>
      </div>
    </Editor>
  );
}

/** The top clock: what they asked, what you said, and how many clocked it. */
export function EditorTopClock({ animate }: ScreenProps) {
  const { start, end, clocks, to, asked, by } = member.top;
  return (
    <Editor id="top-clock" animate={animate} className="justify-between bg-maroon p-[7cqw]">
      <p className="leading-snug font-medium text-silver">
        {to} asked, “{asked}?” and you, calmly, said:
      </p>
      <blockquote>
        <p className="mb-[0.4em] text-[min(8cqw,3.9cqh)] leading-[0.95] text-balance">
          <ChaletText>{start}</ChaletText>
        </p>
        <div className="text-[min(16cqw,7.6cqh)] leading-[0]">
          <EffectText effect="frayed" animate={animate}>
            {end}
          </EffectText>
        </div>
      </blockquote>
      <div className="flex items-center gap-3">
        <p className="flex shrink-0 items-center gap-2 font-mono text-[2.5rem] leading-none text-yellow">
          <Clock className="size-9" />
          {clocks}
        </p>
        <p className="text-sm leading-snug font-medium">
          clocks, your most ever. Thank {by.slice(0, 3).join(", ")} and {clocks - 3} more.
        </p>
      </div>
    </Editor>
  );
}

/** Guess the clock: the clip is in the viewer with no name on it, and a dialog asks whose it is. */
export function EditorGuess({ animate, picked }: ScreenProps & { picked?: string }) {
  return (
    <Editor
      id="guess"
      animate={animate}
      className="gap-[3cqh] bg-cyan p-[7cqw] text-black"
      dialog={
        <Dialog title="Link Media" animate={animate}>
          <LinkMedia clocks={question.clocks} options={question.options} answer={question.answer} picked={picked} />
        </Dialog>
      }
    >
      <p aria-hidden className={`${mono} flex items-center justify-between`}>
        <span>unknown.mov</span>
        <span className="flex items-center gap-1.5">
          <Clock className="size-4" />
          {question.clocks}
        </span>
      </p>
      <blockquote className="text-[min(10.5cqw,5cqh)] leading-[0.98] text-balance">
        <ChaletText>{question.post}</ChaletText>
      </blockquote>
    </Editor>
  );
}

/** Your duo as two camera angles, side by side. The yellow line is around the one that's live. */
export function EditorDuo({ animate }: ScreenProps) {
  const { name, replies, next } = member.duo;
  const angle = "relative flex min-w-0 flex-1 items-center justify-center";
  return (
    <Editor id="duo" animate={animate} className="bg-charcoal">
      <h2 className="sr-only">
        Your duo: {member.name} and {name}
      </h2>
      <div aria-hidden className="flex min-h-0 flex-1 gap-[3px]">
        <div className={`${angle} bg-maroon`}>
          <small className={`${mono} absolute top-5 left-5 text-silver`}>CAM 1</small>
          <Chalet width={34}>{member.name}</Chalet>
        </div>
        <div className={`${angle} bg-navy shadow-[inset_0_0_0_3px_var(--color-yellow)]`}>
          <small className={`${mono} absolute top-5 left-5 text-silver`}>CAM 2</small>
          <Chalet width={34}>{name}</Chalet>
        </div>
      </div>
      <p className="relative p-[7cqw] text-lg leading-snug font-medium text-balance">
        <span className="text-yellow">{count(replies)} replies</span> to each other. The runner-up got {next}. Embarrassing for them.
      </p>
    </Editor>
  );
}

/** Your word, selected like a text layer. */
export function EditorWord({ animate }: ScreenProps) {
  const { text, times, others } = member.word;
  return (
    <Editor id="word" animate={animate} className="justify-between bg-yellow p-[7cqw] text-black">
      <p className="text-lg leading-snug font-medium">Your word of the year is</p>
      <p className="self-center">
        <span className="sr-only">{text}</span>
        <Bounds color="black" anchor={false}>
          <Chalet width={62}>{text}</Chalet>
        </Bounds>
      </p>
      <p className="text-lg leading-snug font-medium text-balance">
        You said it {times} times. Everyone else, combined, managed {others}. Are you okay?
      </p>
    </Editor>
  );
}

/** Nib's roast as an error, with a code at the end as the real ones have. It writes in lowercase, so the error does too. */
export function EditorRoast({ animate }: ScreenProps) {
  return (
    <Editor
      id="roast"
      animate={animate}
      className="items-center bg-purple pt-[9cqh]"
      dialog={
        <Dialog title="Nib" animate={animate}>
          <div className={styles.dialogBody}>
            <div className="flex items-start gap-4">
              <Logo shape="nib" className="mt-0.5 size-11 shrink-0 text-atelier" />
              <div className="min-w-0 flex-1">
                <p className={`${styles.strong} text-[15px] leading-[20px]`}>nib error: {member.name}. you named a file final-final-3 and then asked the room if it was done.</p>
                <p className="mt-3">no.</p>
                <p className="mt-3">you’ve redesigned your portfolio four times and shipped it zero. your strongest work this year was a reply.</p>
                <p className={`${styles.dim} mt-3`}>still rating you {member.gay}% gay. it’s the only score you’ve improved.</p>
                <p aria-hidden className={`${styles.dim} mt-3 font-mono text-[11px]`}>
                  ( {member.gay} :: 2026 )
                </p>
              </div>
            </div>
            <div className={styles.buttons}>
              <Pill>Ouch</Pill>
              <Pill primary advance>
                OK
              </Pill>
            </div>
          </div>
        </Dialog>
      }
    >
      <Logo shape="nib" className="w-[40cqw] text-atelier" />
    </Editor>
  );
}

/** The card to share is what's in the viewer, and the export is a dialog over it. */
export function EditorShare({ animate }: ScreenProps) {
  const rows: [string, string][] = [
    ["Clocks", count(member.clocks)],
    ["Top clock", String(member.top.clocks)],
    [`Replies with ${member.duo.name}`, count(member.duo.replies)],
    [`“${member.word.text}”`, String(member.word.times)],
    ["Gay, says Nib", `${member.gay}%`],
  ];
  return (
    <Editor
      id="share"
      animate={animate}
      className="gap-[2.5cqh] bg-black p-[7cqw] shadow-[inset_0_0_0_2px_var(--color-charcoal)]"
      dialog={
        <Dialog title="Export" animate={animate}>
          <div className={styles.dialogBody}>
            <div className="grid grid-cols-[4.5rem_1fr] items-center gap-x-2 gap-y-2">
              <span className={`${styles.dim} text-right`}>File Name</span>
              <span className={styles.field}>
                <span className={styles.selected}>{member.name} 2026</span>.png
              </span>
              <span className={`${styles.dim} text-right`}>Preset</span>
              <span aria-hidden className={styles.select}>
                Match Source · Too High
              </span>
              <span className={`${styles.dim} text-right`}>File Size</span>
              <span>
                About <span className={styles.hot}>1 year</span>
              </span>
            </div>
            <div className={styles.buttons}>
              <Pill>Cancel</Pill>
              <Pill primary>Export</Pill>
            </div>
          </div>
        </Dialog>
      }
    >
      <Logo className="absolute -right-[40cqw] -bottom-[14cqh] w-[84cqw] text-purple" />
      <h2 className="relative mt-[5cqh]">
        <span className="sr-only">{member.name}</span>
        <Chalet width={54}>{member.name}</Chalet>
      </h2>
      <p className="relative text-lg leading-snug font-medium text-balance">did atelier in 2026, and atelier is still recovering.</p>
      <dl className={`${mono} relative flex flex-col gap-1.5`}>
        {rows.map(([name, value]) => (
          <div key={name} className="flex justify-between gap-3">
            <dt className="min-w-0 truncate text-silver">{name}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </Editor>
  );
}
