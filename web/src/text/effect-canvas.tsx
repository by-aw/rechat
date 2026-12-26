"use client";

import { useCallback, type CSSProperties } from "react";
import { usePainting } from "@/gl/use-painting";
import type { Drawing } from "./drawing";
import { prepare } from "./paint";

type Props = { drawing: Drawing; animate: boolean; style: CSSProperties };

/** Draws a word's effect over its plain letters. */
export function EffectCanvas({ drawing, animate, style }: Props) {
  const ready = useCallback((width: number, height: number) => prepare(drawing, width, height), [drawing]);
  const { settings } = drawing.look;
  const ref = usePainting(ready, animate, "every" in settings ? settings.every : undefined);
  return <canvas ref={ref} className="peer absolute max-w-none" style={style} />;
}
