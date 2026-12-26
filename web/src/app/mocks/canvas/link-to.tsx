"use client";

import { use, type ReactNode } from "react";
import { Reveal } from "@/canvas/canvas";
import { Advance } from "@/mocks/advance";

/** Makes a screen's white button show the next screen on the canvas. */
export function LinkTo({ id, children }: { id?: string; children: ReactNode }) {
  const reveal = use(Reveal);
  return <Advance value={() => id && reveal(id)}>{children}</Advance>;
}
