import { chalet } from "@/wrapped/type";
import { name } from "../fm/story";
import { later, type Pings, type YouData } from "./sample";

/**
 * Turns the data into what the screens about a member and the others show. It draws the Chalet, so it only runs on the
 * server. A screen the member has no data for is null, and gets skipped.
 */
export function story(data: YouData) {
  return { pings: pings(data), buddy: buddy(data), streak: streak(data), roast: roast(data) };
}

export type Story = ReturnType<typeof story>;
export type Part<K extends keyof Story> = NonNullable<Story[K]>;

const count = (n: number) => n.toLocaleString("en-US");
const date = (day: string) => new Date(day).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" }).toLowerCase();
/** A number on its way up. */
const climb = (n: number, size: number) => [0.12, 0.3, 0.52, 0.74, 0.91, 1].map((part) => chalet(count(Math.round(n * part)), size));
const title = (text: string) => name(text, { most: 160, least: 70, width: 860, rows: 1 });

function pings({ pings: { sent, got } }: YouData) {
  const half = ([top, ...rest]: Pings[], says: string) =>
    top && { says, name: title(top.name), who: top.name, face: top.face, label: count(top.count), counts: climb(top.count, 285), rest: rest.map((person) => `then ${person.name}, ${count(person.count)}`).join("\n") };
  const halves = [
    half(sent, "you couldn’t stop pinging"),
    half(got, sent[0]?.name === got[0]?.name ? "and they pinged you right back" : sent.length ? "and this one kept pinging you" : "this one kept pinging you"),
  ].filter((part) => part !== undefined);
  return halves.length ? halves : null;
}

function buddy({ you, buddy }: YouData) {
  if (!buddy) return null;
  const { name: theirs, face, count: sent, back, times, mutual, others } = buddy;
  // By name, so where the right one is says nothing.
  const options = [{ name: theirs, face }, ...others].sort((a, b) => a.name.localeCompare(b.name));
  const much = times > 10 ? "over 10×" : `${times}×`;
  return {
    title: name("who’s your buddy?", { most: 182.3, least: 120, width: 960, rows: 2 }),
    options,
    answer: options.findIndex((option) => option.name === theirs),
    you,
    them: { name: theirs, face },
    name: title(theirs),
    sent: { label: count(sent), line: chalet(count(sent), 182.3) },
    back: { label: count(back), line: chalet(count(back), 182.3) },
    says: [...(times >= 1.5 ? [`you reply to them ${much} as much\nas everyone else does.`] : []), ...(mutual ? ["and you’re their buddy, too."] : [])].join("\n"),
  };
}

function streak({ streak, active, first, last }: YouData) {
  if (!streak) return null;
  const { days, start } = streak;
  const posted = new Set(active);
  const all: boolean[] = [];
  for (let day = first; day <= last; day = later(day, 1)) all.push(posted.has(day));
  return {
    label: count(days),
    /** Whether they posted, for every day there are messages from. */
    days: all,
    /** The place of the streak's first day in `days`. */
    from: Math.round((Date.parse(start) - Date.parse(first)) / 86_400_000),
    counts: [0, 0.08, 0.2, 0.35, 0.52, 0.68, 0.82, 0.92, 0.97, 1].map((part) => {
      const lit = Math.round(days * part);
      return { lit, line: chalet(count(lit), 400) };
    }),
    dates: `${date(start)} to ${date(later(start, days - 1))}`,
    ends: [date(first), date(last)],
  };
}

const NOTES = 3;

/** Nib's notes, about whatever stands out the most. They're put together from numbers, so no message is quoted. */
function roast({ roast, active, pings: { sent } }: YouData) {
  const { messages, monologue, busiest, crying, questions, words, busiest_day } = roast;
  const daily = Math.round(messages.value / active.length);
  const [top] = sent;

  /** How much each one stands out, from 0 to 1, whether there's enough to joke about, and the note. */
  const all: [number, boolean, string][] = [
    [messages.rank, daily >= 10, `${count(messages.value)} messages, ${count(daily)} for every day you showed up. i’m a bot and even i log off.`],
    [monologue.rank, monologue.value >= 8, `you once sent ${monologue.value} messages in a row. nobody interrupted. nobody could.`],
    [busiest.rank, busiest.value >= 100, `${count(busiest.value)} messages on ${date(busiest_day)}. one day. did you eat?`],
    [crying.rank, crying.value >= 20, `you sent 😭 in ${count(crying.value)} messages. drink some water.`],
    [questions.rank, questions.value >= 50, `you asked ${count(questions.value)} questions. some of them were even on topic.`],
    [1 - words.rank, words.value <= 5, `your average message is ${words.value} words. telegrams had more to say.`],
    [words.rank, words.value >= 8, `your average message is ${words.value} words. nobody asked for the director’s cut.`],
    // Only when they're really left hanging.
    [0.95, !!top && top.count >= 10 && top.count >= 4 * top.back, top ? `you pinged ${top.name} ${count(top.count)} times. ${top.back ? `they pinged you ${count(top.back)}.` : "they never pinged you."} do the math.` : ""],
    // For whoever has nothing else, so there are always three.
    [-1, true, `${count(messages.value)} messages since april. i’ve seen error logs with more to say.`],
    [-2, true, "i went looking for something to roast. you made me do all the work."],
    [-3, true, "you read everything and say nothing. i know, because i do too."],
  ];
  const notes: string[] = [];
  for (const [, , note] of all.filter(([, enough]) => enough).sort((a, b) => b[0] - a[0])) {
    // One note about how many messages there are is plenty.
    if (notes.length < NOTES && !(note.includes("since april") && notes.some((other) => other.includes("you showed up")))) notes.push(note);
  }
  return { notes, end: name("no other notes", { most: 160, least: 100, width: 1000, rows: 1 }) };
}
