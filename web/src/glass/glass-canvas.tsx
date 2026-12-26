"use client";

import { useCallback, type CSSProperties } from "react";
import { usePainting } from "@/gl/use-painting";
import { prepare, type Drawing } from "./paint";

type Props = { drawing: Drawing; animate: boolean; style: CSSProperties };

/** Draws a word under glass, over its plain letters. */
export function GlassCanvas({ drawing, animate, style }: Props) {
  const ready = useCallback((width: number, height: number) => prepare(drawing, width, height), [drawing]);
  const ref = usePainting(ready, animate);
  return <canvas ref={ref} className="peer absolute max-w-none" style={style} />;
}
