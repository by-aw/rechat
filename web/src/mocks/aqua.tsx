import { GuessAlert, Push } from "./aqua-client";
import styles from "./aqua.module.css";
import { Desktop, Orb, Progress, Row, Scrollbar, Window } from "./aqua-parts";
import { Chalet, type ScreenProps } from "./parts";
import { Clock } from "./reaction";
import { member, question, server } from "./sample";

/**
 * The sequence as a Mac from 2000: Mac OS X's Aqua, as it was in the Public Beta and 10.0. Each screen is one thing
 * that Mac had: the login window, the About box, a progress window, a chat, an alert, an Info window, a document with
 * its Find panel, and a Save sheet. The look is in aqua.module.css.
 */

const count = (n: number) => n.toLocaleString("en-US");

/** The login window: no menu bar and no Dock yet, only the panel on the desktop picture. */
export function AquaSignIn({ animate }: ScreenProps) {
  return (
    <Desktop bare>
      <Window lights="none">
        <div className={`${styles.body} flex flex-col items-center gap-4 !pt-7`}>
          <Orb shape="nibs" size={84} />
          <h1 className={styles.wordmark}>
            <span className="sr-only">Atelier Wrapped 2026</span>
            <Chalet size="54px">atelier</Chalet>
          </h1>
          <p aria-hidden>Wrapped 2026</p>
          <div className={`${styles.rule} mt-2 self-stretch`} />
          <p className="self-stretch">Sign in with Discord to see your year in atelier.</p>
          <div className={`${styles.buttons} mt-1 self-stretch`}>
            <Push primary animate={animate} advance>
              Sign In with Discord
            </Push>
          </div>
        </div>
      </Window>
    </Desktop>
  );
}

/** The cover as About This Mac. */
export function AquaCover({ animate }: ScreenProps) {
  return (
    <Desktop>
      <Window title="About This Year" lights="no-zoom" className="max-w-[300px]">
        <div className={`${styles.body} flex flex-col items-center gap-3 !pt-6 text-center`}>
          <Orb shape="nibs" size={104} />
          <h1 className={`${styles.wordmark} mt-2`}>
            <span className="sr-only">Atelier Wrapped 2026</span>
            <Chalet size="62px">atelier</Chalet>
          </h1>
          <p aria-hidden className={styles.small}>
            Wrapped 2026
          </p>
          <p className="mt-2">
            <span className={styles.strong}>Members:</span> {server.members}
            <br />
            <span className={styles.strong}>Yours:</span> {member.name}
          </p>
          <div className="mt-1">
            <Push primary animate={animate} advance>
              More Info…
            </Push>
          </div>
          <p className={`${styles.small} mt-1`}>Made in atelier, by atelier. 2026</p>
        </div>
      </Window>
    </Desktop>
  );
}

/** Total clocks as a progress window, like a copy in the Finder. The bars fill as it counts. */
export function AquaClocks({ animate }: ScreenProps) {
  return (
    <Desktop>
      <Window title="Counting Clocks" lights="no-zoom">
        <div className={`${styles.body} flex flex-col gap-3`}>
          <p>You got clocked</p>
          <p className={`${styles.wordmark} self-center py-2`}>
            <span className="sr-only">{member.clocks}</span>
            <Chalet size="min(34cqw, 17cqh)">{String(member.clocks)}</Chalet>
          </p>
          <p>times. Nobody asked you to be this correct.</p>
          <div className={`${styles.rule} my-1`} />
          <Row label="Got:" width="2.75rem">
            <Progress value={1} animate={animate} />
            <span className="w-8 text-right">{member.clocks}</span>
          </Row>
          <Row label="Gave:" width="2.75rem">
            <Progress value={member.given / member.clocks} animate={animate} delay={900} />
            <span className="w-8 text-right">{member.given}</span>
          </Row>
          <div className={`${styles.buttons} mt-2`}>
            <Push primary animate={animate} advance>
              Continue
            </Push>
          </div>
        </div>
      </Window>
    </Desktop>
  );
}

/** The top clock as a chat window: what they asked, what you said, and the clocks under it. */
export function AquaTopClock({ animate }: ScreenProps) {
  const { start, end, clocks, to, asked, by } = member.top;
  const late = (delay: number) => ({ className: animate ? styles.late : "", style: { "--delay": `${delay}ms` } as React.CSSProperties });
  return (
    <Desktop app="Chat">
      <Window title={`Chat with ${to}`} pill>
        <div className={`${styles.paper} flex min-h-[42cqh]`}>
          <div className="flex min-w-0 flex-1 flex-col justify-end gap-4 px-3 py-4">
            <div {...late(300)} className={`flex items-end gap-2 pr-10 ${late(300).className}`}>
              <Orb name={to} tone="orange" size={32} />
              <p className={styles.bubble}>
                <span className="sr-only">{to} asked: </span>
                {asked}?
              </p>
            </div>
            <div {...late(1100)} className={`flex items-end gap-2 pl-4 ${late(1100).className}`}>
              <blockquote className={`${styles.bubble} ${styles.mine} ml-auto text-[19px] leading-[23px]`}>
                <span className="sr-only">You said: </span>
                {start} <strong className={styles.strong}>{end}</strong>
              </blockquote>
              <Orb name={member.name} tone="green" size={32} />
            </div>
            <p aria-hidden {...late(1900)} className={`${styles.reaction} mr-10 self-end ${late(1900).className}`}>
              <Clock className="size-[15px]" />
              {clocks}
            </p>
          </div>
          <Scrollbar />
        </div>
        <p className={styles.status}>
          {clocks} clocks, your most ever. Thank {by.slice(0, 3).join(", ")} and {clocks - 3} more.
        </p>
      </Window>
    </Desktop>
  );
}

/** Guess the clock as an alert with radio buttons. */
export function AquaGuess({ animate, picked }: ScreenProps & { picked?: string }) {
  return (
    <Desktop>
      <Window lights="none">
        <GuessAlert icon={<Orb shape="nibs" />} post={question.post} clocks={question.clocks} options={question.options} answer={question.answer} picked={picked} animate={animate} />
      </Window>
    </Desktop>
  );
}

/** Your duo as the Finder's Info window for the two of you. */
export function AquaDuo({ animate }: ScreenProps) {
  const { name, replies, next } = member.duo;
  return (
    <Desktop app="Finder">
      <Window title={`${name} Info`} lights="no-zoom" className="max-w-[320px]">
        <div className={`${styles.body} flex flex-col gap-3`}>
          <span aria-hidden className={`${styles.popup} w-[13.5rem] self-center`}>
            General Information
          </span>
          <div className="mt-2 flex items-center gap-3">
            <span aria-hidden className="flex">
              <Orb name={member.name} tone="green" size={56} />
              <Orb name={name} tone="orange" size={56} className="-ml-4" />
            </span>
            <h2 className={`${styles.strong} min-w-0 text-[15px] leading-[19px]`}>
              {member.name} &amp; {name}
            </h2>
          </div>
          <div className={`${styles.rule} my-1`} />
          <dl className="grid grid-cols-[5.5rem_1fr] gap-x-2 gap-y-1.5">
            <dt className="text-right">Kind:</dt>
            <dd>Duo</dd>
            <dt className="text-right">Replies:</dt>
            <dd>
              <span className={styles.strong}>{count(replies)}</span> to each other
            </dd>
            <dt className="text-right">Runner-up:</dt>
            <dd>{next} replies</dd>
            <dt className="text-right">Comments:</dt>
            <dd>Embarrassing for them.</dd>
          </dl>
          <div className={`${styles.rule} my-1`} />
          <p aria-hidden className="flex items-center gap-[7px] pl-[calc(5.5rem+0.5rem)]">
            <span className={`${styles.check} ${styles.on}`} />
            Locked
          </p>
          <div className={styles.buttons}>
            <Push primary animate={animate} advance>
              OK
            </Push>
          </div>
        </div>
      </Window>
    </Desktop>
  );
}

/** Your word as a document, with the Find panel open and the word found. */
export function AquaWord({ animate }: ScreenProps) {
  const { text, times, others } = member.word;
  return (
    <Desktop app="TextEdit">
      <Window title="word of the year.rtf">
        <div className={`${styles.paper} flex h-[30cqh]`}>
          <div className="flex min-w-0 flex-1 flex-col gap-4 px-4 py-4">
            <p>Your word of the year is</p>
            <p className={`${styles.selected} self-start px-1 pt-2 pb-1`}>
              <span className="sr-only">{text}</span>
              <Chalet width={68}>{text}</Chalet>
            </p>
          </div>
          <Scrollbar />
        </div>
      </Window>
      <Window title="Find" lights="no-zoom" className="-mt-8 w-[92%] self-end">
        <div className={`${styles.body} flex flex-col gap-3 !pt-4`}>
          <Row label="Find:" width="2.5rem">
            <span className={`${styles.field} flex-1`}>{text}</span>
          </Row>
          <p className={`${styles.small} pl-[calc(2.5rem+0.5rem)]`}>
            {times} found. Everyone else, combined, managed {others}. Are you okay?
          </p>
          <div className={`${styles.buttons} mt-1`}>
            <Push>Previous</Push>
            <Push primary animate={animate} advance>
              Next
            </Push>
          </div>
        </div>
      </Window>
    </Desktop>
  );
}

/** Nib's roast as an alert from Nib. It writes in lowercase, so the alert does too. */
export function AquaRoast({ animate }: ScreenProps) {
  return (
    <Desktop app="Nib">
      <Window lights="none">
        <div className={`${styles.body} flex flex-col gap-4`}>
          <div className="flex items-start gap-4">
            <Orb shape="nib" tone="nib" />
            <div className="min-w-0 flex-1">
              <p className={`${styles.strong} text-[15px] leading-[19px]`}>{member.name}. you named a file final-final-3 and then asked the room if it was done.</p>
              <p className="mt-3">no.</p>
              <p className="mt-3">you’ve redesigned your portfolio four times and shipped it zero. your strongest work this year was a reply.</p>
              <p className={`${styles.small} mt-3`}>still rating you {member.gay}% gay. it’s the only score you’ve improved.</p>
            </div>
          </div>
          <div className={styles.buttons}>
            <Push>Ouch</Push>
            <Push primary animate={animate} advance>
              OK
            </Push>
          </div>
        </div>
      </Window>
    </Desktop>
  );
}

/** The card to share as a list of the year, with the Save sheet down over it. */
export function AquaShare({ animate }: ScreenProps) {
  const file = `${member.name} 2026.png`;
  const rows: [string, string][] = [
    ["Clocks", count(member.clocks)],
    ["Top clock", String(member.top.clocks)],
    [`Replies with ${member.duo.name}`, count(member.duo.replies)],
    [`“${member.word.text}”`, String(member.word.times)],
    ["Gay, says Nib", `${member.gay}%`],
  ];
  return (
    <Desktop>
      <Window title={file} pill>
        <div className={`${styles.paper} flex min-h-[52cqh] flex-col`}>
          <div aria-hidden className={styles.listHead}>
            <span className="flex-1">Your 2026</span>
            <span className={`${styles.sorted} w-20`}>Count</span>
          </div>
          {/* Under the sheet, which covers about this much. */}
          <div aria-hidden className="h-[132px]" />
          <dl>
            {rows.map(([label, value]) => (
              <div key={label} className={styles.listRow}>
                <dt className="min-w-0 flex-1 truncate">{label}</dt>
                <dd className="w-20">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
        <p className={styles.status}>{rows.length} items</p>
        {/* Last, so it's on top without a z-index, which would trap its buttons under the player's. */}
        <div className={`${styles.sheet} flex flex-col gap-3 ${animate ? styles.unroll : ""}`}>
          <Row label="Save as:" width="4rem">
            <span className={`${styles.field} flex-1`}>
              <span className={styles.selected}>{member.name} 2026</span>.png
            </span>
          </Row>
          <Row label="Where:" width="4rem">
            <span aria-hidden className={`${styles.popup} flex-1`}>
              Desktop
            </span>
          </Row>
          <div className={`${styles.buttons} mt-2`}>
            <Push>Cancel</Push>
            <Push primary animate={animate}>
              Save
            </Push>
          </div>
        </div>
      </Window>
    </Desktop>
  );
}
