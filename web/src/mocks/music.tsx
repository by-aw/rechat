import { ChaletText } from "@/text/chalet-text";
import { Fit, Screen, type ScreenProps } from "./parts";
import { member } from "./sample";

const count = (n: number) => n.toLocaleString("en-US");

/** The page is the chart: your plays fill its height, and everyone else's are to scale beside them. */
export function Carried({ animate }: ScreenProps) {
  const { name, plays, others } = member.artist;
  return (
    <Screen className="!p-0">
      <div className="absolute inset-y-0 left-0 w-[68cqw] bg-purple" />
      <div className="absolute right-0 bottom-0 w-[32cqw] bg-sky" style={{ height: `${((others / plays) * 100).toFixed(1)}%` }} />

      <div className="relative flex flex-1 flex-col justify-between px-5 pt-[calc(env(safe-area-inset-top)+3rem)] pb-6">
        <p className="w-[58cqw] text-[2.25rem] leading-[0.95]">
          <ChaletText>you carried this diva on your back</ChaletText>
        </p>
        <Fit effect="neon" color="white" animate={animate}>
          {name}
        </Fit>
        <div className="w-[56cqw]">
          <p className="font-mono text-[min(19cqw,10cqh)] leading-none font-light tracking-[-0.08em]">{count(plays)}</p>
          <p className="mt-2 text-lg leading-snug font-medium">plays from you. At this point, send an invoice.</p>
        </div>
      </div>
      <div className="absolute right-0 w-[32cqw] px-3 pb-3" style={{ bottom: `${((others / plays) * 100).toFixed(1)}%` }}>
        <p className="font-mono text-3xl tracking-tight text-sky">{others}</p>
        <p className="leading-snug font-medium">from all of atelier</p>
      </div>
    </Screen>
  );
}

/** Yours on the left, theirs on the right, and the ones you share right across. */
export function Twin({ animate }: ScreenProps) {
  const { name, match, artists } = member.twin;
  const sides = {
    both: "text-center text-[min(12cqw,6.4cqh)] text-yellow",
    you: "text-left text-[1.6rem]",
    them: "text-right text-[1.6rem]",
  };
  return (
    <Screen className="justify-between">
      <div className="flex items-end justify-between gap-4">
        <p className="text-[2rem] leading-[0.95] text-balance">
          <ChaletText>you share one pair of ears with</ChaletText>
        </p>
        <p className="font-mono text-5xl leading-none font-light tracking-tighter text-yellow">{match}%</p>
      </div>
      <div className="pt-[3cqh]">
        <Fit effect="frayed" color="sky" settings={{ edge: "magenta" }} animate={animate} max="19cqh">
          {name}
        </Fit>
      </div>
      <div>
        <p className="flex justify-between border-b border-white/30 pb-2 font-medium" aria-hidden>
          <span>Only you</span>
          <span className="text-yellow">Both</span>
          <span>Only {name}</span>
        </p>
        <ul className="flex flex-col gap-[1.1cqh] pt-[2cqh]">
          {artists.map(([artist, whose]) => (
            <li key={artist} className={`leading-none ${sides[whose]}`}>
              <ChaletText>{artist}</ChaletText>
            </li>
          ))}
        </ul>
      </div>
      <p className="text-lg leading-snug font-medium text-balance">Pass the aux to either one. Same damage.</p>
    </Screen>
  );
}
