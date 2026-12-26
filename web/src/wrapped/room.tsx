"use client";

import { useEffect, useRef } from "react";
import { BLACK } from "./parts";
import css from "./wrapped.module.css";

/** The size of a frame, which the far wall is placed in. */
const WIDTH = 1092;
const HEIGHT = 2197;

/** The far wall's edges. */
const WALL = { left: 246.05, right: 845.95, top: 310.65, bottom: 1759.13 };

/** The lines go on this far past the corners of the screen, in their own lengths, so their ends never show. */
const PAST = 0.1;

/**
 * The room when it's `right` and `down` from its place. `width` and `height` are the whole screen's, which can
 * be bigger than the frame. The near end is the screen itself, so the edges always run into its corners.
 *
 * The eye stays where it is, so what looks half as big moves half as far: the far wall stays behind by as much as it's
 * narrower than the near end. With any other number, the points the edges run towards would wander off during the
 * slide, and the perspective would warp.
 */
function draw(right = 0, down = 0, width = WIDTH, height = HEIGHT): string {
  const lag = 1 - (WALL.right - WALL.left) / width;
  const [x, y] = [-right * lag, -down * lag];
  const [x0, x1] = [(WIDTH - width) / 2, (WIDTH + width) / 2];
  const [y0, y1] = [(HEIGHT - height) / 2, (HEIGHT + height) / 2];
  // Clockwise from the top left: a corner of the wall, and the corner of the screen it goes to.
  const edges = [
    [WALL.left + x, WALL.top + y, x0, y0],
    [WALL.right + x, WALL.top + y, x1, y0],
    [WALL.right + x, WALL.bottom + y, x1, y1],
    [WALL.left + x, WALL.bottom + y, x0, y1],
  ];
  const wall = edges.map(([x, y]) => `${x} ${y}`).join("L");
  const lines = edges.map(
    ([x, y, toX, toY]) => `M${x} ${y}L${toX + (toX - x) * PAST} ${toY + (toY - y) * PAST}`,
  );
  // Next to another room, the end of the wall between them shows. Each room draws the half on its own side.
  const ends = right ? `M${x0} ${y0}V${y1}M${x1} ${y0}V${y1}` : "";
  return `M${wall}Z${lines.join("")}${ends}`;
}

/**
 * The outline of a room, as a space that slides past someone who stays put. The screen is its near end. The far wall is
 * further away and moves less, so the edges turn, and the ceiling, floor or a side opens up. It follows the screen it's
 * on, and the `data-slides` it's in, if that moves on the screen by itself.
 */
export function Room() {
  const box = useRef<HTMLDivElement>(null);
  const ref = useRef<SVGPathElement>(null);

  useEffect(() => {
    const path = ref.current;
    const room = box.current;
    const scene = room?.closest("section");
    if (!path || !room || !scene) return;
    const slide = room.closest("[data-slides]");
    const movers = slide ? [scene, slide] : [scene];
    let frame = 0;

    // Read from the slide itself, so the wall is never ahead of the screen or behind it.
    const follow = () => {
      cancelAnimationFrame(frame);
      let [right, down] = [0, 0];
      for (const mover of movers) {
        const { transform } = getComputedStyle(mover);
        if (transform === "none") continue;
        const { m41, m42 } = new DOMMatrixReadOnly(transform);
        right += m41;
        down += m42;
      }
      // It fills the screen, and is measured in the frame's units. It has no size once it's off the page.
      if (room.offsetWidth) path.setAttribute("d", draw(right, down, room.offsetWidth, room.offsetHeight));
      // Only their own animations, not those of what's on them.
      if (movers.some((mover) => mover.getAnimations().length)) frame = requestAnimationFrame(follow);
    };
    const start = (event: AnimationEvent) => {
      if (movers.some((mover) => mover === event.target)) follow();
    };

    follow();
    scene.addEventListener("animationstart", start);
    const resized = new ResizeObserver(follow);
    resized.observe(room);
    return () => {
      cancelAnimationFrame(frame);
      scene.removeEventListener("animationstart", start);
      resized.disconnect();
    };
  }, []);

  return (
    <div ref={box} className={css.room} aria-hidden>
      <svg width={WIDTH} height={HEIGHT}>
        <path ref={ref} d={draw()} fill="none" stroke={BLACK} strokeWidth="2" />
      </svg>
    </div>
  );
}
