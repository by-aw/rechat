import { drawable } from "@/text/outline";
import { chalet, type Line } from "@/wrapped/type";
import type { Question } from "@/wrapped/questions";
import type { MusicData, Np, Wk } from "./sample";

/**
 * Turns the data into what the four screens show. It draws the Chalet, so it only runs on the server. A screen the
 * member has no data for is null, and gets skipped.
 */
export function story(data: MusicData) {
  return {
    hours: hours(data),
    share: share(data),
    playing: playing(data),
    carried: carried(data),
    heist: heist(data),
    jumble: jumble(data),
  };
}

export type Story = ReturnType<typeof story>;
/** What one screen gets. */
export type Part<K extends keyof Story> = NonNullable<Story[K]>;

/**
 * A name in big letters, over as many rows as it needs. Chalet only has Latin letters, so names in anything else are
 * plain text, set in the site's normal font.
 */
export type Name = { text: string; size: number; rows: Line[] | string[]; width: number };

const clean = (text: string) => text.normalize("NFC").replace(/\s+/g, " ").trim();
const letters = (text: string) => [...text];

/** As big as it can be between the two sizes. If it's too long even at the smallest, it ends in "…". */
export function name(raw: string, { most, least, width, rows: limit }: { most: number; least: number; width: number; rows: number }): Name {
  const text = clean(raw);
  const missing = letters(text).filter((letter) => letter !== " " && !drawable(letter));
  const plain = missing.some((letter) => /[\p{L}\p{N}]/u.test(letter)) || !drawable(text);
  // Emoji and the like are left out, as long as there's something else.
  const shown = plain ? text : clean(letters(text.toLowerCase()).filter((letter) => !missing.includes(letter)).join(""));

  /** A guess for the normal font, as the server can't measure it: full-width letters are an em, the rest under 0.6. */
  const wide = (row: string, size: number) =>
    plain
      ? letters(row).reduce((sum, letter) => sum + (/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\p{Extended_Pictographic}]/u.test(letter) ? 1 : 0.6), 0) * size
      : chalet(row, size).width;

  const wrap = (size: number) => {
    const rows = [""];
    // Scripts without spaces can break anywhere.
    const words = plain && !shown.includes(" ") ? letters(shown).map((word) => [word, ""]) : shown.split(" ").map((word) => [word, " "]);
    for (const [word, space] of words) {
      const longer = rows[rows.length - 1] ? rows[rows.length - 1] + space + word : word;
      if (rows[rows.length - 1] && wide(longer, size) > width) rows.push(word);
      else rows[rows.length - 1] = longer;
    }
    return rows;
  };
  const fits = (rows: string[], size: number) => rows.length <= limit && rows.every((row) => wide(row, size) <= width);

  let size = most;
  let rows = wrap(size);
  // One row that's a little smaller looks better than two.
  const single = Math.max(least, most * 0.7);
  while (size > single && rows.length > 1) rows = wrap((size = Math.max(single, size - 6)));
  if (rows.length > 1) rows = wrap((size = most));
  while (size > least && !fits(rows, size)) rows = wrap((size = Math.max(least, size - 6)));
  if (!fits(rows, size)) {
    const cut = (row: string) => {
      let kept = letters(row);
      while (kept.length > 1 && wide(`${kept.join("")}…`, size) > width) kept = kept.slice(0, -1);
      return `${kept.join("").trim()}…`;
    };
    rows = rows.slice(0, limit).map((row, i, all) => (wide(row, size) > width || (i === all.length - 1 && i < rows.length - 1) ? cut(row) : row));
  }
  return {
    text,
    size,
    rows: plain ? rows : rows.map((row) => chalet(row, size)),
    width: Math.max(...rows.map((row) => wide(row, size))),
  };
}

const count = (n: number) => n.toLocaleString("en-US");
const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

/** How many covers are in the ring, and the size of the lettering in the middle of it. */
const RING = 12;
/** The total has to fit between the covers at the sides, with its selection box. */
const TOTAL = 156;
const YOURS = 182.3;
const ROOM = 845;

/** "y'all" is edited into "you", a letter at a time. */
const EDITS = ["y’all", "y’al", "y’a", "y", "yo", "you"];

/** Rounded down, as there's a "+" after it. */
function atLeast(hours: number) {
  const step = hours >= 10_000 ? 1000 : hours >= 1000 ? 100 : 10;
  return Math.floor(hours / step) * step;
}

/** The hours the server listened to, for everyone. */
function hours({ hours: { server, covers } }: MusicData) {
  const total = atLeast(server);
  return {
    listened: chalet(`${EDITS[0]} listened`, YOURS),
    size: TOTAL,
    label: `${count(total)}+ hours`,
    /** The numbers it jumps through on its way up. */
    totals: [0, 0.13, 0.38, 0.67, 0.89, 1].map((part) => chalet(`${count(Math.round(total * part))}+ hours`, TOTAL)),
    covers: covers.slice(0, RING),
  };
}

/** Last.fm's own picture server often fails, so covers from Spotify's go first. */
const steady = (cover: string) => cover.startsWith("https://i.scdn.co/");

/** Fewer hours than this would only look sad next to the server's. */
const ENOUGH = 10;

/** How much of that was the member's. The ring turns into albums they posted, as far as there are any. */
function share({ hours: { server, yours, covers }, np, member }: MusicData) {
  if (yours === null || yours < ENOUGH) return null;
  const albums = new Map<string, { cover: string; times: number }>();
  for (const { lastfm, artist, album, cover_url: cover } of np) {
    if (!cover || !same(lastfm, member)) continue;
    // A deluxe edition is the same album.
    const key = album ? JSON.stringify([artist, album.replace(/\s*[([].*$/, "") || album]).toLowerCase() : cover;
    const seen = albums.get(key);
    albums.set(key, { cover: seen && steady(seen.cover) ? seen.cover : cover, times: (seen?.times ?? 0) + 1 });
  }
  // The ones they posted the most.
  const mine = [...albums.values()]
    .sort((a, b) => Number(steady(b.cover)) - Number(steady(a.cover)) || b.times - a.times)
    .slice(0, RING)
    .map(({ cover }) => cover);
  const ring = covers.slice(0, RING);
  // A cover that's in the ring already stays where it is. The rest are spread out over the others.
  const fresh = mine.filter((cover) => !ring.includes(cover));
  const free = [...ring.keys()].filter((i) => !mine.includes(ring[i]));
  const swaps = new Map(fresh.slice(0, free.length).map((cover, i, all) => [free[Math.floor((i * free.length) / all.length)], cover]));
  const own = Math.round(yours);
  const total = atLeast(server);
  return {
    label: `${count(own)} hours`,
    listened: EDITS.map((who) => chalet(`${who} listened`, YOURS)),
    /** From the server's number, as the last screen left it, down to theirs. It gets as big as there's room for. */
    counts: [0, 0.04, 0.16, 0.36, 0.6, 0.8, 0.92, 0.98, 1].map((part) => {
      const text = part === 0 ? `${count(total)}+ hours` : `${count(Math.round(total + (own - total) * part))} hours`;
      const most = Math.min(YOURS, ROOM / chalet(text, 1).width);
      const size = part === 0 ? TOTAL : Math.min(most, TOTAL + (YOURS - TOTAL) * part);
      return { line: chalet(text, size), size };
    }),
    covers: ring.map((cover, i) => ({ before: cover, after: swaps.get(i) ?? null })),
  };
}

/** The most covers there's room for under the big one. */
const COVERS = 9;

function playing({ np, member }: MusicData) {
  const mine = np
    .filter((post) => same(post.lastfm, member))
    .sort((a, b) => a.timestamp.localeCompare(b.timestamp));
  const songs = new Map<string, { post: Np; times: number; last: number }>();
  mine.forEach((post, i) => {
    const key = JSON.stringify([clean(post.artist).toLowerCase(), clean(post.track).toLowerCase()]);
    const song = songs.get(key);
    // A later post may have the cover an earlier one didn't.
    songs.set(key, {
      post: song ? { ...song.post, cover_url: song.post.cover_url ?? post.cover_url } : post,
      times: (song?.times ?? 0) + 1,
      last: i,
    });
  });
  const all = [...songs.values()];
  if (!all.length) return null;
  // The one posted last wins a tie.
  const top = all.reduce((best, song) => (song.times > best.times || (song.times === best.times && song.last > best.last) ? song : best));
  const rest = all.filter((song) => song !== top);
  // From all through the year, when there are too many.
  const some = rest.length <= COVERS ? rest : Array.from({ length: COVERS }, (_, i) => rest[Math.floor((i * rest.length) / COVERS)]);
  const slim = ({ post }: { post: Np }) => ({ track: clean(post.track), artist: clean(post.artist), cover: post.cover_url });
  return {
    title: name("now playing", { most: 182.3, least: 182.3, width: 1000, rows: 1 }),
    covers: some.map(slim),
    top: { ...slim(top), times: top.times },
  };
}

const about = (wk: Wk) => wk.scope === "artist";

/** The artist the member carried. The share is of everyone's plays, so of more than the few members that are shown. */
function carried({ carried }: MusicData) {
  if (!carried || !carried.others.length) return null;
  const { artist, share, plays, others } = carried;
  // Nobody has all of it while others are listed.
  const percent = Math.min(99, Math.round(share * 100));
  // Under half isn't carrying.
  if (percent < 50) return null;
  return {
    artist: name(artist, { most: 160, least: 84, width: 900, rows: 2 }),
    percent,
    /** The numbers it jumps through on its way up. */
    percents: [0.12, 0.3, 0.52, 0.74, 0.91, 1].map((part) => chalet(`${Math.round(percent * part)}%`, 400)),
    you: { plays, label: count(plays) },
    others: others.slice(0, 3).map((other) => ({ ...other, label: count(other.plays) })),
  };
}

function heist({ wk, member, pictures }: MusicData) {
  for (const { artist, rows, crown_event: event } of wk.filter(about)) {
    if (event?.type !== "stolen" || !event.from) continue;
    const find = (who: string) => rows.find((row) => same(row.lastfm, who) || same(row.display_name, who));
    const [thief, you] = [find(event.by), find(event.from)];
    if (!thief || !you || !same(you.lastfm, member)) continue;
    return {
      artist: name(artist, { most: 160, least: 84, width: 940, rows: 2 }),
      thief: thief.display_name,
      /** Their profile pictures, or null without one. */
      faces: { you: pictures[you.lastfm.toLowerCase()] ?? null, thief: pictures[thief.lastfm.toLowerCase()] ?? null },
      by: thief.plays - you.plays,
      yours: { label: count(you.plays), line: chalet(count(you.plays), 182.3) },
      // Theirs climbs past yours before they take the crown.
      theirs: [0.71, 0.83, 0.92, 0.97, 1].map((part) => ({
        label: count(Math.round(thief.plays * part)),
        line: chalet(count(Math.round(thief.plays * part)), 182.3),
      })),
    };
  }
  return null;
}

const ROUNDS = 3;

/** On two lines when it's too long for a button. */
function fold(text: string) {
  const all = letters(text);
  if (all.length <= 22) return text;
  const space = all.lastIndexOf(" ", 22);
  const at = space > 0 ? space : 22;
  const rest = all.slice(at).join("").trim();
  return `${all.slice(0, at).join("")}\n${letters(rest).length > 22 ? `${letters(rest).slice(0, 21).join("")}…` : rest}`;
}

/** Where each letter of `from` goes to spell `to`, or null if they don't have the same letters. */
function moves(from: string, to: string): number[] | null {
  const [before, after] = [letters(from), letters(to)];
  if (before.length !== after.length) return null;
  const free = new Set(after.keys());
  // Letters that are already in place stay there.
  const places = before.map((letter, i) => (letter === after[i] && free.delete(i) ? i : -1));
  for (const [i, letter] of before.entries()) {
    if (places[i] >= 0) continue;
    const place = [...free].filter((at) => after[at] === letter).sort((a, b) => Math.abs(a - i) - Math.abs(b - i))[0];
    if (place === undefined) return null;
    places[i] = place;
    free.delete(place);
  }
  return places;
}

/** The letters of a word with no letter twice, each as its own shape, and where they are in every order it's shown in. */
function shuffled(word: string, orders: string[], size: number) {
  const start = (order: string, letter: string) =>
    chalet(order.slice(0, order.indexOf(letter) + 1), size).width - chalet(letter, size).width;
  return {
    word,
    widths: orders.map((order) => chalet(order, size).width),
    letters: letters(word).map((letter) => ({ d: chalet(letter, size).glyphs[0], at: orders.map((order) => start(order, letter)) })),
  };
}

/** The same for everyone. The wrong answers are the other artists whose names are closest in length. */
function jumble(data: MusicData) {
  const all = data.jumble.filter((round) => round.mode === "artist" && round.scramble && round.answer);
  const answers = [...new Set(all.map((round) => clean(round.answer).toLowerCase()))];
  if (answers.length < 3) return null;
  const rounds = all.slice(0, ROUNDS).map((round, i) => {
    const right = clean(round.answer).toLowerCase();
    const far = (answer: string) => Math.abs(answer.length - right.length);
    const wrong = answers.filter((answer) => answer !== right).sort((a, b) => far(a) - far(b)).slice(0, 2);
    // A different place each round, and the same for everyone.
    const answer = (2 + i * 2) % 3;
    const options = wrong.map(fold);
    options.splice(answer, 0, fold(right));
    const question: Question = {
      ask: "who’s this?",
      word: clean(round.scramble).toLowerCase(),
      options: options as Question["options"],
      answer,
    };
    return { question, solved: right, places: moves(question.word, right), hints: round.hints.slice(0, 3).map((hint) => clean(hint).toLowerCase()) };
  });
  return {
    title: shuffled("jumble", ["bmulej", "ejulmb", "jumble"], 285),
    rounds,
    scores: Array.from({ length: rounds.length + 1 }, (_, right) => chalet(`${right} of ${rounds.length}`, 285)),
  };
}
