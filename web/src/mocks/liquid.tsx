import type { ReactNode } from "react";
import { marquee, wheel, word } from "@/liquid/backdrop";
import { Glass } from "@/liquid/glass";
import { GlassButton, Lens } from "@/liquid/press";
import { LiquidScene, type Layer } from "@/liquid/scene";
import { ChaletText } from "@/text/chalet-text";
import type { Color } from "@/text/effects";
import { LiquidOptions } from "./liquid-guess";
import { Screen, type ScreenProps } from "./parts";
import { member, question } from "./sample";

// The sequence in the glass of iOS 26: big type and the logo drift behind, and everything you read or press is glass.

const count = (n: number) => n.toLocaleString("en-US");

function Liquid({ layers, ground, animate, children, className = "" }: { layers: Layer[]; ground?: Color; animate: boolean; children: ReactNode; className?: string }) {
  return (
    <LiquidScene layers={layers} ground={ground} animate={animate}>
      <Screen className={className}>{children}</Screen>
    </LiquidScene>
  );
}

const card = "rounded-[2rem] p-6";
const body = "text-lg leading-snug font-medium text-pretty";

/** The one main button, along the bottom. */
function Next({ children, tint = "atelier" }: { children: string; tint?: Color }) {
  return (
    <GlassButton tint={tint} className="flex h-16 w-full shrink-0 items-center justify-between rounded-full px-7 text-[1.6rem] leading-none">
      <span>
        <ChaletText>{children}</ChaletText>
      </span>
      <span aria-hidden>→</span>
    </GlassButton>
  );
}

export function LiquidCover({ animate }: ScreenProps) {
  const layers = [
    wheel({ x: 50, y: -22, from: "middle", size: 118, color: "atelier", spin: 3 }),
    marquee("wrapped", { y: 2, from: "middle", height: 40, color: "white", speed: -7 }),
  ];
  return (
    <Liquid layers={layers} animate={animate} className="justify-between">
      <Glass className="self-start rounded-full px-5 py-3 font-mono text-sm">atelier · 2026</Glass>
      <div className="flex flex-col gap-3">
        <Glass className={card}>
          <h1 className="text-[3.4rem] leading-[0.9]">
            <span className="sr-only">{member.name}, your atelier wrapped</span>
            <span aria-hidden>
              <ChaletText>{member.name}</ChaletText>
            </span>
          </h1>
          <p className={`mt-4 ${body}`}>The 2026 issue. It’s all about you, as usual.</p>
        </Glass>
        <Next>open it</Next>
      </div>
    </Liquid>
  );
}

/** The number runs up the screen behind a lens you can drag over it. */
export function LiquidClocks({ animate }: ScreenProps) {
  const digits = [...String(member.clocks)];
  const tall = 78;
  const column: Layer = {
    svg: digits.map((digit, i) => word(digit, { x: i % 2 ? 46 : 8, y: i * tall + 9, height: 60, color: "yellow" }).svg).join(""),
    width: 100,
    height: digits.length * tall,
    dy: -6,
    repeat: true,
  };
  return (
    <Liquid layers={[column]} animate={animate} className="justify-end">
      <Lens label="A glass lens. Drag it over the number." className="top-[14cqh] left-[30cqw] w-[44cqw]" />
      <Glass className={card}>
        <p className="text-[2rem] leading-[0.95]">
          <ChaletText>{`you got clocked ${member.clocks} times.`}</ChaletText>
        </p>
        <p className={`mt-4 ${body}`}>Nobody asked you to be this correct.</p>
      </Glass>
    </Liquid>
  );
}

export function LiquidTopClock({ animate }: ScreenProps) {
  const { start, end, clocks, to, asked, by } = member.top;
  const [first, second] = end.split(" ");
  const layers = [
    marquee(first, { y: -78, from: "middle", height: 46, color: "pink", speed: -8 }),
    marquee(second ?? first, { y: 22, from: "middle", height: 46, color: "pink", speed: 8 }),
  ];
  return (
    <Liquid layers={layers} ground="maroon" animate={animate} className="justify-between">
      <Glass className="self-start rounded-full px-5 py-3 font-medium">
        {to} asked, “{asked}?”
      </Glass>
      <Glass className={card}>
        <blockquote className="text-[min(9.6cqw,5cqh)] leading-[0.95] text-balance">
          <ChaletText>{`${start} ${end}`}</ChaletText>
        </blockquote>
      </Glass>
      <div className="flex items-center gap-3">
        <Glass className="flex size-24 shrink-0 flex-col items-center justify-center rounded-full">
          <span className="font-mono text-[2.5rem] leading-none font-light tracking-tighter text-yellow">{clocks}</span>
          <span className="font-mono text-xs">clocks</span>
        </Glass>
        <p className={body}>
          Your most ever. Thank {by.slice(0, 2).join(", ")} and {clocks - 2} more.
        </p>
      </div>
    </Liquid>
  );
}

export function LiquidGuess({ animate }: ScreenProps) {
  const layers = [
    wheel({ x: 88, y: 30, size: 120, color: "cyan", spin: -4 }),
    marquee("who ate", { y: 52, height: 34, color: "atelier", speed: -6 }),
  ];
  return (
    <Liquid layers={layers} ground="navy" animate={animate} className="justify-end gap-3">
      <LiquidOptions
        post={<ChaletText>{`“${question.post}”`}</ChaletText>}
        clocks={question.clocks}
        options={question.options.map((name) => ({ name, label: <ChaletText>{name}</ChaletText> }))}
        answer={question.answer}
        next={{ right: <ChaletText>keep going</ChaletText>, wrong: <ChaletText>move on</ChaletText> }}
      />
    </Liquid>
  );
}

export function LiquidDuo({ animate }: ScreenProps) {
  const { name, replies, next } = member.duo;
  const layers = [
    marquee(member.name, { y: -84, from: "middle", height: 42, color: "green", speed: -9 }),
    marquee(name, { y: -22, from: "middle", height: 42, color: "cyan", speed: 9 }),
  ];
  return (
    <Liquid layers={layers} animate={animate} className="justify-end">
      <p className="sr-only">
        You and {name}
      </p>
      <Glass clear className="absolute top-[calc(50cqh-64cqw)] left-[26cqw] flex size-[48cqw] items-center justify-center rounded-full" />
      <Glass className={card}>
        <p className="text-[2rem] leading-[0.95] text-balance">
          <ChaletText>{`you and ${name}: just get a room`}</ChaletText>
        </p>
        <div className="mt-5 flex items-start gap-4">
          <p className="font-mono text-[2.75rem] leading-[0.85] font-light tracking-tighter">{count(replies)}</p>
          <p className="leading-snug font-medium text-balance">replies to each other. Second place got {next}. Embarrassing for them.</p>
        </div>
      </Glass>
    </Liquid>
  );
}

export function LiquidWord({ animate }: ScreenProps) {
  const { text, times, others } = member.word;
  const layers = [
    marquee(text, { y: 30, height: 34, color: "pink", speed: -10 }),
    marquee(text, { y: -17, from: "middle", height: 34, color: "yellow", speed: 8 }),
    marquee(text, { y: -70, from: "bottom", height: 34, color: "sky", speed: -6 }),
  ];
  return (
    <Liquid layers={layers} animate={animate} className="justify-center">
      <Glass className={card}>
        <p className="font-mono text-sm">your word of the year</p>
        <p className="mt-4 text-[min(19cqw,9cqh)] leading-[0.9]">
          <ChaletText>{text}</ChaletText>
        </p>
        <p className={`mt-5 ${body}`}>
          You said it {times} times. Everyone else, combined, managed {others}. Are you okay?
        </p>
      </Glass>
    </Liquid>
  );
}

/** Nib's notes as messages, one glass bubble each. */
export function LiquidRoast({ animate }: ScreenProps) {
  const layers = [wheel({ x: 82, y: 34, size: 150, color: "pink", spin: 3 }), wheel({ x: 6, y: -30, from: "bottom", size: 110, color: "purple", spin: -5 })];
  const notes = [
    `${member.name}. you named a file final-final-3 and then asked the room if it was done.`,
    "no.",
    "you’ve redesigned your portfolio four times and shipped it zero. your strongest work this year was a reply.",
  ];
  return (
    <Liquid layers={layers} animate={animate} className="justify-end gap-3">
      <Glass className="mb-auto self-start rounded-full px-5 py-3 font-mono text-sm">nib read everything</Glass>
      {notes.map((note) => (
        <Glass key={note} className="max-w-[78cqw] self-start rounded-[1.75rem] px-5 py-4 text-[min(6.4cqw,3.2cqh)] leading-none text-pretty">
          <ChaletText>{note}</ChaletText>
        </Glass>
      ))}
      <Glass className="max-w-[78cqw] self-start rounded-[1.75rem] px-5 py-4 text-lg leading-snug font-medium">
        still rating you {member.gay}% gay. it’s the only score you’ve improved.
      </Glass>
    </Liquid>
  );
}

export function LiquidShare({ animate }: ScreenProps) {
  const credits = [
    ["Clocked", `${member.clocks} times`],
    ["Duo", member.duo.name],
    ["Word", member.word.text],
    ["Carried", member.artist.name],
    ["Gay", `${member.gay}%`],
  ];
  const layers = [wheel({ x: 78, y: -8, from: "middle", size: 150, color: "purple", spin: 3 }), marquee(member.name, { y: 26, height: 40, color: "atelier", speed: -7 })];
  return (
    <Liquid layers={layers} animate={animate} className="justify-end gap-3">
      <Glass className={card}>
        <p className="text-[2rem] leading-[0.95] text-balance">
          <ChaletText>{`${member.name} did atelier in 2026, and atelier is still recovering`}</ChaletText>
        </p>
        <dl className="mt-6 flex flex-col">
          {credits.map(([label, value]) => (
            <div key={label} className="grid grid-cols-[5.5rem_1fr] items-baseline border-t border-white/15 py-3">
              <dt className="font-medium text-silver">{label}</dt>
              <dd className="text-[min(7.4cqw,3.8cqh)] leading-none">
                <ChaletText>{value}</ChaletText>
              </dd>
            </div>
          ))}
        </dl>
      </Glass>
      <div className="flex gap-3">
        <div className="min-w-0 flex-1">
          <Next>save your card</Next>
        </div>
        <GlassButton label="Share" className="flex size-16 shrink-0 items-center justify-center rounded-full">
          <svg aria-hidden viewBox="0 0 24 24" className="size-7 fill-none stroke-current" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 15V3m0 0L7.5 7.5M12 3l4.5 4.5M5 12v6.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V12" />
          </svg>
        </GlassButton>
      </div>
    </Liquid>
  );
}
