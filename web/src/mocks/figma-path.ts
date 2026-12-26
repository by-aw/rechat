/** An SVG path taken apart, so its points can be moved like in Figma's vector edit mode. Only absolute M, L, C, Q and Z. */
export type Command = { type: "M" | "L" | "C" | "Q" | "Z"; points: number[] };

/** Points that sit on top of each other, as command indexes. They move as one, so pieces of a shape stay joined. */
export type Weld = { members: number[]; x: number; y: number };

export function parsePath(d: string): Command[] {
  return [...d.matchAll(/([MLCQZ])([^MLCQZ]*)/g)].map(([, type, numbers]) => ({
    type: type as Command["type"],
    points: (numbers.match(/-?\d*\.?\d+(?:e-?\d+)?/g) ?? []).map(Number),
  }));
}

export function toPath(commands: Command[]) {
  return commands.map(({ type, points }) => type + points.map((n) => n.toFixed(1)).join(" ")).join("");
}

/** Where a command ends: its point on the outline. */
const end = ({ points }: Command) => [points[points.length - 2], points[points.length - 1]] as const;

/** Every point on the outline, with the ones closer than `reach` welded together. */
export function welds(commands: Command[], reach = 1.5): Weld[] {
  const found: Weld[] = [];
  commands.forEach((command, i) => {
    if (command.type === "Z") return;
    const [x, y] = end(command);
    const same = found.find((weld) => Math.hypot(weld.x - x, weld.y - y) < reach);
    if (same) same.members.push(i);
    else found.push({ members: [i], x, y });
  });
  return found;
}

/** The path with each weld moved by its offset. A point's curve handles go with it. */
export function moved(commands: Command[], groups: Weld[], offsets: Float32Array): Command[] {
  const out = commands.map(({ type, points }) => ({ type, points: points.slice() }));
  groups.forEach(({ members }, g) => {
    const [dx, dy] = [offsets[g * 2], offsets[g * 2 + 1]];
    if (!dx && !dy) return;
    for (const i of members) {
      const { type, points } = out[i];
      points[points.length - 2] += dx;
      points[points.length - 1] += dy;
      if (type === "C") {
        points[2] += dx;
        points[3] += dy;
      }
      const next = out[i + 1];
      if (next?.type === "C") {
        next.points[0] += dx;
        next.points[1] += dy;
      }
    }
  });
  return out;
}

/**
 * A dot at each place, as one path: lines too short to see, which a square line cap turns into squares. With a stroke
 * that doesn't scale, they stay the same size on screen whatever the drawing's size.
 */
export function dots(places: Iterable<readonly [number, number]>) {
  let d = "";
  for (const [x, y] of places) d += `M${x.toFixed(1)} ${y.toFixed(1)}h0.01`;
  return d;
}
