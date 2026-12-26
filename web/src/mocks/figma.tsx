import type { CSSProperties } from "react";
import { shapes } from "@/glass/shapes";
import { Cursor } from "./figma-cursor";
import { Cursors, Note, OutlineWord, Swipe, TopBar, type Spot } from "./figma-parts";
import { Selection } from "./figma-selection";
import { VectorEdit } from "./figma-vector";
import styles from "./figma.module.css";
import { Chalet, Screen, type ScreenProps } from "./parts";
import { room } from "./room-data";
import { server } from "./sample";

/** The names in Mason's Figma mock, for when there's no data/ to read real ones from. */
const stand = ["Luca", "bofus", "Wump", "calia", "avery", "IGDS", "drex", "Farouk", "suka", "st3lla", "kirdero", "marzipan"];

/** Who's in the file: real members while developing, as in The room. By username, as display names run long. */
function crowd(): { id?: string; name: string }[] {
  const { people } = room();
  return people.length >= stand.length ? people.map(({ id, username }) => ({ id, name: username })) : stand.map((name) => ({ name }));
}

/** Where the cursors are once everyone's in. The first three are the ones who were there first, and where they were. */
const places: Omit<Spot, "name">[] = [
  { x: 45, y: 17, color: "atelier" },
  { x: 37, y: 21, color: "sky" },
  { x: 49, y: 28, color: "yellow" },
  { x: 10, y: 3, color: "cyan" },
  { x: 60, y: 3, color: "cyan" },
  { x: 84, y: 7, color: "sky" },
  { x: 86, y: 20, color: "atelier" },
  { x: 76, y: 36, color: "atelier" },
  { x: 14, y: 46, color: "yellow" },
  { x: 5, y: 56, color: "cyan" },
  { x: 62, y: 72, color: "atelier" },
  { x: 78, y: 84, color: "sky" },
];
const chats: Spot[] = [
  { name: "", x: 3, y: 30, color: "yellow", chat: "BYEEEE" },
  { name: "", x: 38, y: 50, color: "sky", chat: "member order is random" },
  { name: "", x: 8, y: 70, color: "atelier", chat: "No shade" },
];

/**
 * The cover as a Figma file: atelier's logo in outline mode, open for editing. Drag its points to bend it, while two
 * other people's cursors do the same.
 */
export function FigmaCover({ animate }: ScreenProps) {
  const [one, two] = crowd();
  const { d, width, height } = shapes.nibs;
  return (
    <Screen>
      <div className="flex min-h-0 flex-1 items-center justify-center">
        <VectorEdit
          d={d}
          width={width}
          height={height}
          animate={animate}
          ghosts={[
            { name: one.name, color: "sky" },
            { name: two.name, color: "yellow" },
          ]}
          className="w-[min(76cqw,40cqh)]"
        />
      </div>
      <h1 className="mt-[5cqh] self-center">
        <span className="sr-only">Rechat: atelier, 2026</span>
        <Selection label="rechat" className="px-1 pt-3 pb-1">
          <OutlineWord width={78} className="text-sky">
            rechat
          </OutlineWord>
        </Selection>
      </h1>
      <Note className="mt-[7cqh] w-[74cqw]">dive into your and the community’s stats for 2026</Note>
      <Swipe />
    </Screen>
  );
}

/** How many avatars fit in the bar before the count. */
const SHOWN = 6;

/** The file filling up: the first three are there, then everyone else's cursors fly in around them, some chatting. */
export function FigmaCursors({ animate }: ScreenProps) {
  const people = crowd();
  return (
    <Screen>
      <TopBar people={people.slice(0, SHOWN)} more={server.members - SHOWN} animate={animate} first={2} />
      <p className="sr-only">Atelier started with a few people. Then a lot more showed up.</p>
      <div className="relative -mx-5 min-h-0 flex-1">
        <Cursors animate={animate} first={3} spots={[...places.map((place, i) => ({ ...place, name: people[i].name })), ...chats]} />
      </div>
    </Screen>
  );
}

/** When each thing happens on the last screen, in milliseconds. */
const beats = { card: 300, drop: 1400, reach: 1500, click: 2450, keys: [2850, 3150, 3450], label: 3950, swipe: 4400 };
const at = (delay: number, more?: Record<string, string>) => ({ "--delay": `${delay}ms`, ...more }) as CSSProperties;

/**
 * Everyone's still here. One cursor drags the card in from the side and lets go, then another clicks in the middle and
 * types the count, which is left selected like a layer.
 */
export function FigmaCount({ animate }: ScreenProps) {
  const people = crowd();
  const move = (name: keyof typeof styles) => (animate ? styles[name] : "");
  // The two who do the work come out of the crowd, so nobody's on screen twice.
  const [dragger, typist] = [1, 2].map((i) => ({ ...places[i], name: people[i].name }));
  const rest = places.map((place, i) => ({ ...place, name: people[i].name })).filter((_, i) => i !== 1 && i !== 2);
  const digits = [...String(server.members)];
  return (
    <Screen>
      <TopBar people={people.slice(0, SHOWN)} more={server.members - SHOWN} />
      <div className="relative -mx-5 flex min-h-0 flex-1 flex-col">
        <Cursors animate={animate} spots={rest} />

        <div className={`relative z-10 mt-[9%] ml-[12%] w-[74%] ${move("drag")}`} style={at(beats.card, { "--fx": "-100cqw", "--fy": "6cqh" })}>
          <Note title="that’s a lot of cursors.">{`since atelier started earlier this year, we’ve averaged around ${server.perWeek} new members per week.`}</Note>
          {/* Holds the card by its corner on the way in, then lets go and moves off. */}
          <div className={`absolute top-[104%] left-[92%] ${move("drag")}`} style={at(beats.drop, { "--fx": "-12cqw", "--fy": "-11cqh", "--move": "700ms" })}>
            <Cursor name={dragger.name} color={dragger.color!} />
          </div>
        </div>

        <div className="relative z-10 flex flex-1 flex-col items-center justify-center gap-[7cqh]">
          <p className="sr-only">{server.members} total members</p>
          <div aria-hidden className={move("appear")} style={at(beats.click)}>
            <Selection label="members" className="flex min-w-[20cqw] justify-center bg-black px-[8cqw] py-[3cqh]">
              {digits.map((digit, i) => (
                <span key={i} className={`block overflow-hidden ${move("type")}`} style={at(beats.keys[i] ?? beats.keys[beats.keys.length - 1])}>
                  <Chalet size="26cqw">{digit}</Chalet>
                </span>
              ))}
              {animate && <span className={`ml-1 w-px self-stretch bg-sky ${styles.caret}`} />}
            </Selection>
          </div>
          <p aria-hidden className={`font-mono text-sm font-light ${move("late")}`} style={at(beats.label)}>
            total members
          </p>
          {/* Comes over from the crowd to click, and stays beside what it typed. */}
          <div className={`absolute top-[52%] left-[72%] ${move("drag")}`} style={at(beats.reach, { "--fx": "-22cqw", "--fy": "-20cqh", "--move": "850ms" })}>
            <Cursor name={typist.name} color={typist.color!} />
          </div>
        </div>
      </div>
      <Swipe late={animate ? beats.swipe : undefined} />
    </Screen>
  );
}
