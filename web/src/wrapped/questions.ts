export type Question = {
  /** What's asked. With `after`, the word sits between the two. */
  ask: string;
  after?: string;
  word: string;
  /** How wide the word's box is, when it isn't the usual one. */
  wide?: number;
  options: [string, string, string];
  /** Which option is right, from 0. */
  answer: number;
};

/**
 * The answers aren't in the Figma file. The ones marked "guess" are our best reading of LORE.md and need
 * someone from the server to confirm them.
 */
export const QUESTIONS: Question[] = [
  {
    ask: "what does",
    after: "mean?",
    word: "IGDS",
    options: [
      "“i guess that does\nsomething”",
      "“israel government\ndesign system”",
      "all of the above\n(interchangeable)",
    ],
    answer: 2, // guess
  },
  {
    ask: "who popularized?",
    word: "godlan dye",
    wide: 530.2,
    options: ["gleep", "diego", "luca"],
    answer: 0, // guess
  },
  {
    ask: "what does",
    after: "mean?",
    word: "kiki",
    options: ["a chat/laugh\n(ballroom slang)", "a sharp design", "a drake song"],
    answer: 0, // guess
  },
  {
    ask: "what does",
    after: "mean?",
    word: "bruja",
    options: [
      "witch (that makes\nexperimental designs)",
      "an avant-garde\nperson/thing",
      "a mess",
    ],
    answer: 0, // guess
  },
  {
    ask: "what is?",
    word: "a mess",
    options: ["the avenue", "one UI", "all of the above"],
    answer: 2, // guess
  },
  {
    ask: "what did we lose on?",
    word: "december 22nd",
    wide: 642.3,
    options: ["red dot award", "aidak", "arc"],
    answer: 1, // guess
  },
];
