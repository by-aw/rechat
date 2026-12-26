import type { Renderer } from "@/gl/renderer";

/** Figma's texture effect: letters pushed around by noise. Sizes are in the units of the letters. */
export type Texture = {
  /** How big the noise is, across and down. */
  size: [number, number];
  /** How far it pushes things. */
  radius: number;
  octaves: number;
  /** A different number gives different noise. */
  seed: number;
  /** How far the noise has moved. */
  drift: [number, number];
  /** For louder and quieter stretches: where they've got to, how far apart they are, and how loud the quiet is. */
  swell?: [at: number, length: number, quiet: number];
  /** Inside the letters, their edge, and the edge of a second copy behind, `shift` above. Display P3, 0 to 1. */
  fill: number[];
  edge: number[];
  back?: number[];
  shift?: number;
};

type Area = { x: number; y: number; width: number; height: number };

/** Draws the letters with their texture. False if it can't be done here. */
export function drawTexture(gl: Renderer, letters: WebGLTexture, area: Area, t: Texture, target: CanvasRenderingContext2D) {
  return gl.draw(target, FRAGMENT, { letters }, {
    area: [area.x, area.y, area.width, area.height],
    pixel: area.width / target.canvas.width,
    size: t.size,
    drift: t.drift,
    radius: t.radius,
    octaves: t.octaves,
    seed: t.seed,
    swell: t.swell ?? [0, 0, 1],
    fill: t.fill,
    edge: t.edge,
    back: t.back ? [...t.back, 1] : [0, 0, 0, 0],
    shift: t.shift ?? 0,
  });
}

const FRAGMENT = `#version 300 es
precision highp float;
precision highp int;
in vec2 uv;
out vec4 result;
// Red is the inside of the letters, and green is their edge.
uniform sampler2D letters;
uniform vec4 area, back;
uniform vec3 fill, edge, swell;
uniform vec2 size, drift;
uniform float radius, pixel, shift;
uniform int octaves;
uniform uint seed;

vec2 gradient(ivec2 p, uint channel) {
  uint h = uint(p.x) * 374761393u + uint(p.y) * 668265263u + (channel + seed * 8u) * 2246822519u;
  h = (h ^ (h >> 13)) * 1274126177u;
  h ^= h >> 16;
  float a = float(h & 65535u) * 6.2831853 / 65536.;
  return vec2(cos(a), sin(a));
}

float perlin(vec2 p, uint channel) {
  ivec2 i = ivec2(floor(p));
  vec2 f = fract(p), s = f * f * (3. - 2. * f);
  return mix(
    mix(dot(gradient(i, channel), f), dot(gradient(i + ivec2(1, 0), channel), f - vec2(1, 0)), s.x),
    mix(dot(gradient(i + ivec2(0, 1), channel), f - vec2(0, 1)), dot(gradient(i + ivec2(1, 1), channel), f - vec2(1, 1)), s.x),
    s.y);
}

vec2 push(vec2 p) {
  vec2 q = (p - drift) / size, n = vec2(0.);
  float share = 1.;
  for (int i = 0; i < octaves; i++) {
    n += share * vec2(perlin(q, uint(i) * 2u), perlin(q, uint(i) * 2u + 1u));
    q *= 2.;
    share /= 2.;
  }
  if (swell.y > 0.) {
    // Two swells of different lengths, so the loud parts don't come round evenly.
    float s = (p.x - swell.x) * 6.2831853 / swell.y;
    n *= mix(swell.z, 1.15, .5 + .325 * sin(s) + .175 * sin(s * 1.7 + 1.));
  }
  return n * radius;
}

vec4 over(vec4 under, vec4 top) { return top + under * (1. - top.a); }

vec4 layer(vec2 p, vec3 line) {
  vec2 c = texture(letters, (p + push(p) - area.xy) / area.zw).rg;
  return over(vec4(fill, 1.) * c.r, vec4(line, 1.) * c.g);
}

void main() {
  vec2 p = area.xy + uv * area.zw;
  vec4 sum = vec4(0.);
  // Four samples a pixel keep the thin spikes from shimmering.
  for (int i = 0; i < 4; i++) {
    vec2 q = p + (vec2(float(i), float((i * 2) % 4 + i / 2)) * .25 - .375) * pixel;
    vec4 front = layer(q, edge);
    sum += back.a > 0. && front.a < 1. ? over(layer(q + vec2(0., shift), back.rgb), front) : front;
  }
  result = sum / 4.;
}`;
