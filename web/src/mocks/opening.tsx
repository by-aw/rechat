import { GlassText } from "@/glass/glass-text";
import { ChaletText } from "@/text/chalet-text";
import { Slab } from "./advance";
import { Fit, Screen, Wheel, type ScreenProps } from "./parts";
import { Reaction } from "./reaction";
import { member } from "./sample";

/** Where the two halves of "wrapped" go, in hundredths of the screen's width. */
const halves = [
  { text: "wrap", size: 41.4, baseline: 0 },
  { text: "ped", size: 50, baseline: 39.7 },
];
/** One wheel of glass over both halves: its middle, from the left and down from the first baseline. */
const glass = { x: 60, y: 8, width: 62 };

export function SignIn({ animate }: ScreenProps) {
  return (
    <Screen className="bg-atelier text-black">
      <h1 className="text-[2.75rem] leading-[0.95]">
        <span className="sr-only">Atelier Wrapped, 2026</span>
        <span aria-hidden>
          <ChaletText>atelier, 2026</ChaletText>
        </span>
      </h1>
      <div aria-hidden className="flex flex-1 flex-col justify-center gap-[5cqw] leading-[0] whitespace-nowrap">
        {halves.map(({ text, size, baseline }) => (
          <div key={text} style={{ fontSize: `${size}cqw` }}>
            <GlassText
              animate={animate}
              settings={{ x: glass.x / size, y: (baseline - glass.y) / size, size: glass.width / size }}
            >
              {text}
            </GlassText>
          </div>
        ))}
      </div>
      <p className="pb-7 text-[1.9rem] leading-none">
        <ChaletText>you posted.</ChaletText>
        <br />
        <ChaletText>they clocked.</ChaletText>
        <br />
        <ChaletText>we kept every receipt.</ChaletText>
      </p>
      <Slab dark>
        <ChaletText>sign in with discord</ChaletText>
      </Slab>
    </Screen>
  );
}

/** The contents of the issue, set like the lines on a magazine cover. */
export function Cover({ animate }: ScreenProps) {
  return (
    <Screen>
      <Wheel className="absolute -right-[46cqw] -bottom-[34cqw] w-[150cqw] rotate-12 text-purple" />
      <div className="relative flex flex-1 flex-col">
        <Fit effect="neon" animate={animate} max="22cqh">
          {member.name}
        </Fit>
        <p className="mt-5 text-lg leading-snug font-medium text-balance">The 2026 issue. It’s all about you, as usual.</p>

        <ul className="flex flex-1 flex-col justify-between pt-[5cqh]">
          <li className="text-[min(2.5rem,10.6cqw)] leading-[0.95] text-yellow">
            <span className="sr-only">{member.clocks} clocks</span>
            <span aria-hidden className="flex flex-wrap items-center gap-x-[0.3em] gap-y-2">
              <Reaction count={member.clocks} animate={animate} />
              <span>
                <ChaletText>clocks</ChaletText>
              </span>
            </span>
          </li>
          <li className="w-[62cqw] self-end text-right text-[1.75rem] leading-none">
            <ChaletText>{`you and ${member.duo.name}: just get a room`}</ChaletText>
          </li>
          <li className="w-[66cqw] text-[1.75rem] leading-none">
            <ChaletText>{`“${member.word.text}” and other cries for help`}</ChaletText>
          </li>
          <li className="w-[70cqw] self-end text-right text-[2.25rem] leading-none text-sky">
            <ChaletText>nib has notes</ChaletText>
          </li>
        </ul>
      </div>
    </Screen>
  );
}
