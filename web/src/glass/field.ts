import { shapes, type ShapeName } from "./shapes";

/** Room around the shape in its textures, next to the shape's own size. */
export const PADDING = 1.16;
/** A depth from Figma, next to the size of the shape it's on. */
export const deep = (depth: number) => depth / 1140.6;
/** How far in from the edge the bending stops, in depths. */
const RIM = 0.602;
/** Gaps this narrow don't count as edges, and the rest are softened by this much. In depths. */
export const CLOSE = 0.18;
const SOFTEN = 0.083;

const SIZE = 384;
const FAR = 1e9;

/** The shape in white on black, centered. */
export function drawShape(name: ShapeName, size: number) {
  const { d, width, height } = shapes[name];
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const context = canvas.getContext("2d", { willReadFrequently: size === SIZE })!;
  context.fillRect(0, 0, size, size);
  const scale = size / (Math.max(width, height) * PADDING);
  context.setTransform(scale, 0, 0, scale, (size - width * scale) / 2, (size - height * scale) / 2);
  context.fillStyle = "#fff";
  context.fill(new Path2D(d));
  return canvas;
}

/** How far each point is from the shape's edge: 0 at the edge, and 1 from where nothing bends. */
export function field(name: ShapeName, figmaDepth: number, close = CLOSE) {
  const { data } = drawShape(name, SIZE).getContext("2d")!.getImageData(0, 0, SIZE, SIZE);
  const depth = (deep(figmaDepth) / PADDING) * SIZE;
  const inside = (i: number) => data[i * 4] > 127;

  // Grow the shape and shrink it back, which closes the thin gaps.
  const toShape = distances(inside);
  const toOutside = distances((i) => toShape[i] >= close * depth);
  const toEdge = distances((i) => !inside(i) && toOutside[i] <= close * depth);
  return soften(toEdge, SOFTEN * depth).map((d) => Math.min(1, d / (RIM * depth)));
}

/** How far each point is from the nearest one that's `on`, by Felzenszwalb and Huttenlocher's method. */
function distances(on: (i: number) => boolean) {
  const grid = Float64Array.from({ length: SIZE * SIZE }, (_, i) => (on(i) ? 0 : FAR));
  const line = new Float64Array(SIZE);
  const at = new Int32Array(SIZE);
  const from = new Float64Array(SIZE + 1);

  const pass = (start: number, step: number) => {
    for (let i = 0; i < SIZE; i++) line[i] = grid[start + i * step];
    let k = 0;
    at[0] = 0;
    from[0] = -Infinity;
    from[1] = Infinity;
    for (let q = 1; q < SIZE; q++) {
      const cross = () => (line[q] + q * q - line[at[k]] - at[k] * at[k]) / (2 * (q - at[k]));
      let s = cross();
      while (s <= from[k]) {
        k--;
        s = cross();
      }
      at[++k] = q;
      from[k] = s;
      from[k + 1] = Infinity;
    }
    k = 0;
    for (let i = 0; i < SIZE; i++) {
      while (from[k + 1] < i) k++;
      grid[start + i * step] = (i - at[k]) ** 2 + line[at[k]];
    }
  };
  for (let x = 0; x < SIZE; x++) pass(x, SIZE);
  for (let y = 0; y < SIZE; y++) pass(y * SIZE, 1);
  return Float32Array.from(grid, Math.sqrt);
}

/** A Gaussian blur. */
function soften(grid: Float32Array, sigma: number) {
  const reach = Math.ceil(sigma * 3);
  const weights = Array.from({ length: reach * 2 + 1 }, (_, i) => Math.exp(-((i - reach) ** 2) / (2 * sigma * sigma)));
  const total = weights.reduce((a, b) => a + b);
  const blur = (source: Float32Array, dx: number, dy: number) =>
    source.map((_, i) => {
      const x = i % SIZE;
      const y = (i - x) / SIZE;
      let sum = 0;
      for (let k = -reach; k <= reach; k++) {
        const u = Math.min(SIZE - 1, Math.max(0, x + k * dx));
        const v = Math.min(SIZE - 1, Math.max(0, y + k * dy));
        sum += source[v * SIZE + u] * weights[k + reach];
      }
      return sum / total;
    });
  return blur(blur(grid, 1, 0), 0, 1);
}
