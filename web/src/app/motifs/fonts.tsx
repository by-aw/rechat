import { CAP_HEIGHT, FONT_SIZE } from "@/text/metrics";
import { outline } from "@/text/outline";

const weights = ["font-light", "font-normal", "font-medium", "font-bold", "font-extrabold"];
const pangram = "Pack my box with five dozen liquor jugs 0123456789";

/** The fonts, with the class that sets each one. */
export function Fonts() {
  const chalet = outline("Atelier Wrapped");
  const tail = FONT_SIZE * 0.25;

  return (
    <section id="fonts" className="flex scroll-mt-6 flex-col gap-8">
      <h2 className="text-lg font-medium">Fonts</h2>

      <div className="flex flex-col gap-3">
        <Name name="Chalet" use="Headlines. Drawn as shapes, so the font itself isn’t sent" />
        <svg
          role="img"
          aria-label="Atelier Wrapped"
          viewBox={`0 0 ${chalet.width.toFixed(1)} ${(CAP_HEIGHT + tail).toFixed(1)}`}
          className="w-full max-w-xl fill-current"
        >
          <path d={chalet.d} />
        </svg>
      </div>

      <div className="flex flex-col gap-3">
        <Name name="Google Sans Flex" use="Everything else" code="font-sans" />
        <p className="text-6xl font-bold tracking-tight">Your year in atelier</p>
        <p className="font-round text-6xl font-bold tracking-tight">Your year in atelier</p>
        <p className="text-sm opacity-60">
          The second one is round, with <code>font-round</code>
        </p>
        <Weights more={["font-black"]} />
        <p>{pangram}</p>
      </div>

      <div className="flex flex-col gap-3 font-mono">
        <Name name="Google Sans Code" use="Numbers, times and small labels" code="font-mono" />
        <p className="text-5xl tracking-tight">11:11 PM</p>
        <Weights />
        <p>{pangram}</p>
      </div>
    </section>
  );
}

function Name({ name, use, code }: { name: string; use: string; code?: string }) {
  return (
    <p className="font-sans text-sm">
      {name} <span className="opacity-60">· {use}</span>
      {code && <code className="ml-2 opacity-60">{code}</code>}
    </p>
  );
}

function Weights({ more = [] }: { more?: string[] }) {
  return (
    <p className="flex flex-wrap gap-x-5 gap-y-1 text-xl">
      {[...weights, ...more].map((weight) => (
        <span key={weight} className={weight}>
          {weight.replace("font-", "")}
        </span>
      ))}
    </p>
  );
}
