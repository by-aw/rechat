import type { ComponentType } from "react";
import { Event } from "./event";
import { PrideWall } from "./pride-wall";

export type Motif = {
  name: string;
  /** The original, in public/motifs. */
  png: string;
  /** The original's size in CSS pixels. The coded version is compared at this size. */
  width: number;
  height: number;
  /** Fills the box it's put in. */
  Component: ComponentType;
};

/** Every motif that's been remade in code. They show up at /motifs while developing. */
export const motifs: Motif[] = [
  { name: "Pride wall", png: "/motifs/pride-wall.png", width: 1920, height: 1080, Component: PrideWall },
  { name: "Event", png: "/motifs/event.png", width: 1538, height: 779, Component: Event },
];
