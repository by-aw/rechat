/**
 * SAMPLE DATA for /mocks/music. Every member, number, post and crown in here is made up, except the server's hours. The
 * artists and songs are real, and so are the facts in the jumble's hints. It only shows without the real
 * data (real.ts). Nothing outside this file is sample data.
 */

/** A song someone posted with `.np` or `.fm`. */
export type Np = {
  timestamp: string;
  lastfm: string;
  display_name: string;
  track: string;
  artist: string;
  album: string | null;
  /** Null when the bot had no cover. */
  cover_url: string | null;
  total_scrobbles: number | null;
};

/** What the bot answered to a `.wk`: who in the server plays something the most. */
export type Wk = {
  /** What kind of thing `subject` is. Only the ones about artists are used. */
  scope: string;
  subject: string;
  artist: string;
  rows: { rank: number; lastfm: string; display_name: string; plays: number; crown: boolean }[];
  /** `by` and `from` are display names or Last.fm names. */
  crown_event: { type: "claimed" | "stolen"; by: string; from: string | null } | null;
};

/** A round of the bot's jumble game. */
export type Jumble = {
  scramble: string;
  mode: string;
  hints: string[];
  answer: string;
  winner: string | null;
};

/** Hours listened this year, from scripts/lastfm.py. */
export type Hours = {
  /** Everyone's together. */
  server: number;
  /** The member's own. Null without Last.fm, or if they haven't said that the name we matched is theirs. */
  yours: number | null;
  /** Covers of albums the server posted, for the ring. */
  covers: string[];
};

/** The artist a member carried, from scripts/carried.py. */
export type Carry = {
  artist: string;
  /** Of the plays of every member on Last.fm, from 0 to 1. */
  share: number;
  plays: number;
  /** The next few with the most plays, most first. */
  others: { name: string; plays: number }[];
};

export type MusicData = {
  /** The Last.fm name of the member whose Wrapped it is. */
  member: string;
  hours: Hours;
  carried: Carry | null;
  np: Np[];
  wk: Wk[];
  jumble: Jumble[];
  /** Where the profile pictures we have are, by Last.fm name in lowercase. */
  pictures: Record<string, string>;
};

const post = (
  day: string,
  track: string,
  artist: string,
  album: string | null,
  cover_url: string | null,
  total_scrobbles: number,
): Np => ({
  timestamp: `2026-${day}T21:14:00Z`,
  lastfm: "sample_you",
  display_name: "pistachio",
  track,
  artist,
  album,
  cover_url,
  total_scrobbles,
});

/** A cover on Spotify's servers, which is where .fmbot's links go. */
const art = (id: string) => `https://i.scdn.co/image/${id}`;

const LOCALS = [
  "Locals (Girls like us) [with gabby start]",
  "underscores",
  "Wallsocket",
  art("ab67616d0000b273f03fa3edc4db4b145655550d"),
] as const;

export const sample: MusicData = {
  // Made-up members have none, so they get a letter.
  pictures: {},
  member: "sample_you",
  hours: {
    // The real total on Dec 25, without the three names we're least sure of.
    server: 10843,
    yours: 642,
    covers: [
      art("ab67616d0000b27369a3c061676c2020adfe8315"), // Beyoncé, RENAISSANCE
      art("ab67616d0000b273cab898cdda3ee7d1e9b25646"), // underscores, U
      art("ab67616d0000b273b371250629349773a7b123d6"), // Utada, This Is The One
      art("ab67616d0000b273f88b43d15fd14e9525338b59"), // Charli xcx, BRAT
      art("ab67616d0000b273674f86eaab7ba5f8a7ea12af"), // six impala, EARWAX
      art("ab67616d0000b27391d080c66f2425c23c6eadf8"), // Madonna, Ray of Light
      art("ab67616d0000b273e04b8c0b83df4247f25ac979"), // Ninajirachi, I Love My Computer
      art("ab67616d0000b2737f5ac389dbcaf7a8c17371e3"), // TWICE, THIS IS FOR
      art("ab67616d0000b2731ea443f7a8512680563ce75d"), // FKA twigs, EUSEXUA
      art("ab67616d0000b2730e4537529239acaa1ef86cae"), // Björk, Debut
      art("ab67616d0000b273304c46fde5f5244a66f7317b"), // aespa, KISS N TELL
      art("ab67616d0000b2732e45924aa55275c64280cada"), // Madonna, CONFESSIONS II
    ],
  },
  carried: {
    artist: "underscores",
    share: 0.81,
    plays: 1204,
    others: [
      { name: "tomato girl", plays: 163 },
      { name: "bexley", plays: 81 },
      { name: "oh no its greg", plays: 38 },
    ],
  },
  np: [
    post("04-18", "Bunny Is a Rider", "Caroline Polachek", "Desire, I Want to Turn Into You", art("ab67616d0000b273de17893c581b6f4fbeba51e1"), 41210),
    post("05-02", ...LOCALS, 41655),
    post("05-20", "Image", "Magdalena Bay", "Imaginal Disk", art("ab67616d0000b2737339f7e95927d4b823189f62"), 42018),
    post("06-01", ...LOCALS, 42377),
    // Long on purpose.
    post(
      "06-19",
      "God Bless America - And All the Beautiful Women in It",
      "Lana Del Rey",
      "Lust for Life",
      art("ab67616d0000b27395e2fd1accb339fa14878190"),
      42890,
    ),
    post("07-07", "Hyperballad", "Björk", "Post", art("ab67616d0000b27303b878ae26aeab059fd94bf0"), 43301),
    post("07-28", ...LOCALS, 43777),
    post("08-14", "Von dutch", "Charli xcx", "BRAT", art("ab67616d0000b273f88b43d15fd14e9525338b59"), 44120),
    // Not in letters that Chalet or the mono font have.
    post("09-03", "사탕 (Candy)", "Red Velvet", "Ice Cream Cake", art("ab67616d0000b2733beb8877c3a0cde5be9a139c"), 44562),
    post("09-22", ...LOCALS, 45003),
    post("10-11", "harvest sky", "Oklou", "choke enough", art("ab67616d0000b27382cd01439c783e21898a9f84"), 45410),
    post("10-30", "ddr", "Yaeji", "ddr", art("ab67616d0000b2733e2bb003f9317aad1bae9e7e"), 45998),
    post("11-16", ...LOCALS, 46320),
    post("12-05", "Eusexua", "FKA twigs", "EUSEXUA", art("ab67616d0000b2731ea443f7a8512680563ce75d"), 46871),
  ],
  wk: [
    {
      scope: "artist",
      subject: "underscores",
      artist: "underscores",
      rows: [
        { rank: 1, lastfm: "sample_you", display_name: "pistachio", plays: 1204, crown: true },
        { rank: 2, lastfm: "sample_b", display_name: "tomato girl", plays: 163, crown: false },
        { rank: 3, lastfm: "sample_c", display_name: "bexley", plays: 81, crown: false },
        { rank: 4, lastfm: "sample_d", display_name: "oh no its greg", plays: 38, crown: false },
      ],
      crown_event: null,
    },
    {
      scope: "artist",
      subject: "Magdalena Bay",
      artist: "Magdalena Bay",
      rows: [
        { rank: 1, lastfm: "sample_e", display_name: "marzipan", plays: 418, crown: true },
        { rank: 2, lastfm: "sample_you", display_name: "pistachio", plays: 412, crown: false },
        { rank: 3, lastfm: "sample_c", display_name: "bexley", plays: 96, crown: false },
      ],
      crown_event: { type: "stolen", by: "marzipan", from: "pistachio" },
    },
  ],
  jumble: [
    {
      scramble: "CSRENDSOUER",
      mode: "artist",
      hints: ["they’re one person", "from the united states", "they made “wallsocket”"],
      answer: "underscores",
      winner: null,
    },
    {
      scramble: "KRBÖJ",
      mode: "artist",
      hints: ["from iceland", "born in 1965", "they made “homogenic”"],
      answer: "Björk",
      winner: null,
    },
    {
      scramble: "GLAADEMNA AYB",
      mode: "artist",
      hints: ["they’re a duo", "based in los angeles", "they made “imaginal disk”"],
      answer: "Magdalena Bay",
      winner: null,
    },
    {
      scramble: "RELAINCO CHPKAELO",
      mode: "artist",
      hints: ["from the united states", "used to be in chairlift"],
      answer: "Caroline Polachek",
      winner: null,
    },
    { scramble: "LARCIO", mode: "artist", hints: ["from the united states"], answer: "Clairo", winner: null },
    { scramble: "IJYEA", mode: "artist", hints: ["from the united states"], answer: "Yaeji", winner: null },
    { scramble: "ULOKO", mode: "artist", hints: ["from france"], answer: "Oklou", winner: null },
    { scramble: "AFK WISGT", mode: "artist", hints: ["from england"], answer: "FKA twigs", winner: null },
  ],
};
