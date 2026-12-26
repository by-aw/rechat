"use client";

import { useState, type ReactNode } from "react";

type Props = { name: string; png: string; width: number; height: number; children: ReactNode };

const modes = ["Side by side", "Overlay", "Difference"] as const;

/** A motif's PNG and its coded version, beside or on top of each other. */
export function Compare({ name, png, width, height, children }: Props) {
  const [mode, setMode] = useState<(typeof modes)[number]>("Side by side");
  const [amount, setAmount] = useState(50);

  // Compared pixel for pixel, so next/image's resizing would get in the way.
  // eslint-disable-next-line @next/next/no-img-element
  const original = <img src={png} alt={`${name}, original`} width={width} height={height} className="max-w-none" />;
  const box = { width, height };

  return (
    <section id={name.toLowerCase().replace(" ", "-")} className="flex scroll-mt-6 flex-col gap-4">
      <div className="flex flex-wrap items-center gap-4">
        <h2 className="text-lg font-medium">{name}</h2>
        <div className="flex gap-1">
          {modes.map((m) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              aria-pressed={m === mode}
              className="rounded-md px-2.5 py-1 text-sm opacity-60 aria-pressed:bg-foreground/10 aria-pressed:opacity-100"
            >
              {m}
            </button>
          ))}
        </div>
        {mode === "Overlay" && (
          <label className="flex items-center gap-2 text-sm">
            Code
            <input type="range" min={0} max={100} value={amount} onChange={(e) => setAmount(Number(e.target.value))} />
            {amount}%
          </label>
        )}
      </div>

      {mode === "Side by side" ? (
        <div className="flex flex-wrap gap-6">
          <figure className="flex flex-col gap-2 overflow-x-auto">
            {original}
            <figcaption className="text-sm opacity-60">Original</figcaption>
          </figure>
          <figure className="flex flex-col gap-2 overflow-x-auto">
            <div style={box}>{children}</div>
            <figcaption className="text-sm opacity-60">Code</figcaption>
          </figure>
        </div>
      ) : (
        <div className="overflow-x-auto">
          {/* In Difference, whatever matches exactly turns black. */}
          <div className="relative isolate bg-black" style={box}>
            {original}
            <div
              className="absolute inset-0"
              style={mode === "Overlay" ? { opacity: amount / 100 } : { mixBlendMode: "difference" }}
            >
              {children}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
