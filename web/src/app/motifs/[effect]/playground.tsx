"use client";

import { useEffect, useRef, useState } from "react";
import { Pane } from "tweakpane";
import { GlassWord } from "@/glass/glass-word";
import { glassDefaults, type GlassSettings } from "@/glass/settings";
import type { Look } from "@/text/drawing";
import { EffectWord } from "@/text/effect-word";
import { defaults } from "@/text/effects";
import { FONT_SIZE } from "@/text/metrics";
import type { Outline } from "@/text/outline";
import type { Demo } from "../demos";
import { controls, type Control } from "./controls";

type Values = Record<string, string | number>;

const original = (demo: Demo): Values => ({ ...(demo === "glass" ? glassDefaults : defaults[demo]) });

const tidy = (value: string | number) => (typeof value === "number" ? Number(value.toFixed(3)) : value);

/** The code for how it looks now, with only what's different from the original. */
function code(demo: Demo, settings: Values, move: boolean) {
  const before = original(demo);
  const changed = Object.entries(settings).filter(([key, value]) => value !== before[key]);
  const props = [
    demo === "glass" ? "GlassText" : `EffectText effect="${demo}"`,
    move && "animate",
    changed.length && `settings={{ ${changed.map(([key, value]) => `${key}: ${JSON.stringify(tidy(value))}`).join(", ")} }}`,
  ];
  return `<${props.filter(Boolean).join(" ")}>`;
}

type Props = { demo: Demo; outlines: Outline[] };

/** One effect, with a panel to change everything about it. */
export function Playground({ demo, outlines }: Props) {
  const [{ settings, preview }, setState] = useState(() => ({
    settings: original(demo),
    preview: { size: demo === "glass" ? 280 : 200, move: true },
  }));
  const latest = useRef({ settings, preview });
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // The panel changes these itself, so it gets its own copies.
    const settings = { ...latest.current.settings };
    const preview = { ...latest.current.preview };
    const pane = new Pane({ title: demo, container: panel.current! });
    const show = () => {
      latest.current = { settings: { ...settings }, preview: { ...preview } };
      setState(latest.current);
    };

    const folders = new Map<string, ReturnType<Pane["addFolder"]>>();
    for (const [key, { folder, ...control }] of Object.entries<Control>(controls[demo])) {
      if (!folders.has(folder)) folders.set(folder, pane.addFolder({ title: folder }));
      folders.get(folder)!.addBinding(settings, key, control);
    }
    const look = pane.addFolder({ title: "Preview" });
    look.addBinding(preview, "size", { label: "Text size", min: 20, max: 600, step: 1 });
    look.addBinding(preview, "move", { label: "Moving" });
    pane.on("change", show);

    pane.addButton({ title: "Back to the original" }).on("click", () => {
      Object.assign(settings, original(demo));
      pane.refresh();
      show();
    });
    const copy = pane.addButton({ title: "Copy code" });
    let timer: ReturnType<typeof setTimeout>;
    copy.on("click", async () => {
      try {
        await navigator.clipboard.writeText(code(demo, settings, preview.move));
        copy.title = "Copied";
      } catch {
        copy.title = "Couldn’t copy";
      }
      clearTimeout(timer);
      timer = setTimeout(() => (copy.title = "Copy code"), 1500);
    });

    return () => {
      clearTimeout(timer);
      pane.dispose();
    };
  }, [demo]);

  // Never wider than the room there is.
  const widest = Math.max(...outlines.map(({ width }) => width)) / FONT_SIZE;
  const fontSize = `min(${preview.size}px, ${(100 / widest).toFixed(2)}cqw)`;

  return (
    <div className="flex flex-col gap-10 lg:pr-84">
      <div className="@container">
        <div className="flex flex-wrap gap-x-[0.25em] gap-y-[0.3em] py-[0.35em]" style={{ fontSize }}>
          {outlines.map((outline, i) =>
            demo === "glass" ? (
              <GlassWord key={i} outline={outline} settings={settings as GlassSettings} animate={preview.move} />
            ) : (
              <EffectWord key={i} outline={outline} look={{ effect: demo, settings } as unknown as Look} animate={preview.move} />
            ),
          )}
        </div>
      </div>
      <div ref={panel} className="relative z-10 lg:fixed lg:top-4 lg:right-4 lg:max-h-[calc(100dvh-5rem)] lg:w-80 lg:overflow-y-auto" />
    </div>
  );
}
