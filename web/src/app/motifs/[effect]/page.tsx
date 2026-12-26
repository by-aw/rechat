import { Suspense } from "react";
import Form from "next/form";
import Link from "next/link";
import { notFound } from "next/navigation";
import { glassLine } from "@/glass/glass-text";
import { drawable, outline } from "@/text/outline";
import { demos, readText } from "../demos";
import { Speed } from "../speed";
import { Playground } from "./playground";

type Props = PageProps<"/motifs/[effect]">;

export const generateStaticParams = () => demos.map((effect) => ({ effect }));

/** One effect on its own, with a panel for its settings. For development only. */
export default function EffectPage(props: Props) {
  if (process.env.NODE_ENV === "production") notFound();

  return (
    <main className="flex w-full flex-col gap-10 overflow-x-clip p-6 pb-24 sm:p-10 sm:pb-24">
      <Suspense>
        <Demonstration {...props} />
      </Suspense>
      <Speed />
    </main>
  );
}

async function Demonstration({ params, searchParams }: Props) {
  const { effect } = await params;
  const demo = demos.find((name) => name === effect);
  if (!demo) notFound();

  const text = await readText(searchParams);
  const words = demo === "glass" ? [glassLine(text)] : text.split(/\s+/).map(drawable);
  const outlines = words.filter(Boolean).map(outline);

  return (
    <>
      <header className="flex flex-col gap-6 lg:pr-84">
        <nav className="flex flex-wrap gap-x-5 gap-y-2">
          <Link href={{ pathname: "/motifs", query: { text } }} className="opacity-60">
            All motifs
          </Link>
          {demos.map((name) => (
            <Link
              key={name}
              href={{ pathname: `/motifs/${name}`, query: { text } }}
              aria-current={name === demo ? "page" : undefined}
              className="opacity-60 aria-[current]:underline aria-[current]:underline-offset-4 aria-[current]:opacity-100"
            >
              {name}
            </Link>
          ))}
        </nav>
        <Form action={`/motifs/${demo}`} className="flex flex-wrap items-center gap-3">
          <input
            key={text}
            name="text"
            defaultValue={text}
            maxLength={60}
            aria-label="Text to try"
            className="rounded-md border border-white/30 bg-transparent px-3 py-1.5"
          />
          <button className="rounded-md bg-white px-3 py-1.5 text-black">Try it</button>
        </Form>
      </header>
      {outlines.length ? <Playground key={demo} demo={demo} outlines={outlines} /> : <p>Chalet can’t draw any of those characters.</p>}
    </>
  );
}
