import Link from "next/link";
import { notFound } from "next/navigation";
import { paths, titles, type Path } from "@/mocks";
import { Guess } from "@/mocks/guess";
import { question } from "@/mocks/sample";
import { Progress } from "./progress";

/** Every mock screen side by side, at 375 x 812. For development only. */
export default function MocksPage() {
  if (process.env.NODE_ENV === "production") notFound();

  return (
    <main className="flex flex-col gap-16 p-6 sm:p-10">
      <header className="flex max-w-xl flex-col gap-3">
        <h1 className="text-3xl font-bold tracking-tight">Wrapped mocks</h1>
        <p>The posts and numbers are made up, except in The room, which has real members and posts. Open a screen to tap through from there, with the effects moving.</p>
        <Link href="/mocks/canvas" className="self-start underline underline-offset-4">
          See them on a canvas
        </Link>
        <Link href="/mocks/sound" className="self-start underline underline-offset-4">
          Listen to the tracks and sound effects
        </Link>
        <Link href="/mocks/music" className="self-start underline underline-offset-4">
          Play the music sequence, in the style of the real screens
        </Link>
      </header>

      {(Object.keys(paths) as Path[]).map((path) => (
        <section key={path} className="flex flex-col gap-6">
          <h2 className="text-xl font-bold tracking-tight">{titles[path]}</h2>
          <ul className="flex flex-wrap gap-x-8 gap-y-12">
            {paths[path].map(({ id, name, Component }, i) => (
              <Frame key={id} name={name} href={`/mocks/${path}#${id}`}>
                <Progress index={i} count={paths[path].length} />
                <Component animate={false} />
              </Frame>
            ))}
          </ul>
        </section>
      ))}

      <section className="flex flex-col gap-6">
        <h2 className="text-xl font-bold tracking-tight">Guess the clock, answered</h2>
        <ul className="flex flex-wrap gap-x-8 gap-y-12">
          <Frame name="Right">
            <Guess animate={false} picked={question.answer} />
          </Frame>
          <Frame name="Wrong">
            <Guess animate={false} picked={question.options[2]} />
          </Frame>
        </ul>
      </section>
    </main>
  );
}

function Frame({ name, href, children }: { name: string; href?: string; children: React.ReactNode }) {
  return (
    <li className="flex flex-col gap-3">
      {href ? (
        <Link href={href} className="self-start underline underline-offset-4">
          {name}
        </Link>
      ) : (
        <p>{name}</p>
      )}
      <div className="@container-size relative h-[812px] w-[375px] overflow-hidden outline outline-white/20">{children}</div>
    </li>
  );
}
