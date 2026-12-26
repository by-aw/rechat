/**
 * SAMPLE DATA for the screens about a member and the others. Everyone and every number in here is made up. It only shows
 * without the real data (real.ts), and in a build.
 */

/** Someone, with where their profile picture is, or null without one. */
export type Person = { name: string; face: string | null };
export type Pings = Person & { count: number };

/** A number for Nib's roast. `rank` is where it is among the members, from 0 to 1, where 1 is the most. */
export type Fact = { value: number; rank: number };

/** What scripts/people.py worked out for one member. */
export type YouData = {
  you: Person;
  /** Who they reply to much more than everyone else does. Null without anyone like that. */
  buddy:
    | (Person & {
        /** Replies from the member to them, and back. */
        count: number;
        back: number;
        /** How many times as much of the member's replies go to them as of everyone else's. */
        times: number;
        /** Whether the member is their buddy too. */
        mutual: boolean;
        /** Three people for the wrong answers. */
        others: Person[];
      })
    | null;
  /** The most pinged first, up to three each way. `back` is how often they pinged the member. */
  pings: { sent: (Pings & { back: number })[]; got: Pings[] };
  /** The most days in a row with a message. Days are like "2026-08-30". */
  streak: { days: number; start: string } | null;
  /** Every day with a message, and the first and last day there are messages from. */
  active: string[];
  first: string;
  last: string;
  roast: Record<"messages" | "monologue" | "busiest" | "crying" | "questions" | "words", Fact> & { busiest_day: string };
};

const DAY = 86_400_000;
export const later = (day: string, days: number) => new Date(Date.parse(day) + days * DAY).toISOString().slice(0, 10);

const who = (name: string): Person => ({ name, face: null });
const first = "2026-04-16";

export const sample: YouData = {
  you: who("pistachio"),
  buddy: { ...who("tomatogirl"), count: 412, back: 380, times: 4.2, mutual: true, others: [who("bexley"), who("marzipan"), who("ohnoitsgreg")] },
  pings: {
    sent: [
      { ...who("ohnoitsgreg"), count: 84, back: 3 },
      { ...who("tomatogirl"), count: 51, back: 47 },
      { ...who("bexley"), count: 20, back: 2 },
    ],
    got: [
      { ...who("marzipan"), count: 62 },
      { ...who("tomatogirl"), count: 47 },
    ],
  },
  streak: { days: 41, start: "2026-08-02" },
  active: Array.from({ length: 249 }, (_, i) => later(first, i)).filter((day, i) => (day >= "2026-08-02" && day < "2026-09-12") || (day !== "2026-08-01" && day !== "2026-09-12" && i % 5 < 3)),
  first,
  last: "2026-12-20",
  roast: {
    messages: { value: 9120, rank: 0.82 },
    monologue: { value: 19, rank: 0.88 },
    busiest: { value: 402, rank: 0.79 },
    crying: { value: 96, rank: 0.77 },
    questions: { value: 310, rank: 0.75 },
    words: { value: 5.1, rank: 0.3 },
    busiest_day: "2026-08-24",
  },
};
