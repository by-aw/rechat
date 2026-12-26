"use client";

import { use, useEffect, useMemo, useRef, useState } from "react";
import { Advance } from "./advance";
import { Cursor, type CursorColor } from "./figma-cursor";
import { dots, moved, parsePath, toPath, welds } from "./figma-path";

type Props = {
  /** The shape, as an SVG path with only absolute M, L, C, Q and Z. */
  d: string;
  width: number;
  height: number;
  /** Other people's cursors. When it's animated, the shape starts with a few points out of place, and they put them right. */
  ghosts?: { name: string; color: CursorColor }[];
  animate: boolean;
  className?: string;
};

/** How close a finger has to be to a point to pick it up, and a mouse to light it up, in pixels. */
const GRAB = 24;
const HOVER = 10;
/** How far out of place the unfinished points start, as a share of the shape's width, and how many there are. */
const PULL = 0.1;
const LOOSE = 9;

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

type Ghost = { x: number; y: number; phase: "seek" | "drag" | "rest"; start: number; time: number; group: number; fixing: boolean; from: [number, number, number, number] };

/**
 * A shape in Figma's outline mode, open for editing: only its line, and a dot on every point. Drag a point to bend the
 * shape. A tap that misses them all goes to the next screen. Animated, it starts not quite finished, and the ghosts
 * finish it. They never move a point that's in place, or one you moved.
 */
export function VectorEdit({ d, width, height, ghosts = [], animate, className = "" }: Props) {
  const commands = useMemo(() => parsePath(d), [d]);
  const groups = useMemo(() => welds(commands), [commands]);
  const wrap = useRef<HTMLDivElement>(null);
  const reset = useRef(() => {});
  const [changed, setChanged] = useState(false);

  const advance = use(Advance);
  const next = useRef(advance);
  useEffect(() => {
    next.current = advance;
  }, [advance]);

  const count = ghosts.length;
  /** The points that start out of place, and by how much. The same every time, so the server draws what the browser does. */
  const loose = useMemo(() => {
    const picked = new Map<number, [number, number]>();
    if (!animate || !count) return picked;
    for (let k = 0; picked.size < Math.min(LOOSE, groups.length); k++) {
      const far = (0.45 + 0.55 * ((k * 0.618) % 1)) * PULL * width;
      picked.set((5 + k * 23) % groups.length, [Math.cos(k * 2.4) * far, Math.sin(k * 2.4) * far]);
    }
    return picked;
  }, [animate, count, groups, width]);
  const unfinished = useMemo(() => {
    const offsets = new Float32Array(groups.length * 2);
    loose.forEach(([dx, dy], g) => offsets.set([dx, dy], g * 2));
    return offsets;
  }, [groups, loose]);
  /** Where each ghost waits before it moves, and where it stays when nothing does. */
  const home = (i: number) => groups[(7 + i * 31) % groups.length];

  useEffect(() => {
    const root = wrap.current!;
    const svg = root.querySelector("svg")!;
    const [line, points, lit] = [...svg.querySelectorAll("path")];
    const tags = [...root.querySelectorAll<HTMLElement>("[data-ghost]")];
    const calm = matchMedia("(prefers-reduced-motion: reduce)");

    const moving = () => animate && !calm.matches && tags.length > 0;
    // Still, it's already finished.
    const offsets = moving() ? unfinished.slice() : new Float32Array(groups.length * 2);
    /** The points still to put right. */
    const todo = moving() ? [...loose.keys()] : [];
    const place = (g: number) => [groups[g].x + offsets[g * 2], groups[g].y + offsets[g * 2 + 1]] as const;
    let [held, hover, frame] = [-1, -1, 0];
    let grab = { x: 0, y: 0, dx: 0, dy: 0, hit: false };

    const others: Ghost[] = tags.map((_, i) => {
      const { x, y } = groups[(7 + i * 31) % groups.length];
      return { x, y, phase: "rest", start: 0, time: 600 + i * 900, group: -1, fixing: false, from: [x, y, 0, 0] };
    });

    const draw = () => {
      line.setAttribute("d", toPath(moved(commands, groups, offsets)));
      points.setAttribute("d", dots(groups.map((_, g) => place(g))));
      const bright = [held, hover, ...others.filter(({ phase }) => phase === "drag").map(({ group }) => group)].filter((g) => g >= 0);
      lit.setAttribute("d", dots(bright.map(place)));
      others.forEach(({ x, y }, i) => {
        tags[i].style.left = `${(x / width) * 100}%`;
        tags[i].style.top = `${(y / height) * 100}%`;
      });
    };

    /** A ghost goes to a point that's out of place, drags it home, lets go, waits, and picks another. Once there are none, it only looks around. */
    const step = (ghost: Ghost, now: number) => {
      ghost.start ||= now;
      const t = Math.min(1, (now - ghost.start) / ghost.time);
      const e = ease(t);
      if (ghost.phase === "seek") {
        const [x, y] = place(ghost.group);
        ghost.x = ghost.from[0] + (x - ghost.from[0]) * e;
        ghost.y = ghost.from[1] + (y - ghost.from[1]) * e;
        if (t < 1) return;
        ghost.from = [0, 0, offsets[ghost.group * 2], offsets[ghost.group * 2 + 1]];
        if (ghost.fixing) Object.assign(ghost, { phase: "drag", start: now, time: 700 + Math.random() * 500 });
        else Object.assign(ghost, { phase: "rest", start: now, time: 1500 + Math.random() * 2500 });
      } else if (ghost.phase === "drag") {
        if (ghost.group !== held) {
          offsets[ghost.group * 2] = ghost.from[2] * (1 - e);
          offsets[ghost.group * 2 + 1] = ghost.from[3] * (1 - e);
          [ghost.x, ghost.y] = place(ghost.group);
        }
        if (t >= 1 || ghost.group === held) Object.assign(ghost, { phase: "rest", start: now, time: 350 + Math.random() * 700 });
      } else if (t >= 1) {
        const taken = new Set([held, ...others.map(({ group }) => group)]);
        const fixing = todo.length > 0;
        let group = todo.shift() ?? Math.floor(Math.random() * groups.length);
        while (!fixing && taken.has(group)) group = (group + 1) % groups.length;
        Object.assign(ghost, { phase: "seek", start: now, time: 600 + Math.random() * 500, group, fixing, from: [ghost.x, ghost.y, 0, 0] });
      }
    };

    const tick = (now: number) => {
      others.forEach((ghost) => step(ghost, now));
      draw();
      frame = requestAnimationFrame(tick);
    };
    const restart = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      if (moving()) frame = requestAnimationFrame(tick);
      else draw();
    };
    /** When nothing else is drawing every frame. */
    const redraw = () => {
      if (!frame) draw();
    };

    const find = (event: PointerEvent, reach: number) => {
      const box = svg.getBoundingClientRect();
      const scale = width / box.width;
      const [x, y] = [(event.clientX - box.left) * scale, (event.clientY - box.top) * scale];
      let [best, near] = [-1, reach * scale];
      groups.forEach((_, g) => {
        const [px, py] = place(g);
        const far = Math.hypot(px - x, py - y);
        if (far < near) [best, near] = [g, far];
      });
      return { x, y, group: best };
    };

    const onButton = (event: Event) => event.target instanceof Element && !!event.target.closest("button");
    const down = (event: PointerEvent) => {
      if (onButton(event)) return;
      const { x, y, group } = find(event, GRAB);
      grab = { x, y, dx: offsets[group * 2] ?? 0, dy: offsets[group * 2 + 1] ?? 0, hit: group >= 0 };
      if (group < 0) return;
      held = group;
      // It's yours now, so the ghosts leave it where you put it.
      if (todo.includes(group)) todo.splice(todo.indexOf(group), 1);
      root.setPointerCapture(event.pointerId);
      redraw();
    };
    const move = (event: PointerEvent) => {
      if (held < 0) {
        const was = hover;
        hover = event.pointerType === "mouse" ? find(event, HOVER).group : -1;
        if (hover !== was) redraw();
        return;
      }
      const { x, y } = find(event, 0);
      offsets[held * 2] = grab.dx + x - grab.x;
      offsets[held * 2 + 1] = grab.dy + y - grab.y;
      setChanged(true);
      redraw();
    };
    const up = () => {
      held = -1;
      redraw();
    };
    const leave = () => {
      hover = -1;
      redraw();
    };
    const click = (event: MouseEvent) => {
      if (!grab.hit && !onButton(event)) next.current();
    };

    reset.current = () => {
      offsets.fill(0);
      todo.length = 0;
      others.forEach((ghost) => Object.assign(ghost, { phase: "rest", start: 0, time: 800 }));
      setChanged(false);
      redraw();
    };

    restart();
    root.addEventListener("pointerdown", down);
    root.addEventListener("pointermove", move);
    root.addEventListener("pointerup", up);
    root.addEventListener("pointercancel", up);
    root.addEventListener("pointerleave", leave);
    root.addEventListener("click", click);
    calm.addEventListener("change", restart);
    return () => {
      cancelAnimationFrame(frame);
      root.removeEventListener("pointerdown", down);
      root.removeEventListener("pointermove", move);
      root.removeEventListener("pointerup", up);
      root.removeEventListener("pointercancel", up);
      root.removeEventListener("pointerleave", leave);
      root.removeEventListener("click", click);
      calm.removeEventListener("change", restart);
    };
  }, [commands, groups, width, height, animate, count, loose, unfinished]);

  return (
    <div ref={wrap} className={`relative z-20 touch-none ${className}`} style={{ aspectRatio: `${width} / ${height}` }}>
      <svg aria-hidden viewBox={`0 0 ${width} ${height}`} fill="none" className="block size-full overflow-visible">
        <path d={loose.size ? toPath(moved(commands, groups, unfinished)) : d} strokeWidth={1} vectorEffect="non-scaling-stroke" className="stroke-atelier" />
        <path d={dots(groups.map(({ x, y }, g) => [x + unfinished[g * 2], y + unfinished[g * 2 + 1]] as const))} strokeWidth={4} strokeLinecap="square" vectorEffect="non-scaling-stroke" className="stroke-atelier" />
        <path strokeWidth={8} strokeLinecap="square" vectorEffect="non-scaling-stroke" className="stroke-white" />
      </svg>
      {ghosts.map(({ name, color }, i) => (
        <div key={i} data-ghost className="absolute" style={{ left: `${(home(i).x / width) * 100}%`, top: `${(home(i).y / height) * 100}%` }}>
          <Cursor name={name} color={color} />
        </div>
      ))}
      {changed && (
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            reset.current();
          }}
          className="absolute top-full right-0 mt-2 cursor-pointer font-mono text-[0.625rem] text-sky underline underline-offset-2 outline-offset-2 outline-white focus-visible:outline-2"
        >
          Reset vector
        </button>
      )}
    </div>
  );
}
