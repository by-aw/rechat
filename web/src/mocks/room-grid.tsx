"use client";

import Image from "next/image";
import { useLayoutEffect, useRef, type ReactNode } from "react";
import { COLUMNS, DRAWN, TURN, placeOf, seatSize, seats, speaking, wave } from "./room-wave";
import styles from "./room.module.css";

/** How far into the first message it starts, in seconds: just before it comes out. */
const START = -0.24 * TURN - 0.6;

type Props = {
  /** User IDs, one for each of `places`. */
  people: string[];
  /** What's in each bubble, in the order of `seats`. */
  messages: ReactNode[];
  animate: boolean;
};

/** Draws the wave from room-wave.ts. It's as big as its parent, but people get pushed out past the edges. */
export function RoomGrid({ people, messages, animate }: Props) {
  const grid = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const root = grid.current!;
    const avatars = [...root.querySelectorAll<HTMLElement>("[data-avatar]")];
    const bubbles = [...root.querySelectorAll<HTMLElement>("[data-bubble]")];
    const boxes = bubbles.map((bubble) => bubble.querySelector<HTMLElement>("[data-box]")!);
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    let [width, height, frame, began] = [0, 0, 0, 0];
    let [widths, em] = [[] as number[], 16];
    let last: number | undefined;

    const draw = (time: number) => {
      const circles = wave(time, width, height);
      const size = DRAWN * seatSize(width, height);
      const turn = speaking(time);
      avatars.forEach((avatar, i) => {
        const { x, y, r, height } = circles[i];
        avatar.style.transform = `translate(${x - size / 2}px, ${y - size / 2}px) scale(${(2 * r) / size})`;
        avatar.style.opacity = `${0.75 + 0.25 * Math.min(1, height * 2)}`;
      });
      bubbles.forEach((bubble, i) => {
        bubble.toggleAttribute("data-out", i === turn);
        // Hidden ones stay where they are, so they cost nothing. The last one still moves while it fades.
        if (i !== turn && i !== last) return;
        const [row, column] = seats[i];
        const { x, y, r } = circles[placeOf(row, column)];
        const right = column >= COLUMNS / 2;
        // The tail's tip, just off the author's edge, above them or, on the top row, below.
        const [tipX, tipY] = [x + (right ? 0.45 : -0.45) * (r + 3), y + (row ? -0.89 : 0.89) * (r + 3)];
        bubble.style.transform = `translate(${tipX}px, ${tipY}px)`;
        // The box runs away from the tail, to the right on the left half. It slides along to stay on the screen, with space
        // for the clocks on its far corner, but never so far that the tail comes off it.
        const left = tipX + (right ? 1.3 * em - widths[i] : -1.3 * em);
        const [lo, hi] = right ? [20, width - 8 - widths[i]] : [8, width - 20 - widths[i]];
        const slide = Math.min(Math.max(left, lo), hi) - left;
        const most = widths[i] - 2.6 * em;
        boxes[i].style.translate = `${Math.max(right ? -0.3 * em : -most, Math.min(right ? most : 0.3 * em, slide))}px 0`;
      });
      last = turn ?? last;
    };

    const tick = (now: number) => {
      began ||= now;
      draw(START + (now - began) / 1000);
      frame = requestAnimationFrame(tick);
    };

    const restart = () => {
      cancelAnimationFrame(frame);
      if (!width || !height) return;
      const moving = animate && !calm.matches;
      // Something to see before the first frame. When it's still, that's the first message at the height of its crest.
      if (!began) draw(moving ? START : 0);
      if (moving) frame = requestAnimationFrame(tick);
      else began = 0;
    };

    const resize = () => {
      [width, height] = [root.clientWidth, root.clientHeight];
      root.style.setProperty("--seat", `${seatSize(width, height)}px`);
      widths = boxes.map((box) => box.offsetWidth);
      em = parseFloat(getComputedStyle(boxes[0]).fontSize);
      restart();
    };
    resize();
    const measure = new ResizeObserver(resize);
    measure.observe(root);
    calm.addEventListener("change", restart);
    return () => {
      cancelAnimationFrame(frame);
      measure.disconnect();
      calm.removeEventListener("change", restart);
    };
  }, [animate]);

  return (
    <div ref={grid} aria-hidden className="absolute inset-0">
      {people.map((id, i) => (
        <div key={i} data-avatar className={`absolute top-0 left-0 opacity-0 ${styles.avatar}`} style={{ "--across": DRAWN } as React.CSSProperties}>
          <Image
            src={`/mocks/avatars/${id}`}
            alt=""
            width={192}
            height={192}
            loading="eager"
            draggable={false}
            className="size-full rounded-full bg-charcoal object-cover"
          />
        </div>
      ))}
      {messages.map((message, i) => {
        const [row, column] = seats[i];
        const right = column >= COLUMNS / 2;
        return (
          <div key={i} data-bubble className="absolute top-0 left-0">
            {/* Grows out of the tail's tip. */}
            <div className={`absolute top-0 left-0 size-0 origin-top-left ${styles.bubble}`}>
              <Tail className={`${right ? "-scale-x-100" : ""} ${row ? "" : "-scale-y-100"}`} />
              <div
                data-box
                className={`absolute w-max max-w-[10.2em] rounded-[0.9em] bg-white text-black ${right ? "right-[-1.3em]" : "left-[-1.3em]"} ${row ? "bottom-[0.55em]" : "top-[0.55em]"}`}
              >
                {message}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/**
 * A speech bubble's tail with its tip at (0, 0), leaning down and right to it from the box above. It's flipped to point the
 * other ways. Its base goes into the box, so the two read as one shape.
 */
function Tail({ className }: { className: string }) {
  return (
    <svg
      viewBox="-0.9 -0.85 1.2 0.9"
      className={`absolute top-[-0.85em] left-[-0.9em] h-[0.9em] w-[1.2em] origin-[0.9em_0.85em] fill-white ${className}`}
    >
      <path d="M-0.82 -0.8 C-0.5 -0.45 -0.18 -0.2 0 0 C-0.02 -0.3 0.05 -0.55 0.2 -0.8 Z" />
    </svg>
  );
}
