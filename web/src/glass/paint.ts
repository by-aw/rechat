import { p3 } from "@/gl/color";
import { renderer, type Renderer } from "@/gl/renderer";
import type { Paint } from "@/gl/use-painting";
import type { Color } from "@/text/effects";
import { CLOSE, deep, drawShape, field } from "./field";
import type { GlassSettings } from "./settings";
import { GLASS } from "./shader";
import type { ShapeName } from "./shapes";

/** Everything needed to draw a word under glass. Sizes are in the units of the letters. */
export type Drawing = {
  /** The letters, as an SVG path. */
  letters: string;
  /** The middle of the glass, and how wide it is. */
  center: [number, number];
  size: number;
  /** The letters with room around them for the glass to pull them into. */
  area: { x: number; y: number; width: number; height: number };
  settings: GlassSettings;
  /** Fills the glass with a color, and keeps the letters sharp on top of it. */
  body?: Color;
  /** The color of the light in filled glass. */
  glow?: Color;
  /** How far the light in filled glass stays from the letters. */
  halo?: number;
  /** Gaps up to twice this wide don't count as edges. In depths. */
  close?: number;
  /** Rocks this many degrees each way instead of turning all the way round. */
  sway?: number;
};

/** Textures that are made once for every word that uses them. The oldest goes when there are too many. */
const made = new WeakMap<Renderer, Map<string, WebGLTexture>>();
const MOST = 12;

function once(gl: Renderer, key: string, make: () => HTMLCanvasElement | Float32Array) {
  if (!made.has(gl)) made.set(gl, new Map());
  const textures = made.get(gl)!;
  let texture = textures.get(key);
  if (!texture) {
    texture = gl.upload(make());
    if (textures.size >= MOST) {
      const [oldest, old] = textures.entries().next().value!;
      gl.gl.deleteTexture(old);
      textures.delete(oldest);
    }
  } else textures.delete(key);
  textures.set(key, texture);
  return texture;
}

const shapeOf = (gl: Renderer, name: ShapeName) => once(gl, name, () => drawShape(name, 2048));
const fieldOf = (gl: Renderer, name: ShapeName, depth: number, close: number) =>
  once(gl, `${name} ${depth} ${close}`, () => field(name, depth, close));

export function prepare({ letters, center, size, area, settings, body, glow = settings.color, halo = 0, close = CLOSE, sway }: Drawing, width: number, height: number): Paint {
  const { color, shape, depth, refraction, dispersion, curve, outline, angle, turn } = settings;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d")!;
  context.fillRect(0, 0, width, height);
  context.setTransform(width / area.width, 0, 0, height / area.height, (-area.x * width) / area.width, (-area.y * height) / area.height);
  context.fillStyle = "#fff";
  context.fill(new Path2D(letters));

  const fill = p3(color);
  const solid = body ? [...p3(body), 1] : [0, 0, 0, 0];
  const light = p3(glow);
  let owner: Renderer | undefined;
  let word: WebGLTexture | undefined;
  const paint: Paint = (target, time = 0) => {
    const gl = renderer("glass");
    if (!gl) return false;
    if (owner !== gl) word = gl.upload(canvas);
    owner = gl;
    const textures = { letters: word!, shape: shapeOf(gl, shape), field: fieldOf(gl, shape, depth, close) };
    return gl.draw(target, GLASS, textures, {
      area: [area.x, area.y, area.width, area.height],
      fill,
      body: solid,
      glow: light,
      halo,
      center,
      size,
      depth: deep(depth),
      refraction,
      dispersion,
      curve,
      outline: deep(outline),
      // In Figma the shape is turned a quarter to the left.
      turn: (angle / 360 + (sway ? (sway / 360) * Math.sin((time / turn) * 2 * Math.PI) : time / turn) - 0.25) * 2 * Math.PI,
    });
  };
  paint.free = () => word && owner?.gl.deleteTexture(word);
  return paint;
}
