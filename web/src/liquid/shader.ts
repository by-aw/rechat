/** The most sheets of glass and layers behind them that one scene can have. */
export const PANES = 8;
export const LAYERS = 3;

/**
 * The glass of iOS 26, for sheets with round corners. Lengths are in pixels, and `unit` is how many make a CSS pixel.
 *
 * - The edge is a rounded bevel that bends what's behind it inward, more the closer to the rim, with red bent
 *   a little further than blue. The middle is flat.
 * - What's seen through it is frosted, dimmed and a bit more vivid.
 * - Light comes from the top left at 45 degrees, so the rim shines there and, less, at the bottom right where it
 *   comes back out. The other two corners stay dark. (In iOS 27 it's the top and bottom instead.)
 * - It casts a soft shadow, and lights up around a finger.
 */
export const LIQUID = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 result;
uniform sampler2D layer0, layer1, layer2;
// Each layer's size, then where its top left is.
uniform vec4 tiles[${LAYERS}];
// How far it's turned, and whether it repeats across and down.
uniform vec4 turns[${LAYERS}];
uniform int layers;
uniform vec3 ground;
uniform vec2 size;
uniform float unit;
// Each sheet's middle and half its size.
uniform vec4 rects[${PANES}];
// Corner radius, frost, how much it dims, and how much the rim bends.
uniform vec4 looks[${PANES}];
// A color it's filled with, and how much.
uniform vec4 tints[${PANES}];
// Where it's touched, how pressed it is, and how solid.
uniform vec4 touches[${PANES}];
uniform int panes;

const vec2 LIGHT = vec2(-.7071, -.7071);
// How wide the bevel gets and how thick the glass is, in CSS pixels, and how much slower light is in it.
const float BEVEL = 20.;
const float THICK = 30.;
const float INDEX = 1.5;

vec4 layer(int i, vec2 p, float lod) {
  vec4 tile = tiles[i];
  float a = turns[i].x;
  vec2 q = mat2(cos(a), -sin(a), sin(a), cos(a)) * (p - tile.zw - tile.xy * .5) / tile.xy + .5;
  vec4 c = i == 0 ? textureLod(layer0, q, lod) : i == 1 ? textureLod(layer1, q, lod) : textureLod(layer2, q, lod);
  if ((turns[i].y < .5 && abs(q.x - .5) > .5) || (turns[i].z < .5 && abs(q.y - .5) > .5)) c = vec4(0.);
  return c;
}

vec3 scene(vec2 p, float lod) {
  vec3 c = ground;
  for (int i = 0; i < ${LAYERS}; i++) {
    if (i >= layers) break;
    vec4 top = layer(i, p, lod);
    c = top.rgb + c * (1. - top.a);
  }
  return c;
}

vec3 frosted(vec2 p, float radius) {
  if (radius < .75) return scene(p, 0.);
  float lod = max(0., log2(radius) - .6);
  vec3 sum = scene(p, lod) * 2.;
  for (int i = 0; i < 6; i++) {
    float a = float(i) * 1.0472 + .5;
    sum += scene(p + vec2(cos(a), sin(a)) * radius * .75, lod);
  }
  return sum / 8.;
}

float box(vec2 q, vec2 half_, float r) {
  vec2 d = abs(q) - half_ + r;
  return length(max(d, 0.)) + min(max(d.x, d.y), 0.) - r;
}

/** Which way is out, at the nearest edge. */
vec2 outward(vec2 q, vec2 half_, float r) {
  vec2 d = abs(q) - half_ + r;
  vec2 n = d.x > 0. && d.y > 0. ? normalize(d) : d.x > d.y ? vec2(1., 0.) : vec2(0., 1.);
  return n * vec2(q.x < 0. ? -1. : 1., q.y < 0. ? -1. : 1.);
}

void main() {
  vec2 p = uv * size;
  vec3 color = scene(p, 0.);

  for (int i = 0; i < ${PANES}; i++) {
    if (i >= panes) break;
    float d = box(p - rects[i].xy - vec2(0., 6. * unit), rects[i].zw, looks[i].x);
    color *= 1. - .18 * touches[i].w * exp(-max(d, 0.) / (13. * unit));
  }

  for (int i = 0; i < ${PANES}; i++) {
    if (i >= panes) break;
    vec4 look = looks[i];
    vec2 q = p - rects[i].xy;
    float d = box(q, rects[i].zw, look.x);
    if (d > 1.) continue;
    float t = -d;
    vec2 n = outward(q, rects[i].zw, look.x);

    // The bevel is a quarter of a squircle, standing up. Light bends where it's steep, by Snell's law.
    float bevel = min(look.x, BEVEL * unit);
    float k = 1. - clamp(t / bevel, 0., 1.);
    float k4 = k * k * k * k;
    float tilt = atan(k * k * k / pow(max(1. - k4, .02), .75));
    float bend = tilt - asin(sin(tilt) / INDEX);
    float pull = tan(bend) * (pow(1. - k4, .25) * bevel + THICK * unit) * look.w;
    vec2 way = -n * pull;

    vec3 seen;
    if (pull > .5 * unit) {
      seen = vec3(frosted(p + way * 1.05, look.y).r, frosted(p + way, look.y).g, frosted(p + way * .95, look.y).b);
    } else seen = frosted(p + way, look.y);

    float luma = dot(seen, vec3(.2126, .7152, .0722));
    seen = max(mix(vec3(luma), seen, 1.3), 0.);
    seen = mix(seen, vec3(.105, .105, .115), look.z);
    seen = mix(seen, tints[i].rgb * (.82 + .3 * luma), tints[i].a);

    float facing = dot(n, LIGHT);
    float lit = pow(max(facing, 0.), 2.2) + .6 * pow(max(-facing, 0.), 2.2);
    float rim = 1. - smoothstep(.5 * unit, 1.9 * unit, t);
    seen += rim * (.07 + .95 * lit);
    seen += k * k * k * (.03 + .2 * lit);

    vec2 from = q - touches[i].xy;
    seen += touches[i].z * (.05 + .2 * exp(-dot(from, from) / pow(70. * unit, 2.)));

    color = mix(color, seen, clamp(.5 - d, 0., 1.) * touches[i].w);
  }
  result = vec4(color, 1.);
}`;
