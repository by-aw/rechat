import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { WHO } from "../fm/real";
import { avatars } from "../room-data";
import { sample, type Person, type YouData } from "./sample";

type Saved<T> = Omit<T, "face"> & { id: string };
type Buddy = NonNullable<YouData["buddy"]>;
type Entry = Pick<YouData, "streak" | "active" | "roast"> & {
  name: string;
  buddy: (Saved<Omit<Buddy, "others">> & { others: Saved<Person>[] }) | null;
  pings: { sent: Saved<YouData["pings"]["sent"][number]>[]; got: Saved<YouData["pings"]["got"][number]>[] };
};

const file = (name: string) => join(process.cwd(), "../data", name);
const read = <T,>(name: string): T => JSON.parse(readFileSync(file(name), "utf8"));

/**
 * The same member as on the music screens, read from `data/` while developing, so no one's numbers are in the code.
 * Without the files from lastfm.py and people.py it's the sample.
 */
export function real(): YouData {
  if (!["people.json", "lastfm_names.json"].every((name) => existsSync(file(name)))) return sample;
  const names = read<Record<string, { lastfm: string }[]>>("lastfm_names.json");
  const me = Object.keys(names).find((id) => names[id][0]?.lastfm === WHO);
  const { first, last, people } = read<{ first: string; last: string; people: Record<string, Entry> }>("people.json");
  const entry = me && people[me];
  if (!entry) return sample;

  const saved = avatars();
  const face = (id: string) => (Object.hasOwn(saved, id) ? `/mocks/avatars/${id}` : null);
  const faced = <T extends { id: string }>({ id, ...rest }: T) => ({ ...rest, face: face(id) });
  const { name, buddy, pings, streak, active, roast } = entry;
  return {
    you: { name, face: face(me) },
    buddy: buddy && { ...faced(buddy), others: buddy.others.map(faced) },
    pings: { sent: pings.sent.map(faced), got: pings.got.map(faced) },
    streak,
    active,
    first,
    last,
    roast,
  };
}
