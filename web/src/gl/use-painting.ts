"use client";

import { useEffect, useRef } from "react";

/** Draws something at a time in seconds since it started, or its still version without one. False if it couldn't. */
export type Paint = {
  (target: CanvasRenderingContext2D, time?: number): boolean;
  /** Lets go of anything on the GPU. */
  free?: () => void;
};

/** Canvases that are moving and on screen. They share one loop. */
const moving = new Set<(time: number) => void>();
let request = 0;

function tick(now: number) {
  moving.forEach((draw) => draw(now / 1000));
  request = moving.size ? requestAnimationFrame(tick) : 0;
}

/**
 * A canvas that draws itself once it's near the screen, and keeps moving if `animate` is set.
 * `prepare` gets it ready for a size in pixels, and has to stay the same function between renders.
 * With `step`, it's only redrawn every so many seconds. Gets `data-drawn` when there's something to see.
 */
export function usePainting(prepare: (width: number, height: number) => Paint, animate: boolean, step?: number) {
  const ref = useRef<HTMLCanvasElement>(null);
  // Kept when what's drawn changes, so the movement carries on from where it was.
  const start = useRef<number>(undefined);

  useEffect(() => {
    const canvas = ref.current;
    const target = canvas?.getContext("2d", { colorSpace: "display-p3" });
    if (!canvas || !target) return;

    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    let paint: Paint | undefined;
    let visible = false;
    let shown = -1;

    const draw = (now?: number) => {
      const scale = Math.min(devicePixelRatio, 2);
      const width = Math.round(canvas.clientWidth * scale);
      const height = Math.round(canvas.clientHeight * scale);
      if (!width || !height) return;
      const time = now === undefined ? undefined : now - (start.current ??= now);
      if (!paint || canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
        paint?.free?.();
        paint = prepare(width, height);
        shown = -1;
      }
      const flip = time === undefined || !step ? -1 : Math.floor(time / step);
      if (flip >= 0 && flip === shown) return;
      shown = flip;
      if (paint(target, time)) canvas.dataset.drawn = "";
    };

    const update = () => {
      moving.delete(draw);
      if (!visible) return;
      if (!animate || calm.matches) return draw();
      moving.add(draw);
      request ||= requestAnimationFrame(tick);
    };

    const views = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        update();
      },
      { rootMargin: "100px" },
    );
    const sizes = new ResizeObserver(update);
    views.observe(canvas);
    sizes.observe(canvas);
    calm.addEventListener("change", update);

    return () => {
      paint?.free?.();
      moving.delete(draw);
      views.disconnect();
      sizes.disconnect();
      calm.removeEventListener("change", update);
    };
  }, [prepare, animate, step]);

  return ref;
}
