import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { avatars } from "../room-data";
import { sample, type Carry, type Jumble, type MusicData, type Np, type Wk } from "./sample";

/** Whose music the mock shows: their Last.fm name. */
export const WHO = "wumperzz";

/** .fmbot is in its own rankings. */
const BOT = "fm-bot";
/** With fewer messages than this to go by, whose Last.fm name it is isn't sure enough to count in the server's hours. */
const SURE = 3;

type Reply = { id: string; kind: string };
type Row = Omit<Wk["rows"][number], "lastfm"> & { lastfm: string | null };
type Crown = NonNullable<Wk["crown_event"]> & { by_lastfm?: string | null; from_lastfm?: string | null };
type Listed = Reply & Omit<Wk, "rows" | "crown_event"> & { timestamp: string; rows: Row[]; crown_event: Crown | null };
type Game = Reply & Omit<Jumble, "hints"> & { hints: string[] | null };

const file = (name: string) => join(process.cwd(), "../data", name);
const read = <T,>(name: string): T => JSON.parse(readFileSync(file(name), "utf8"));

const FILES = ["fmbot.jsonl", "lastfm_names.json", "lastfm_hours.json", "lastfm_artists.json", "carried.json"];

/**
 * A real member's music, read from `data/` while developing, so no one's numbers are in the code. Without the files from
 * fmbot.py, lastfm.py and carried.py it's the sample, all of it, so two people are never mixed.
 */
export function real(): MusicData {
  if (!FILES.every((name) => existsSync(file(name)))) return sample;
  const replies: Reply[] = readFileSync(file("fmbot.jsonl"), "utf8").split("\n").filter(Boolean).map((line) => JSON.parse(line));
  const kind = <T extends Reply>(name: string) => replies.filter((reply) => reply.kind === name) as T[];

  const names = read<Record<string, { lastfm: string; count: number }[]>>("lastfm_names.json");
  const sure = new Set(Object.values(names).flatMap(([guess]) => (guess && guess.count >= SURE ? [guess.lastfm] : [])));
  const { members } = read<{ members: { lastfm: string; hours?: number }[] }>("lastfm_hours.json");
  const carried = read<{ lastfm: string; artists: Carry[] }[]>("carried.json");

  const wk = crowns(kind<Listed>("wk"));

  return {
    member: WHO,
    hours: {
      server: members.reduce((sum, { lastfm, hours }) => sum + (sure.has(lastfm) ? (hours ?? 0) : 0), 0),
      yours: members.find(({ lastfm }) => lastfm === WHO)?.hours ?? null,
      covers: sample.hours.covers,
    },
    carried: carried.find(({ lastfm }) => lastfm === WHO)?.artists[0] ?? null,
    np: kind<Reply & Np>("np").filter(({ lastfm, track, artist }) => lastfm && track && artist),
    wk,
    jumble: games(kind<Game>("jumble"), read("lastfm_artists.json")),
    pictures: pictures(names, wk),
  };
}

/**
 * The saved avatars of the people in the lists. Whose Last.fm name it is comes from lastfm.py's guesses, or else from
 * what they're called in the server, if only one member ever had that name.
 */
function pictures(guesses: Record<string, { lastfm: string; count: number }[]>, lists: Wk[]) {
  const saved = avatars();
  const ids = new Map<string, string>();
  for (const [id, [guess]] of Object.entries(guesses)) if (guess && guess.count >= SURE) ids.set(guess.lastfm.toLowerCase(), id);

  const called = new Map<string, Set<string>>();
  const names = existsSync(file("raw/names.json")) ? read<Record<string, string[]>>("raw/names.json") : {};
  for (const [id, all] of Object.entries(names)) for (const name of all) called.set(name, (called.get(name) ?? new Set()).add(id));
  for (const { lastfm, display_name: name } of lists.flatMap(({ rows }) => rows)) {
    const [id, another] = called.get(name) ?? [];
    if (id && !another && !ids.has(lastfm.toLowerCase())) ids.set(lastfm.toLowerCase(), id);
  }
  return Object.fromEntries([...ids].filter(([, id]) => Object.hasOwn(saved, id)).map(([lastfm, id]) => [lastfm, `/mocks/avatars/${id}`]));
}

/** The lists, with the closest races for a crown first, as those make the best heist. */
function crowns(lists: Listed[]): Wk[] {
  const gap = ({ rows, crown_event: event }: Wk) => {
    if (event?.type !== "stolen") return Infinity;
    const plays = (who: string | null) => rows.find((row) => row.lastfm === who)?.plays ?? 0;
    return plays(event.by) / Math.max(1, plays(event.from));
  };
  return lists
    .map(({ rows, crown_event: event, ...list }) => ({
      ...list,
      rows: rows.filter(({ lastfm }) => lastfm !== BOT).map((row) => ({ ...row, lastfm: row.lastfm ?? row.display_name })),
      // Last.fm names, as people change what they're called in the server.
      crown_event: event && { ...event, by: event.by_lastfm ?? event.by, from: event.from_lastfm ?? event.from },
    }))
    .sort((a, b) => gap(a) - gap(b) || 0);
}

const countries = new Intl.DisplayNames("en", { type: "region" });
const country = (code: string) => {
  const name = countries.of(code.toUpperCase()) ?? code;
  return /^(United|Netherlands|Philippines)/.test(name) ? `the ${name}` : name;
};

/** The bot's hints in the site's words, the ones that help the most first. The rest say too little, or are about who played. */
const HINTS: [RegExp, (found: string) => string][] = [
  [/^One of their genres is (.+)$/, (genre) => `they make ${genre}`],
  [/^They were born (?:on )?<t:(-?\d+):D>$/, (time) => `born in ${year(time)}`],
  [/^They started on <t:(-?\d+):D>$/, (time) => `started in ${year(time)}`],
  [/^Their country flag: :flag_(\w\w):$/, (code) => `from ${country(code)}`],
  [/^They are a (group)$/, () => "they’re a group"],
  [/^They released the album (.+)$/, (album) => `they made “${album}”`],
];
const year = (seconds: string) => new Date(Number(seconds) * 1000).getUTCFullYear();

/** One round for each artist, with the hints from every time it came up. The artists most members listen to come first. */
function games(played: Game[], listened: Record<string, Record<string, number>>): Jumble[] {
  const fans = new Map<string, number>();
  for (const artists of Object.values(listened)) {
    for (const artist of new Set(Object.keys(artists).map((name) => name.toLowerCase()))) fans.set(artist, (fans.get(artist) ?? 0) + 1);
  }
  const sorted = (text: string) => [...text.toLowerCase()].sort().join("");
  const rounds = new Map<string, Jumble>();
  for (const { mode, scramble, answer, hints, winner } of played) {
    // Only letters that Chalet and the mono font have, and the same ones on both sides.
    if (mode !== "artist" || !answer || !scramble || !/^[ -ÿ]+$/.test(answer) || sorted(scramble) !== sorted(answer)) continue;
    const key = answer.toLowerCase();
    const round = rounds.get(key) ?? { mode, scramble, answer, hints: [], winner };
    rounds.set(key, { ...round, hints: [...round.hints, ...(hints ?? [])] });
  }
  const told = (hints: string[]) => HINTS.flatMap(([form, say]) => hints.map((hint) => hint.match(form)?.[1]).filter((found) => found !== undefined).slice(0, 1).map(say));
  const all = [...rounds.values()]
    .map((round) => ({ ...round, hints: told(round.hints) }))
    .sort((a, b) => (fans.get(b.answer.toLowerCase()) ?? 0) - (fans.get(a.answer.toLowerCase()) ?? 0));
  // The first few get played, and the rest are for the wrong answers.
  return [...all.filter(({ hints }) => hints.length >= 3), ...all.filter(({ hints }) => hints.length < 3)];
}
