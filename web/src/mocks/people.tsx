import { GlassText } from "@/glass/glass-text";
import { ChaletText } from "@/text/chalet-text";
import { EffectText } from "@/text/effect-text";
import type { Effect } from "@/text/effects";
import { Fit, Nib, Screen, type ScreenProps } from "./parts";
import { member } from "./sample";

const count = (n: number) => n.toLocaleString("en-US");

export function Duo({ animate }: ScreenProps) {
  const { name, replies, next } = member.duo;
  return (
    <Screen className="justify-between">
      <Fit effect="neon" color="green" max="19cqh">
        {member.name}
      </Fit>
      <div className="flex flex-1 items-center">
        <div className="mx-auto text-[min(112cqw,50cqh)] leading-[0]">
          <GlassText animate={animate} settings={{ x: 0.52, y: 0.05, size: 1.15 }}>
            &amp;
          </GlassText>
        </div>
      </div>
      <Fit effect="neon" color="cyan" max="19cqh">
        {name}
      </Fit>
      <div className="mt-7 flex items-start gap-4">
        <p className="font-mono text-[2.75rem] leading-[0.85] font-light tracking-tighter">{count(replies)}</p>
        <p className="leading-snug font-medium text-balance">replies to each other. Second place got {next}. Embarrassing for them.</p>
      </div>
    </Screen>
  );
}

/** Like atelier's pride wall: the same word in every effect, running off both sides. */
export function Word({ animate }: ScreenProps) {
  const { text, times, others } = member.word;
  const rows: [Effect, number][] = [
    ["hollow", -52],
    ["frayed", -14],
    ["scanline", -70],
  ];
  const last: [Effect, number][] = [
    ["melt", -30],
    ["glitch", -66],
  ];
  const wall = (some: typeof rows) =>
    some.map(([effect, left]) => (
      <div key={effect} aria-hidden className="flex w-max gap-[0.3em] text-[15.4cqh] leading-[0]" style={{ marginLeft: `${left}cqw` }}>
        <EffectText effect={effect}>{text}</EffectText>
        <EffectText effect={effect}>{text}</EffectText>
      </div>
    ));

  return (
    <Screen className="justify-between !pb-0">
      {wall(rows)}
      <div className="py-[1cqh]">
        <p className="mb-5 text-[1.75rem] leading-none">
          <ChaletText>your word of the year is</ChaletText>
        </p>
        <Fit effect="neon" color="white" animate={animate}>
          {text}
        </Fit>
        <p className="mt-6 text-lg leading-snug font-medium text-balance">
          You said it {times} times. Everyone else, combined, managed {others}. Are you okay?
        </p>
      </div>
      {wall(last)}
    </Screen>
  );
}

/** Nib writes it, so it's in Nib's voice: lowercase, dry, and a bit too specific. */
export function Roast({ animate }: ScreenProps) {
  return (
    <Screen>
      <Nib className="absolute top-0 right-[7cqw] h-[33cqh] text-pink" />
      <div className="flex h-[25cqh] shrink-0 flex-col justify-end">
        <p className="text-[1.75rem] leading-none">
          <ChaletText>nib read</ChaletText>
          <br />
          <ChaletText>everything.</ChaletText>
        </p>
      </div>
      <div className="flex flex-1 flex-col justify-center gap-[0.5em] text-pretty text-[min(7.8cqw,3.85cqh)] leading-none">
        <p>
          <ChaletText>{`${member.name}. you named a file final-final-3 and then asked the room if it was done.`}</ChaletText>
        </p>
        <div className="py-[0.35em]">
          <Fit effect="glitch" color="white" settings={{ edge: "pink", back: "purple" }} animate={animate} max="15cqh">
            no.
          </Fit>
        </div>
        <p>
          <ChaletText>you’ve redesigned your portfolio four times and shipped it zero. your strongest work this year was a reply.</ChaletText>
        </p>
      </div>
      <p className="text-lg leading-snug font-medium text-pink">
        still rating you {member.gay}% gay. it’s the only score you’ve improved.
      </p>
    </Screen>
  );
}
