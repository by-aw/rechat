import { ChaletText } from "@/text/chalet-text";
import { Slab } from "./advance";
import { Fit, GlassSpine, Screen, Wheel, type ScreenProps } from "./parts";
import { lurker, member } from "./sample";

/** The card to save and share, so it has to make sense without the rest. */
export function Share({ animate }: ScreenProps) {
  const credits = [
    ["Clocked", `${member.clocks} times`],
    ["Duo", member.duo.name],
    ["Word", member.word.text],
    ["Carried", member.artist.name],
    ["Gay", `${member.gay}%`],
  ];
  return (
    <Screen>
      <Wheel className="absolute -right-[52cqw] -bottom-[12cqw] w-[120cqw] rotate-12 text-purple" />
      <Fit effect="neon" color="white" animate={animate} max="22cqh">
        {member.name}
      </Fit>
      <p className="relative mt-6 text-[2.1rem] leading-[0.95] text-balance">
        <ChaletText>did atelier in 2026, and atelier is still recovering</ChaletText>
      </p>
      <dl className="relative flex flex-1 flex-col justify-evenly py-[2cqh]">
        {credits.map(([label, value]) => (
          <div key={label} className="grid grid-cols-[5.5rem_1fr] items-baseline">
            <dt className="font-medium text-pink">{label}</dt>
            <dd className="text-[min(10cqw,5.4cqh)] leading-none">
              <ChaletText>{value}</ChaletText>
            </dd>
          </div>
        ))}
      </dl>
      <Slab>
        <ChaletText>save your card</ChaletText>
      </Slab>
    </Screen>
  );
}

/** For members who hardly posted. They get the server's top clocks and the game after this. */
export function Quiet({ animate }: ScreenProps) {
  return (
    <Screen>
      <GlassSpine length={66} animate={animate} settings={{ x: 0.3, size: 1.1, color: "silver" }}>
        lurker
      </GlassSpine>
      <div className="flex w-[47cqw] flex-1 flex-col justify-between pb-8">
        <p className="text-[2.5rem] leading-[0.95]">
          <ChaletText>{`you posted ${lurker.posts} times. chic.`}</ChaletText>
        </p>
        <p className="text-lg leading-snug font-medium text-pretty">
          You read everything, said nothing and left one “lol” in {lurker.month}. So you know exactly who posted what. Prove it.
        </p>
      </div>
      <Slab>
        <ChaletText>play guess the clock</ChaletText>
      </Slab>
    </Screen>
  );
}
