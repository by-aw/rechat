import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { GlassText } from "@/glass/glass-text";
import { motifs } from "@/motifs";
import { EffectText } from "@/text/effect-text";
import { colors, effects } from "@/text/effects";
import { Compare } from "./compare";
import { readText, type TextParams } from "./demos";
import { Fonts } from "./fonts";
import { GoToSection, Speed } from "./speed";

type Props = { searchParams: TextParams };

/** The palette, the text effects, and the originals next to their coded versions. For development only. */
export default function MotifsPage({ searchParams }: Props) {
  if (process.env.NODE_ENV === "production") notFound();

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-16 overflow-x-clip p-6 sm:p-10">
      <h1 className="text-2xl font-medium">Motifs</h1>
      <Speed />

      <section className="flex flex-col gap-4">
        <h2 className="text-lg font-medium">Colors</h2>
        <ul className="grid grid-cols-3 gap-3 sm:grid-cols-5">
          {colors.map((color) => (
            <li key={color} className="flex flex-col gap-2 text-sm">
              <div className="h-16 rounded-md border border-white/20" style={{ background: `var(--color-${color})` }} />
              {color}
            </li>
          ))}
          <li className="flex flex-col gap-2 text-sm">
            <div className="h-16 rounded-md border border-white/20" style={{ background: "var(--gradient-sheen) border-box" }} />
            sheen (used at 2%)
          </li>
        </ul>
      </section>

      <Fonts />

      <Suspense>
        <Effects searchParams={searchParams} />
      </Suspense>

      {motifs.map(({ name, png, width, height, Component }) => (
        <Compare key={name} name={name} png={png} width={width} height={height}>
          <Component />
        </Compare>
      ))}
    </main>
  );
}

async function Effects({ searchParams }: Props) {
  const word = await readText(searchParams);
  const name = (effect: string) => (
    <Link href={{ pathname: `/motifs/${effect}`, query: { text: word } }} className="self-start text-sm underline underline-offset-4">
      {effect}
    </Link>
  );

  return (
    <section className="flex flex-col gap-8">
      <GoToSection />
      <form className="flex flex-wrap items-center gap-3">
        <h2 className="text-lg font-medium">Text effects</h2>
        <input
          name="text"
          defaultValue={word}
          maxLength={60}
          aria-label="Text to try"
          className="rounded-md border border-white/30 bg-transparent px-3 py-1.5"
        />
        <button className="rounded-md bg-white px-3 py-1.5 text-black">Try it</button>
      </form>
      {effects.map((effect) => (
        <div key={effect} id={effect} className="flex scroll-mt-6 flex-col gap-5">
          {name(effect)}
          <EffectText effect={effect} animate className="text-[18vw] sm:text-[120px]">
            {word}
          </EffectText>
          <EffectText effect={effect} className="text-[40px]">
            {word}
          </EffectText>
        </div>
      ))}
      <div id="glass" className="flex scroll-mt-6 flex-col gap-5">
        {name("glass")}
        <GlassText animate className="py-[12vw] text-[28vw] leading-[0] sm:py-24 sm:text-[280px]">
          {word}
        </GlassText>
      </div>
    </section>
  );
}
