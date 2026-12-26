import { ChaletText } from "@/text/chalet-text";
import { EffectText } from "@/text/effect-text";
import { Fit, Screen, Stack, type ScreenProps } from "./parts";
import { member } from "./sample";

/** The number runs down the page, with the sentence threaded through it. */
export function Clocks({ animate }: ScreenProps) {
  const digits = [...String(member.clocks)];
  // The last line goes with the last digit, however many there are.
  const after = "times. Nobody asked you to be this correct.";
  return (
    <Screen className="justify-between !pt-[calc(env(safe-area-inset-top)+4.5rem)]">
      <p className="sr-only">
        You got clocked {member.clocks} {after}
      </p>
      {digits.map((digit, i) => (
        <div key={i} aria-hidden className={`flex items-end justify-between gap-6 ${i % 2 ? "flex-row-reverse" : ""}`}>
          <div className="shrink-0 pl-2 text-[33cqh] leading-[0]">
            <EffectText effect="glitch" animate={animate}>
              {digit}
            </EffectText>
          </div>
          <p className={`text-[2rem] leading-none text-balance ${i % 2 ? "" : "text-right"}`}>{(i === 0 || i === digits.length - 1) && <ChaletText>{i ? after : "you got clocked"}</ChaletText>}</p>
        </div>
      ))}
    </Screen>
  );
}

export function TopClock({ animate }: ScreenProps) {
  const { start, end, clocks, to, asked, by } = member.top;
  return (
    <Screen className="justify-between bg-maroon">
      <p className="text-lg leading-snug font-medium">
        {to} asked, “{asked}?” and you, calmly, said:
      </p>
      <blockquote>
        <p className="mb-[0.35em] text-[min(13cqw,7cqh)] leading-[0.92]">
          <ChaletText>{start}</ChaletText>
        </p>
        <Stack effect="frayed" animate={animate} max="18cqh" gap="2.2cqh">
          {end}
        </Stack>
      </blockquote>
      <div className="flex items-end gap-4">
        <p className="font-mono text-[5.5rem] leading-[0.75] font-light tracking-tighter text-yellow">{clocks}</p>
        <p className="leading-snug font-medium">
          clocks, your most ever. Thank {by.slice(0, 3).join(", ")} and {clocks - 3} more.
        </p>
      </div>
    </Screen>
  );
}

/** The more clocks a post got, the bigger it's set. */
export function AlsoAte({ animate }: ScreenProps) {
  const most = member.more[0].clocks;
  return (
    <Screen className="justify-between">
      <Fit effect="hollow" animate={animate}>
        these ate
      </Fit>
      <ol className="flex flex-1 flex-col justify-evenly pt-[3cqh]">
        {member.more.map(({ clocks, text }) => (
          <li key={text} className="grid grid-cols-[3.25rem_1fr] items-baseline">
            <span className="font-mono text-2xl text-pink">
              {clocks}
              <span className="sr-only"> clocks</span>
            </span>
            <span
              className="leading-[0.96] text-balance"
              style={{ fontSize: `min(${(11.5 * (clocks / most) ** 0.75).toFixed(2)}cqw, ${(5.6 * (clocks / most) ** 0.75).toFixed(2)}cqh)` }}
            >
              <ChaletText>{text}</ChaletText>
            </span>
          </li>
        ))}
      </ol>
      <p className="text-lg leading-snug font-medium text-balance">The bigger the type, the harder they clocked it.</p>
    </Screen>
  );
}
