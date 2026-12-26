"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

type Props = {
  children: ReactNode;
  /** The layer's name, above its top left corner. */
  label?: string;
  className?: string;
};

const corners = ["top-0 left-0", "top-0 left-full", "top-full left-0", "top-full left-full"];

/**
 * Whatever's inside, selected like a layer in Figma: a thin box with a handle on each corner, and its real size on a
 * tag underneath.
 */
export function Selection({ children, label, className = "" }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<string>();

  useEffect(() => {
    const element = box.current!;
    const measure = new ResizeObserver(() => setSize(`${Math.round(element.offsetWidth)} × ${Math.round(element.offsetHeight)}`));
    measure.observe(element);
    return () => measure.disconnect();
  }, []);

  return (
    <div ref={box} className={`relative ${className}`}>
      {children}
      <div aria-hidden className="pointer-events-none absolute -inset-px border border-sky font-mono text-[0.625rem] leading-none">
        {label && <span className="absolute bottom-full left-0 mb-1.5 text-sky">{label}</span>}
        {corners.map((corner) => (
          <span key={corner} className={`absolute size-[7px] -translate-1/2 border border-sky bg-white ${corner}`} />
        ))}
        {size && <span className="absolute top-full left-1/2 mt-2 -translate-x-1/2 rounded-sm bg-sky px-1 py-0.5 whitespace-nowrap text-black">{size}</span>}
      </div>
    </div>
  );
}
