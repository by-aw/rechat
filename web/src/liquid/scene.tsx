"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { css, p3 } from "@/gl/color";
import { renderer, type Renderer } from "@/gl/renderer";
import type { Color } from "@/text/effects";
import { LAYERS, LIQUID, PANES } from "./shader";

/**
 * Something behind the glass, as the inside of an SVG. Lengths are in hundredths of the screen's width.
 * It can drift, turn around its own middle, and repeat in every direction.
 */
export type Layer = {
  svg: string;
  width: number;
  height: number;
  /** Where its top left starts. `y` is down from the top of the screen, or from its `middle` or `bottom`. */
  x?: number;
  y?: number;
  from?: "top" | "middle" | "bottom";
  /** How far it drifts each second. */
  dx?: number;
  dy?: number;
  /** Degrees it turns each second. */
  spin?: number;
  /** Just `across` for a line that runs sideways. */
  repeat?: boolean | "across";
};

type Props = {
  layers: Layer[];
  /** The color behind everything. */
  ground?: Color;
  animate: boolean;
  children: ReactNode;
};

/** How each kind of glass looks: frost in CSS pixels, how much it dims, and how much its rim bends. */
const kinds = { regular: [7, 0.42, 1], clear: [1.5, 0.1, 1.15] } as const;

const tones = new Map<string, number[]>();
const tone = (color: Color) => tones.get(color) ?? (tones.set(color, p3(color)), tones.get(color)!);

/** A layer as a picture a canvas can draw, with the brand colors filled in. */
function picture({ svg, width, height }: Layer, pixels: number) {
  const image = new Image();
  const inner = svg.replace(/var\(--color-([a-z]+)\)/g, (_, name: Color) => css(name));
  const wide = Math.round((width / 100) * pixels);
  const tall = Math.round((height / 100) * pixels);
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${wide}" height="${tall}" viewBox="0 0 ${width} ${height}">${inner}</svg>`,
  )}`;
  return image.decode().then(() => {
    const canvas = document.createElement("canvas");
    canvas.width = wide;
    canvas.height = tall;
    canvas.getContext("2d", { colorSpace: "display-p3" })!.drawImage(image, 0, 0, wide, tall);
    return canvas;
  });
}

const baseOf = (from: Layer["from"]) => (from === "middle" ? "50cqh" : from === "bottom" ? "100cqh" : "0px");

/**
 * A screen with iOS 26 glass in it. Anything inside with `data-glass` becomes a sheet of glass, wherever CSS puts it
 * and whatever size and corners it has, and bends the layers behind it. Up to eight sheets and three layers.
 * Text and everything else inside is drawn on top as usual.
 */
export function LiquidScene({ layers, ground = "black", animate, children }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const within = root.current;
    const target = canvas?.getContext("2d", { colorSpace: "display-p3" });
    if (!canvas || !within || !target) return;

    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    const some = layers.slice(0, LAYERS);
    let tiles: HTMLCanvasElement[] | undefined;
    let textures: WebGLTexture[] | undefined;
    let owner: Renderer | undefined;
    let loading = 0;
    let madeFor = 0;
    let visible = false;
    let gone = false;
    let request = 0;
    let busy = 0;
    let start: number | undefined;

    const free = () => {
      textures?.forEach((texture) => owner?.gl.deleteTexture(texture));
      textures = undefined;
    };

    const draw = (now: number) => {
      const scale = Math.min(devicePixelRatio, 2);
      const width = Math.round(canvas.clientWidth * scale);
      const height = Math.round(canvas.clientHeight * scale);
      if (!width || !height) return;
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      // The layers are drawn again for a new width. The old ones stay up, stretched, until they're ready.
      if (loading !== width && madeFor !== width) {
        loading = width;
        Promise.all(some.map((layer) => picture(layer, width))).then(
          (made) => {
            if (gone || loading !== width) return;
            madeFor = width;
            tiles = made;
            free();
            wake();
          },
          () => {},
        );
      }
      if (!tiles) return;
      const gl = renderer("liquid");
      if (!gl) return;
      if (owner !== gl || !textures) textures = tiles.map((tile) => gl.upload(tile, true));
      owner = gl;

      const moving = animate && !calm.matches;
      const time = moving ? (now - (start ??= now)) / 1000 : 0;
      const u = width / 100;
      const tall = (100 * height) / width;
      const frame = canvas.getBoundingClientRect();
      const per = width / frame.width;
      const zoom = frame.width / canvas.clientWidth;

      const rects: number[] = [];
      const looks: number[] = [];
      const tints: number[] = [];
      const touches: number[] = [];
      let count = 0;
      for (const sheet of within.querySelectorAll<HTMLElement>("[data-glass]")) {
        if (count === PANES) break;
        const box = sheet.getBoundingClientRect();
        if (!box.width || !box.height || !sheet.offsetWidth) continue;
        const style = getComputedStyle(sheet);
        const solid = Number(style.opacity);
        if (!solid) continue;
        const grow = box.width / sheet.offsetWidth;
        const halves = [(box.width / 2) * per, (box.height / 2) * per];
        const [frost, dim, bend] = kinds[sheet.dataset.glass === "clear" ? "clear" : "regular"];
        const tint = sheet.dataset.tint as Color | undefined;
        const [tx, ty] = (sheet.dataset.touch ?? "0.5,0.5").split(",").map(Number);
        rects.push((box.left + box.width / 2 - frame.left) * per, (box.top + box.height / 2 - frame.top) * per, ...halves);
        looks.push(Math.min(parseFloat(style.borderTopLeftRadius) * grow * per, ...halves), frost * scale, dim, bend);
        tints.push(...(tint ? [...tone(tint), 0.86] : [0, 0, 0, 0]));
        // Pressing makes it bigger, which is also how we know to light it.
        touches.push((tx - 0.5) * box.width * per, (ty - 0.5) * box.height * per, Math.max(0, Math.min(1, (grow / zoom - 1) / 0.04)), solid);
        count++;
      }
      const pad = (list: number[]) => [...list, ...Array<number>((PANES - count) * 4).fill(0)];

      const drawn = gl.draw(target, LIQUID, Object.fromEntries(Array.from({ length: LAYERS }, (_, i) => [`layer${i}`, textures![Math.min(i, textures!.length - 1)]])), {
        "tiles[0]": Array.from({ length: LAYERS }, (_, i) => {
          const { width: w, height: h, x = 0, y = 0, from, dx = 0, dy = 0 } = some[i] ?? some[0];
          const base = from === "middle" ? tall / 2 : from === "bottom" ? tall : 0;
          return [w * u, h * u, (x + dx * time) * u, (base + y + dy * time) * u];
        }).flat(),
        "turns[0]": Array.from({ length: LAYERS }, (_, i) => [(((some[i]?.spin ?? 0) * time) / 180) * Math.PI, some[i]?.repeat ? 1 : 0, some[i]?.repeat === true ? 1 : 0, 0]).flat(),
        layers: some.length,
        ground: tone(ground),
        size: [width, height],
        unit: scale,
        "rects[0]": pad(rects),
        "looks[0]": pad(looks),
        "tints[0]": pad(tints),
        "touches[0]": pad(touches),
        panes: count,
      });
      if (drawn) within.dataset.drawn = "";
    };

    const loop = (now: number) => {
      request = 0;
      draw(now);
      if (visible && ((animate && !calm.matches) || now < busy)) request = requestAnimationFrame(loop);
    };
    // Keeps drawing for a moment, while something is pressed, moves or settles.
    const wake = (time = 1200) => {
      busy = performance.now() + time;
      if (visible) request ||= requestAnimationFrame(loop);
    };
    const touched = () => wake();
    const dragged = (event: PointerEvent) => event.buttons && wake(400);

    const views = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        // Screens that are out of sight give their pictures back, as there can be dozens on one page.
        if (visible) wake();
        else free();
      },
      { rootMargin: "100px" },
    );
    const sizes = new ResizeObserver(touched);
    views.observe(canvas);
    sizes.observe(canvas);
    calm.addEventListener("change", touched);
    for (const type of ["pointerdown", "pointerup", "pointercancel", "click", "transitionrun", "animationstart"] as const) within.addEventListener(type, touched);
    within.addEventListener("pointermove", dragged);

    return () => {
      gone = true;
      cancelAnimationFrame(request);
      free();
      views.disconnect();
      sizes.disconnect();
      calm.removeEventListener("change", touched);
      for (const type of ["pointerdown", "pointerup", "pointercancel", "click", "transitionrun", "animationstart"] as const) within.removeEventListener(type, touched);
      within.removeEventListener("pointermove", dragged);
    };
  }, [layers, ground, animate]);

  return (
    <div ref={root} className="group/liquid relative size-full overflow-hidden" style={{ background: `var(--color-${ground})` }}>
      {/* The layers as plain pictures, until the glass is drawn or if it can't be. */}
      {layers.map(({ svg, width, height, x = 0, y = 0, from }, i) => (
        <svg
          key={i}
          aria-hidden
          viewBox={`0 0 ${width} ${height}`}
          className="absolute max-w-none group-data-drawn/liquid:invisible"
          style={{ left: `${x}cqw`, top: `calc(${baseOf(from)} + ${y}cqw)`, width: `${width}cqw`, height: `${height}cqw` }}
          dangerouslySetInnerHTML={{ __html: svg }}
        />
      ))}
      <canvas ref={ref} aria-hidden className="absolute inset-0 size-full" />
      <div className="relative size-full">{children}</div>
    </div>
  );
}
