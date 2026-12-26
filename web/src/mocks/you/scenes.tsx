"use client";

import type { ReactNode } from "react";
import { Buddy } from "./buddy";
import { Pings } from "./pings";
import { Roast } from "./roast";
import type { Story } from "./story";
import { Streak } from "./streak";

/** The screens about a member and the others, after the music. One they have no data for is left out. */
export function youScenes({ pings, buddy, streak, roast }: Story) {
  const scenes: (() => ReactNode)[] = [];
  // What each is called in a link, as `?at=`.
  const names: string[] = [];
  const add = (name: string, scene: () => ReactNode) => {
    names.push(name);
    scenes.push(scene);
  };
  if (pings) add("pings", () => <Pings pings={pings} />);
  if (buddy) add("buddy", () => <Buddy buddy={buddy} />);
  if (streak) add("streak", () => <Streak streak={streak} />);
  add("roast", () => <Roast roast={roast} />);
  return { scenes, names };
}
