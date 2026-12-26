"use client";

import { useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { Plate, Slider, useFound, type Stat } from "./develop-parts";
import { blends, mixed, opens, type Mode } from "./develop-static";

type Props = { stats: Stat[] };

const percent = (share: number) => `${Math.round(share * 100)}%`;
/** The stats a mode shows. */
const shown = (stats: Stat[], mode: Mode) => stats.filter((stat) => opens[stat.key].includes(mode)).map((stat) => stat.label);

/** The modes along the tuner. Each plate's key is on it, in the order they're found. */
const stops: Mode[] = ["normal", "multiply", "screen", "difference"];

/**
 * One slider that goes through the blend modes, mixing each into the next. Every plate has one mode that clears it,
 * like a station on a radio, and static between.
 */
export function Tuner({ stats }: Props) {
  const [at, setAt] = useState(0);
  const [found, find] = useFound();
  const from = Math.min(Math.floor(at), stops.length - 2);
  const share = at - from;
  const blend = useMemo(() => mixed([[stops[from], 1 - share], [stops[from + 1], share]]), [from, share]);

  const move = (to: number) => {
    // Pulls onto a mode when it's close, so a thumb can land on it.
    const near = Math.round(to);
    const on = Math.abs(to - near) < 0.07;
    setAt(on ? near : to);
    if (on) find(shown(stats, stops[near]));
  };
  const text = share % 1 ? `${stops[from]} ${percent(1 - share)} + ${stops[from + 1]} ${percent(share)}` : stops[Math.round(at)];

  return (
    <>
      {stats.map((stat) => (
        <Plate key={stat.label} stat={stat} blend={blend} found={found.has(stat.label)} />
      ))}
      <div className="shrink-0">
        <p className="font-mono text-sm">{text}</p>
        <Slider value={at} max={stops.length - 1} step={0.01} jump={0.25} onChange={move} label="Blend mode of the layers" text={text} ticks={stops.map((_, i) => i)} />
        <div aria-hidden className="flex justify-between font-mono text-[0.625rem]">
          {stops.map((mode, i) => (
            <span key={mode} className={Math.abs(at - i) < 0.5 ? "text-white" : "text-silver/60"}>
              {mode}
            </span>
          ))}
        </div>
      </div>
    </>
  );
}

const menu = Object.keys(blends) as Mode[];
/** Where Figma's menu has a line above. */
const groups: Mode[] = ["darken", "lighten", "overlay", "difference"];

/** Figma's blend menu as the slider: run a finger down it, and the layers change as it goes. */
export function Menu({ stats }: Props) {
  const [mode, setMode] = useState<Mode>("normal");
  const [found, find] = useFound();
  const list = useRef<HTMLDivElement>(null);

  const pick = (index: number) => {
    const next = menu[Math.min(menu.length - 1, Math.max(0, index))];
    setMode(next);
    find(shown(stats, next));
  };
  const point = (event: PointerEvent) => {
    if (!event.buttons && event.pointerType === "mouse") return;
    const box = list.current!.getBoundingClientRect();
    pick(Math.floor(((event.clientY - box.top) / box.height) * menu.length));
  };
  const press = (event: KeyboardEvent) => {
    const by = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[event.key];
    if (!by) return;
    // The player moves between screens with the arrow keys.
    event.stopPropagation();
    event.preventDefault();
    pick(menu.indexOf(mode) + by);
  };

  return (
    <div className="flex min-h-0 flex-1 gap-4">
      <div className="flex min-w-0 flex-1 flex-col gap-5">
        {stats.map((stat) => (
          <Plate key={stat.label} stat={stat} blend={blends[mode]} found={found.has(stat.label)} />
        ))}
      </div>
      <div
        ref={list}
        role="slider"
        tabIndex={0}
        aria-orientation="vertical"
        aria-label="Blend mode of the layers"
        aria-valuemin={0}
        aria-valuemax={menu.length - 1}
        aria-valuenow={menu.indexOf(mode)}
        aria-valuetext={mode}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          point(event);
        }}
        onPointerMove={point}
        onKeyDown={press}
        className="relative z-20 flex w-[7.25rem] shrink-0 cursor-ns-resize touch-none flex-col self-stretch border border-charcoal bg-charcoal/50 py-1 font-mono text-xs outline-offset-2 outline-white focus-visible:outline-2"
      >
        {menu.map((name) => (
          <div key={name} className={`flex min-h-0 flex-1 items-center gap-1.5 px-2 whitespace-nowrap ${groups.includes(name) ? "border-t border-charcoal" : ""} ${name === mode ? "bg-white text-black" : "text-silver"}`}>
            <span aria-hidden className="w-2.5">
              {name === mode && "✓"}
            </span>
            {name}
          </div>
        ))}
      </div>
    </div>
  );
}

const corners: Mode[] = ["difference", "multiply", "screen"];

/**
 * Three modes at the corners of a triangle, and a puck to mix them: the nearer a corner, the more of its mode. What
 * the three have in common is left as normal, so the middle is plain static and each corner clears one plate.
 */
export function Pad({ stats }: Props) {
  // How near the puck is to the top, bottom left and bottom right. They add up to 1.
  const [near, setNear] = useState([1 / 3, 1 / 3, 1 / 3]);
  const [found, find] = useFound();
  const pad = useRef<HTMLDivElement>(null);
  const common = Math.min(...near);
  const shares = useMemo(() => near.map((share) => share - common), [near, common]);
  const blend = useMemo(() => mixed([["normal", common * 3], ...corners.map((mode, i): [Mode, number] => [mode, shares[i]])]), [shares, common]);

  const place = (x: number, y: number) => {
    const top = 1 - y;
    const right = x - top / 2;
    let next = [top, y - right, right].map((share) => Math.max(0, share));
    const sum = next[0] + next[1] + next[2] || 1;
    next = next.map((share) => share / sum);
    // Pulls into a corner when it's close.
    const corner = next.findIndex((share) => share > 0.9);
    if (corner >= 0) {
      next = next.map((_, i) => (i === corner ? 1 : 0));
      find(shown(stats, corners[corner]));
    }
    setNear(next);
  };
  const x = near[0] / 2 + near[2];
  const y = 1 - near[0];

  const point = (event: PointerEvent) => {
    if (!event.buttons && event.pointerType === "mouse") return;
    const box = pad.current!.getBoundingClientRect();
    place((event.clientX - box.left) / box.width, Math.min(1, Math.max(0, (event.clientY - box.top) / box.height)));
  };
  const press = (event: KeyboardEvent) => {
    const by = { ArrowRight: [0.08, 0], ArrowLeft: [-0.08, 0], ArrowUp: [0, -0.12], ArrowDown: [0, 0.12] }[event.key];
    if (!by) return;
    // The player moves between screens with the arrow keys.
    event.stopPropagation();
    event.preventDefault();
    place(x + by[0], Math.min(1, Math.max(0, y + by[1])));
  };
  const parts = [...corners.map((mode, i) => `${mode} ${percent(shares[i])}`), `normal ${percent(common * 3)}`];
  const corner = (i: number) => <span className={shares[i] > 0.9 ? "text-white" : "text-silver"}>{parts[i]}</span>;

  return (
    <>
      {stats.map((stat) => (
        <Plate key={stat.label} stat={stat} blend={blend} found={found.has(stat.label)} />
      ))}
      <div className="flex shrink-0 flex-col gap-1 font-mono text-xs">
        <p className="text-center">{corner(0)}</p>
        <div
          ref={pad}
          role="slider"
          tabIndex={0}
          aria-label="Mix of difference, multiply and screen"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round((1 - common * 3) * 100)}
          aria-valuetext={parts.join(", ")}
          onPointerDown={(event) => {
            event.currentTarget.setPointerCapture(event.pointerId);
            point(event);
          }}
          onPointerMove={point}
          onKeyDown={press}
          className="relative z-20 mx-3 h-[7.5rem] cursor-grab touch-none outline-offset-8 outline-white focus-visible:outline-2 active:cursor-grabbing"
        >
          <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible">
            <polygon points="50,0 0,100 100,100" className="fill-charcoal/50 stroke-charcoal" strokeWidth={2} vectorEffect="non-scaling-stroke" />
            {[
              [50, 0],
              [0, 100],
              [100, 100],
            ].map(([cx, cy], i) => (
              <line key={i} x1={x * 100} y1={y * 100} x2={cx} y2={cy} className="stroke-white" strokeWidth={1} strokeOpacity={0.15 + shares[i] * 0.85} vectorEffect="non-scaling-stroke" />
            ))}
          </svg>
          <p aria-hidden className="absolute top-2/3 left-1/2 -translate-1/2 text-[0.625rem] text-silver/60">
            normal
          </p>
          <div className="pointer-events-none absolute size-6 -translate-1/2 bg-white" style={{ left: `${x * 100}%`, top: `${y * 100}%` }} />
        </div>
        <p className="flex justify-between">
          {corner(1)}
          {corner(2)}
        </p>
      </div>
    </>
  );
}

/** The most layers the slider stacks. */
const MOST = 2048;
/** How bright a stat has to get to count as found. */
const DONE = 0.88;

/**
 * Each plate has its stat on it already, too faint to see. The slider stacks that layer on itself with screen, which
 * brightens it a little more each time, like a print coming up in the tray. The fainter ones take many more layers.
 */
export function Exposure({ stats }: Props) {
  const [at, setAt] = useState(0);
  const layers = Math.round(MOST ** (at / 100));
  const blend = useMemo(() => (base: number) => 1 - (1 - base) ** layers, [layers]);
  const [found, find] = useFound();

  const move = (to: number) => {
    setAt(to);
    const stacked = Math.round(MOST ** (to / 100));
    find(stats.filter((stat) => 1 - (1 - (stat.strength ?? 0.1)) ** stacked >= DONE).map((stat) => stat.label));
  };
  const text = `screen × ${layers} ${layers === 1 ? "layer" : "layers"}`;

  return (
    <>
      {stats.map((stat) => (
        <Plate key={stat.label} stat={stat} blend={blend} found={found.has(stat.label)} />
      ))}
      <div className="shrink-0">
        <p className="font-mono text-sm">{text}</p>
        <Slider value={at} max={100} jump={4} onChange={move} label="How many layers are stacked" text={text} />
      </div>
    </>
  );
}
