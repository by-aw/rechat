/** The seats that fit on the screen. */
export const COLUMNS = 4;
export const ROWS = 7;
/** With one more on every side, just off the screen. They slide in where others get pushed out. */
const WIDE = COLUMNS + 2;
const TALL = ROWS + 2;

/** Every seat as [row, column], in the order `wave` gives them. Ones off the screen are at -1, and at ROWS or COLUMNS. */
export const places = Array.from({ length: TALL * WIDE }, (_, i) => [Math.floor(i / WIDE) - 1, (i % WIDE) - 1] as const);
export const placeOf = (row: number, column: number) => (row + 1) * WIDE + column + 1;

/** Seconds each message gets. */
export const TURN = 4.4;
/** How still the crest is while someone speaks, and how fast it then moves on. 1 would be a steady roll. */
const HOLD = 3;

/**
 * Whose turn it is, as [row, column]. The crest rolls down two rows a turn, and the next one comes in at the top as it
 * leaves the bottom. So the rows have to go 2, 4, 6, 0, and there's always one crest. The columns should be at most
 * two apart, as a crest that darts across the screen makes everyone jump.
 */
export const seats = [
  [2, 1],
  [4, 3],
  [6, 2],
  [0, 0],
  [2, 2],
  [4, 1],
  [6, 3],
  [0, 1],
  [2, 0],
  [4, 2],
  [6, 1],
  [0, 2],
] as const;

/** From one crest to the next, in rows. */
const WAVELENGTH = 8;
/**
 * The smallest and biggest an avatar gets, as a radius in seats. The small ones nearly fill
 * their seats, so a big one pushes others off the screen.
 */
const SMALL = 0.44;
const BIG = 1.2;
/** The size avatars are drawn at before they're scaled, in seats across. */
export const DRAWN = 2 * BIG;
/**
 * How far the crest reaches, in seats. The ones around the biggest have to grow too: eight small ones are too few to go all
 * the way around it.
 */
const REACH = 1.3;

/** The space between neighbors, in pixels. */
const GAP = 1;
/** How many times the packing is improved. */
const ROUNDS = 150;
/** How easily sizes give while packing, and how hard they hold on to what the wave gave them at first. */
const GIVE = 0.3;
const KEEP = 0.05;

/**
 * Avatars beside, above and below each other always touch, unless both are off the screen. Others only must not overlap:
 * checking the nearest is enough.
 */
export const touching: [number, number][] = [];
const nearby: [number, number][] = [];
places.forEach(([row, column], i) => {
  for (let j = i + 1; j < places.length; j++) {
    const [down, across] = [places[j][0] - row, Math.abs(places[j][1] - column)];
    const onScreen = ([row, column]: readonly [number, number]) => row >= 0 && row < ROWS && column >= 0 && column < COLUMNS;
    if (down + across === 1 && (onScreen(places[i]) || onScreen(places[j]))) touching.push([i, j]);
    else if (down <= 1 && across <= 1) nearby.push([i, j]);
  }
});

export type Circle = { x: number; y: number; r: number; /** 0 in a trough, 1 at the top of the crest. */ height: number };

const mod = (n: number, by: number) => ((n % by) + by) % by;

/** How wide a seat is on a screen of this size. Everything is measured in these. */
export const seatSize = (width: number, height: number) => Math.min(width / COLUMNS, height / ROWS);

/** Which message is out, if any. It comes out as the crest arrives and goes before it has moved on. */
export function speaking(time: number) {
  const turn = Math.round(time / TURN);
  const into = time / TURN - turn;
  return into > -0.24 && into < 0.34 ? mod(turn, seats.length) : undefined;
}

/** Moves some avatars together, so the biggest ones are where they'd like to be. `lead` counts extra, by `pull`. */
function anchor(line: Circle[], axis: "x" | "y", likes: (circle: Circle, i: number) => number, lead?: Circle, pull = 0) {
  let [sum, weights] = [0, 0];
  line.forEach((circle, i) => {
    const weight = 0.01 + circle.height ** 2 + (circle === lead ? pull : 0);
    sum += weight * (likes(circle, i) - circle[axis]);
    weights += weight;
  });
  for (const circle of line) circle[axis] += sum / weights;
}

/**
 * Where every avatar is at a time in seconds. The wave says how big each one is, and they're packed 1px apart around
 * whoever is biggest, who stays on the screen while others are pushed off it. It only depends on the time, so any moment
 * can be drawn on its own.
 */
export function wave(time: number, width: number, height: number): Circle[] {
  // The crest all but stops at whoever's speaking, so they stay the biggest while you read.
  const turns = Math.round(time / TURN);
  const into = time / TURN - turns;
  const at = turns + (Math.sign(into) * Math.abs(2 * into) ** HOLD) / 2;
  const [from, part] = [Math.floor(at), at - Math.floor(at)];
  const [left, right] = [seats[mod(from, seats.length)][1], seats[mod(from + 1, seats.length)][1]];
  const crest = { row: 2 * at + 2, column: left + (right - left) * part * part * (3 - 2 * part) };

  const seat = seatSize(width, height);
  const circles = places.map(([row, column]): Circle => {
    // The nearest crest, above or below.
    const down = mod(row - crest.row + WAVELENGTH / 2, WAVELENGTH) - WAVELENGTH / 2;
    const up = Math.exp(-(down ** 2 + (column - crest.column) ** 2) / REACH ** 2);
    return { x: 0, y: 0, r: seat * (SMALL + (BIG - SMALL) * up), height: up };
  });

  const wants = circles.map(({ r }) => r);

  // Their own seat, or as close to it as they can be without leaving the screen.
  const inside = (center: number, r: number, size: number) => Math.min(size - r - GAP, Math.max(r + GAP, center));
  const likesX = ({ r }: Circle, column: number) => {
    const home = width / 2 + (column + 0.5 - COLUMNS / 2) * seat;
    return column < 0 || column >= COLUMNS ? home : inside(home, r, width);
  };
  const likesY = ({ r }: Circle, row: number) => {
    const home = height / 2 + (row + 0.5 - ROWS / 2) * seat;
    return row < 0 || row >= ROWS ? home : inside(home, r, height);
  };

  // Start with every row and every column side by side, which is close already.
  for (let row = 0; row < TALL; row++) {
    const line = circles.slice(row * WIDE, (row + 1) * WIDE);
    line.forEach((circle, i) => i && (circle.x = line[i - 1].x + line[i - 1].r + circle.r + GAP));
    anchor(line, "x", (circle, i) => likesX(circle, i - 1));
  }
  for (let column = 0; column < WIDE; column++) {
    const line = circles.filter((_, i) => i % WIDE === column);
    line.forEach((circle, i) => i && (circle.y = line[i - 1].y + line[i - 1].r + circle.r + GAP));
    anchor(line, "y", (circle, i) => likesY(circle, i - 1));
  }

  // Then move them in pairs, again and again, until all neighbors are a gap apart.
  const settle = (a: Circle, b: Circle, touch: boolean) => {
    const [dx, dy, apart] = [b.x - a.x, b.y - a.y, a.r + b.r + GAP];
    const squared = dx * dx + dy * dy;
    if (!squared || (!touch && squared >= apart * apart)) return;
    const distance = Math.sqrt(squared);
    // The bigger one holds its size, and the smaller one gives.
    const [giveA, giveB] = [GIVE * (1 - a.height), GIVE * (1 - b.height)];
    const move = (distance - apart) / (2 + giveA + giveB);
    const [x, y] = [(dx / distance) * move, (dy / distance) * move];
    a.x += x;
    a.y += y;
    b.x -= x;
    b.y -= y;
    a.r += giveA * move;
    b.r += giveB * move;
  };
  for (let round = 0; round < ROUNDS; round++) {
    const keep = KEEP * (1 - round / ROUNDS) ** 2;
    circles.forEach((circle, i) => (circle.r += (wants[i] - circle.r) * keep));
    for (const [a, b] of touching) settle(circles[a], circles[b], true);
    for (const [a, b] of nearby) settle(circles[a], circles[b], false);
  }

  // Whoever's speaking decides where everyone ends up. Their pull fades between turns, so nothing jumps.
  const [row, column] = seats[mod(turns, seats.length)];
  const speaker = circles[placeOf(row, column)];
  const pull = 150 * (1 - Math.abs(2 * into)) ** 2;
  anchor(circles, "x", (circle, i) => likesX(circle, places[i][1]), speaker, pull);
  anchor(circles, "y", (circle, i) => likesY(circle, places[i][0]), speaker, pull);
  return circles;
}
