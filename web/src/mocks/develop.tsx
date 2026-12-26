import type { ReactNode } from "react";
import { glassLine } from "@/glass/glass-text";
import { CAP_HEIGHT } from "@/text/metrics";
import { ChaletText } from "@/text/chalet-text";
import { TIGHT, outline } from "@/text/outline";
import { Exposure, Menu, Pad, Tuner } from "./develop-ideas";
import type { Stat } from "./develop-parts";
import { Plate } from "./develop-plate";
import { Gel, Walls, type Placed } from "./develop-print";
import { shuffle } from "./develop-static";
import { Nib, Screen } from "./parts";
import { member } from "./sample";

/** The stat's shape in Chalet, for the plate to draw. */
const shape = (text: string) => {
  const { d, width } = outline(glassLine(text), TIGHT);
  return { d, width };
};

/**
 * The first try: three stats, each hidden under a layer of bars. A slider changes one of the layer's blend values:
 * where it is, how see-through, or its mode. The other ideas are below.
 */
export function Develop() {
  const stats = [
    { label: "Times you got clocked", value: String(member.clocks), size: 0.5, control: "shift", color: "atelier", seed: 3 },
    { label: "Your word", value: member.word.text, size: 0.78, control: "mix", color: "cyan", seed: 7 },
    { label: "Your duo", value: member.duo.name, size: 0.82, control: "mode", color: "green", seed: 12 },
  ] as const;

  return (
    <Screen className="gap-5">
      <div>
        <h2 className="text-[2.5rem] leading-[0.95]">
          <ChaletText>develop your year</ChaletText>
        </h2>
        <p className="mt-3 text-lg leading-snug font-medium text-balance">Each one is under a layer. Change how it blends to see it.</p>
      </div>
      {stats.map((stat) => (
        <Plate key={stat.label} {...stat} shape={shape(stat.value)} />
      ))}
    </Screen>
  );
}

/** The same three stats under static, for the ideas with one control. Each has its own key, or its own strength. */
const hidden = (keys: [Stat["key"], Stat["key"], Stat["key"]]): Stat[] => [
  { label: "Times you got clocked", value: String(member.clocks), shape: shape(String(member.clocks)), size: 0.5, color: "atelier", key: keys[0], seed: 3, strength: 0.02 },
  { label: "Your word", value: member.word.text, shape: shape(member.word.text), size: 0.78, color: "cyan", key: keys[1], seed: 7, strength: 0.006 },
  { label: "Your duo", value: member.duo.name, shape: shape(member.duo.name), size: 0.82, color: "green", key: keys[2], seed: 12, strength: 0.002 },
];
const keyed = hidden(["multiply", "screen", "difference"]);
const latent = hidden(["latent", "latent", "latent"]);

function Idea({ children, line }: { children: ReactNode; line: string }) {
  return (
    <Screen className="gap-5">
      <div>
        <h2 className="text-[2.5rem] leading-[0.95]">
          <ChaletText>develop your year</ChaletText>
        </h2>
        <p className="mt-3 text-lg leading-snug font-medium text-balance">{line}</p>
      </div>
      {children}
    </Screen>
  );
}

export const DevelopTuner = () => (
  <Idea line="Each one is under a layer. Mix the blend modes until it clears.">
    <Tuner stats={keyed} />
  </Idea>
);

export const DevelopMenu = () => (
  <Idea line="Each one is under a layer. Find the blend mode that clears it.">
    <Menu stats={keyed} />
  </Idea>
);

export const DevelopPad = () => (
  <Idea line="Each one is under a layer. Mix three blend modes to clear them.">
    <Pad stats={keyed} />
  </Idea>
);

export const DevelopExposure = () => (
  <Idea line="It’s all here already, too faint to see. Stack the layer on itself.">
    <Exposure stats={latent} />
  </Idea>
);

/** The printed card, in its own units. It's stretched to fit, which a phone's shape barely changes. */
const CARD = { width: 350, height: 510 };
/** What's printed over the stats. Made up, like everyone in the mocks but Mason. */
const decoys = ["bexley", "tomato girl", "leading", "999", "greg", "tracking", "108", "serif", "frame 4827", "light mode", "auto layout", "66"];

function printed() {
  const random = shuffle(21);
  const row = CARD.height / keyed.length;
  const stats = keyed.map(({ label, value, shape: word, size }, i) => {
    const scale = Math.min((CARD.width * size * 1.05) / word.width, (row * 0.42) / CAP_HEIGHT);
    return { label, value, top: i * row, at: { shape: word, scale, x: (CARD.width - word.width * scale) / 2, y: i * row + row * 0.36 } };
  });
  // Over each stat, a pile of words its own size, and smaller ones between.
  const clutter: Placed[] = stats.flatMap(({ at }, i) =>
    Array.from({ length: 12 }, (_, n) => {
      const word = shape(decoys[(i * 5 + n * 7) % decoys.length]);
      const scale = at.scale * (n < 7 ? 0.8 + random() * 0.4 : 0.45 + random() * 0.3);
      return {
        shape: word,
        scale,
        x: (CARD.width - word.width * scale) / 2 + (random() - 0.5) * CARD.width * 0.5,
        y: at.y + (random() - 0.5) * row * 0.5,
        turn: (random() - 0.5) * 14,
      };
    }),
  );
  return { stats, clutter };
}

export const DevelopGel = () => (
  <Idea line="It’s printed under the pink. Drag the gel over it.">
    <Gel {...CARD} {...printed()}>
      <Nib className="w-full" />
    </Gel>
  </Idea>
);

export const DevelopWalls = () => (
  <Idea line="Two of them are printed over each other. Tint the sheet to pull them apart.">
    <Walls walls={[{ ...keyed[2] }, { ...keyed[1], color: "atelier" }]} />
  </Idea>
);
