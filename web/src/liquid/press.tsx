"use client";

import { use, useRef, type PointerEvent, type ReactNode } from "react";
import { Advance } from "@/mocks/advance";
import type { Color } from "@/text/effects";
import { plain } from "./glass";

/** Tells the glass where the finger is, so that it lights up from there. */
const touch = (event: PointerEvent<HTMLElement>) => {
  const box = event.currentTarget.getBoundingClientRect();
  event.currentTarget.dataset.touch = `${((event.clientX - box.left) / box.width).toFixed(3)},${((event.clientY - box.top) / box.height).toFixed(3)}`;
};

/** Grows the moment it's pressed, and settles back with a little bounce. */
const flex = "transition-transform duration-500 ease-[cubic-bezier(.3,1.6,.45,1)] active:scale-[1.04] active:duration-150 active:ease-out motion-reduce:transition-none";

type Props = {
  children: ReactNode;
  tint?: Color;
  disabled?: boolean;
  /** Without one, it goes to the next screen. */
  onPress?: () => void;
  label?: string;
  className?: string;
};

/** A glass button. It swells and lights up under the finger, like the ones in iOS 26. */
export function GlassButton({ children, tint, disabled, onPress, label, className = "" }: Props) {
  const advance = use(Advance);
  return (
    <button
      type="button"
      data-glass=""
      data-tint={tint}
      aria-label={label}
      disabled={disabled}
      onPointerDown={touch}
      onPointerMove={touch}
      onClick={onPress ?? advance}
      className={`relative z-20 cursor-pointer touch-manipulation outline-offset-4 outline-white focus-visible:outline-2 disabled:cursor-default ${plain} ${disabled ? "" : flex} ${className}`}
    >
      {children}
    </button>
  );
}

/** A round lens of clear glass to drag around. It stays under the finger from where it was picked up. */
export function Lens({ label, className = "" }: { label: string; className?: string }) {
  const moved = useRef({ x: 0, y: 0 });
  const grab = useRef<{ x: number; y: number }>(undefined);

  const place = (lens: HTMLElement, held: boolean) => {
    lens.style.transform = `translate(${moved.current.x}px, ${moved.current.y}px) scale(${held ? 1.08 : 1})`;
  };

  return (
    <div
      role="img"
      aria-label={label}
      data-glass="clear"
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        grab.current = { x: event.clientX - moved.current.x, y: event.clientY - moved.current.y };
        event.currentTarget.style.transition = "transform 150ms ease-out";
        place(event.currentTarget, true);
      }}
      onPointerMove={(event) => {
        if (!grab.current) return;
        const lens = event.currentTarget;
        const room = lens.offsetParent!.getBoundingClientRect();
        const box = lens.getBoundingClientRect();
        // Stays on the screen. Where it rests without being moved is its own place in the layout.
        const home = { x: box.left - moved.current.x, y: box.top - moved.current.y };
        moved.current = {
          x: Math.max(room.left - home.x, Math.min(room.right - box.width - home.x, event.clientX - grab.current.x)),
          y: Math.max(room.top - home.y, Math.min(room.bottom - box.height - home.y, event.clientY - grab.current.y)),
        };
        lens.style.transition = "none";
        place(lens, true);
      }}
      onPointerUp={(event) => {
        grab.current = undefined;
        event.currentTarget.style.transition = "transform 500ms cubic-bezier(.3,1.6,.45,1)";
        place(event.currentTarget, false);
      }}
      onPointerCancel={(event) => {
        grab.current = undefined;
        place(event.currentTarget, false);
      }}
      className={`absolute z-20 aspect-square cursor-grab touch-none rounded-full active:cursor-grabbing ${plain} ${className}`}
    />
  );
}
