import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

// Real people and real posts, so they're read from data/ while developing and never copied into the site.
const data = join(/* turbopackIgnore: true */ process.cwd(), "../data");

/** Clocked posts to try, by ID. The text stays in data/clocks.jsonl. */
const picks = [
  "1568663789438640251",
  "1547671439677857792",
  "1494477859375550605",
  "1546260294521720954",
  "1569064028918259733",
  "1551897961737355346",
  "1503017871146614794",
  "1560243033092522046",
  "1571104355657056269",
  "1577108870407651616",
  "1548393977189765131",
  "1567553802230567133",
];

export type Person = { id: string; username: string };
export type Quote = { author: Person; text: string; clocks: number };

type Avatars = Record<string, { username: string; file: string }>;
type Post = { id: string; author_id?: string; content?: string; clocks?: number };

/** Everyone with a saved avatar, by Discord ID. */
export const avatars = (): Avatars => {
  const path = join(data, "avatars.json");
  return existsSync(path) ? JSON.parse(readFileSync(path, "utf8")) : {};
};

/** Everyone with a saved avatar, and the picked posts that are by one of them. Empty without data/. */
export function room(): { people: Person[]; quotes: Quote[] } {
  const people = Object.entries(avatars()).map(([id, { username }]) => ({ id, username }));
  const path = join(data, "clocks.jsonl");
  if (!people.length || !existsSync(path)) return { people, quotes: [] };

  const posts = readFileSync(path, "utf8").split("\n").filter(Boolean).map((line): Post => JSON.parse(line));
  const quotes = picks.flatMap((id) => {
    const post = posts.find((post) => post.id === id);
    const author = people.find((person) => person.id === post?.author_id);
    return author && post?.content ? [{ author, text: post.content, clocks: post.clocks ?? 0 }] : [];
  });
  return { people, quotes };
}

/** Someone's avatar as a PNG, if it's saved. */
export function avatarFile(id: string) {
  const avatar = Object.hasOwn(avatars(), id) && avatars()[id];
  return avatar ? readFileSync(join(data, avatar.file)) : undefined;
}
