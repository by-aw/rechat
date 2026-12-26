import { SPAGHETTI_WESTERN } from "./brushes";
import type { Contour, Point } from "./outline";

const round = (n: number) => Math.round(n * 10) / 10;

/** The same random numbers every time, so a word looks the same on every render. */
function random(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The line that holds `s`, where `s` is a distance along the contour. */
function segment({ distance }: Contour, s: number) {
  let low = 0;
  let high = distance.length - 2;
  while (low < high) {
    const mid = (low + high + 1) >> 1;
    if (distance[mid] <= s) low = mid;
    else high = mid - 1;
  }
  return low;
}

function direction({ points, distance }: Contour, i: number): Point {
  const d = distance[i + 1] - distance[i];
  return [(points[i + 1][0] - points[i][0]) / d, (points[i + 1][1] - points[i][1]) / d];
}

/**
 * Dabs along the outlines, spread at random over `variants` differently turned dabs.
 * Each gets a list of x, y, x, y...
 * `wobble` is how far the line of dabs wanders to either side of the outline.
 */
export function scatter(contours: Contour[], gap: number, variants: number, wobble = 0) {
  const next = random(7);
  const dabs = Array.from({ length: variants }, (): number[] => []);
  for (const contour of contours) {
    const count = Math.max(1, Math.round(contour.length / gap));
    // The line heads for a new offset every 13 units or so, going back to the first at the end.
    const turns = Math.max(3, Math.round(contour.length / 13));
    const offsets = Array.from({ length: turns }, () => (next() * 2 - 1) * wobble);
    for (let k = 0; k < count; k++) {
      const s = ((k + (next() - 0.5) * 0.3 + 1) % count) * (contour.length / count);
      const i = segment(contour, s);
      const [dx, dy] = direction(contour, i);
      const [x, y] = contour.points[i];
      const t = s - contour.distance[i];
      const turn = (s / contour.length) * turns;
      const from = offsets[Math.floor(turn) % turns];
      const to = offsets[(Math.floor(turn) + 1) % turns];
      const off = from + (to - from) * (turn % 1);
      dabs[Math.floor(next() * variants)].push(round(x + dx * t - dy * off), round(y + dy * t + dx * off));
    }
  }
  return dabs;
}

/** The Spaghetti Western brush stretched once around every outline, as one path to fill. */
export function stretch(contours: Contour[], width: number) {
  let d = "";
  for (const contour of contours) {
    for (const strip of SPAGHETTI_WESTERN) {
      const shape: Point[] = [];
      strip.forEach(([u, v], k) => {
        const [pu, pv] = strip[(k || strip.length) - 1];
        bend(contour, pu * contour.length, pv * width, u * contour.length, v * width, shape);
      });
      d += `M${shape.map(([x, y]) => `${round(x)} ${round(y)}`).join("L")}Z`;
    }
  }
  return d;
}

/** Adds one edge of a strip, from (s0, v0) to (s1, v1), following every turn of the outline on the way. */
function bend(contour: Contour, s0: number, v0: number, s1: number, v1: number, out: Point[]) {
  const { points, distance } = contour;
  const last = points.length - 2;
  const wrap = (s: number) => ((s % contour.length) + contour.length) % contour.length;
  const from = segment(contour, wrap(s0));
  const to = segment(contour, wrap(s1));

  // Strips stay within one lap of the outline, so the turns between two points are simply in order.
  if (from !== to && Math.abs(s1 - s0) < contour.length / 2) {
    const forward = s1 > s0;
    for (let i = from; i !== to; ) {
      const corner = forward ? (i === last ? 0 : i + 1) : i;
      const before = direction(contour, corner === 0 ? last : corner - 1);
      const after = direction(contour, corner);
      let s = distance[corner];
      if (forward && s < s0 && corner === 0) s += contour.length;
      const v = v0 + (v1 - v0) * Math.min(1, Math.max(0, (s - s0) / (s1 - s0)));
      // Where the two offset lines meet, held back on sharp corners.
      const k = v / Math.max(0.5, 1 + before[0] * after[0] + before[1] * after[1]);
      out.push([points[corner][0] - (before[1] + after[1]) * k, points[corner][1] + (before[0] + after[0]) * k]);
      i = forward ? (i === last ? 0 : i + 1) : i === 0 ? last : i - 1;
    }
  }

  const s = wrap(s1);
  const [dx, dy] = direction(contour, to);
  const t = s - distance[to];
  out.push([points[to][0] + dx * t - dy * v1, points[to][1] + dy * t + dx * v1]);
}
