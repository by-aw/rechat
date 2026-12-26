import { PADDING } from "./field";

const f = (n: number) => n.toFixed(6);

/**
 * Figma's glass, worked out from how it renders: near the edge of the shape, what's behind is pulled away from
 * the shape's middle, and red is pulled further than blue. This is with refraction, splay and dispersion
 * all at 100, and no frost or light.
 */
export const GLASS = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 result;
// The word, the shape, and how far each point of the shape is from its edge.
uniform sampler2D letters, shape, field;
uniform vec4 area;
uniform vec3 fill;
// The glass's own color, if it has one, and the color of the light in it. The letters then stay sharp on top.
uniform vec4 body;
uniform vec3 glow;
// How far the light in filled glass stays from the letters.
uniform float halo;
uniform vec2 center;
// Depth and outline are next to the size of the shape.
uniform float size, turn, depth, refraction, dispersion, curve, outline;

const int WAVES = 9;

float covered(vec2 at) { return texture(shape, at / ${f(PADDING)} + .5).r; }

/** 1 next to the letters, fading to 0 at the edge of the halo. */
float close() {
  if (halo <= 0.) return 0.;
  vec2 near = vec2(0.);
  for (int i = 0; i < 16; i++) {
    float angle = float(i) * .3927;
    vec2 way = vec2(cos(angle), sin(angle)) * halo / area.zw;
    near = max(near, vec2(texture(letters, uv + way).r, texture(letters, uv + way * .5).r));
  }
  return (near.x + near.y) / 2.;
}

void main() {
  vec2 p = area.xy + uv * area.zw;
  vec2 out_ = (p - center) / size;
  vec2 at = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * out_;
  float plain = texture(letters, uv).r;
  float glass = all(lessThan(abs(at), vec2(${f(PADDING / 2)}))) ? covered(at) : 0.;
  vec3 seen = vec3(plain);

  if (glass > 0.) {
    float inward = texture(field, at / ${f(PADDING)} + .5).r;
    float bend = pow(max(0., 1. - inward), curve);
    float pull = .979 * depth * refraction * bend * sqrt(length(out_) * 2.);
    vec2 step_ = -normalize(out_ + 1e-6) * pull * size / area.zw;
    vec3 sum = vec3(0.), total = vec3(0.);
    for (int i = 0; i < WAVES; i++) {
      float wave = float(i) / float(WAVES - 1);
      vec3 light = max(vec3(0.), 1. - abs(wave - vec3(.15, .5, .85)) / .36);
      sum += light * texture(letters, uv + step_ * mix(1. + .52 * dispersion, 1., wave)).r;
      total += light;
    }
    sum /= total;

    // A fine dark line sets the glass apart from the letters next to it. The thin gaps and the ends around the middle don't have one.
    vec2 e = vec2(outline, 0.);
    float edge = min(min(covered(at + e), covered(at - e)), min(covered(at + e.yx), covered(at - e.yx)));
    if (outline > 0. && inward < .35 && length(out_) > .15) sum *= smoothstep(.2, .8, edge);
    seen = mix(seen, sum, glass);
  }
  if (body.a > 0.) seen *= 1. - close();
  float light = max(seen.r, max(seen.g, seen.b));
  if (body.a > 0.) result = mix(vec4(glow * seen + body.rgb * (1. - light), 1.) * glass, vec4(fill, 1.), plain);
  else result = vec4(fill * seen, light);
}`;
