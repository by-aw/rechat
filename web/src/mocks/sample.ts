/** For the mock screens. Mason and the artists are real, but the posts, numbers and everyone else are made up. */
export const member = {
  name: "Mason",
  clocks: 214,
  /** Clocks they gave to other people's posts. */
  given: 96,
  top: {
    /** The end of the post is set apart, to be drawn in an effect. */
    start: "i will not be taking notes from someone who designs in",
    end: "light mode",
    clocks: 17,
    to: "marzipan",
    asked: "can it pop a bit more",
    by: ["marzipan", "bexley", "tomato girl", "oh no its greg"],
  },
  more: [
    { clocks: 11, text: "that font is just arial with a publicist" },
    { clocks: 9, text: "the grid is a suggestion and so is my bedtime" },
    { clocks: 7, text: "she’s a 10 but every layer is called Frame 4827" },
    { clocks: 5, text: "a toaster, but make it liquid glass" },
  ],
  duo: { name: "marzipan", replies: 1312, next: 340 },
  word: { text: "kerning", times: 312, others: 41 },
  gay: 94,
  artist: { name: "Charli xcx", plays: 1204, others: 88 },
  twin: {
    name: "bexley",
    match: 83,
    /** Whose each artist is. */
    artists: [
      ["Charli xcx", "both"],
      ["Clairo", "you"],
      ["Beabadoobee", "both"],
      ["Grimes", "them"],
      ["Tame Impala", "both"],
      ["Lady Gaga", "you"],
      ["Magdalena Bay", "them"],
    ],
  },
} as const;

export const question = {
  post: "if the logo needs explaining then so do you",
  clocks: 13,
  options: ["bexley", "marzipan", "oh no its greg", "tomato girl"],
  answer: "tomato girl",
};

export const lurker = { posts: 6, month: "September" };

/** The whole server, for the screens about everyone. Counted by hand from the Figma mock, not from data/ yet. */
export const server = { members: 110, perWeek: 3 };
