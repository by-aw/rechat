"use client";

import { useState } from "react";
import { Player } from "@/wrapped/wrapped";
import { musicScenes } from "./scenes";
import type { Story } from "./story";

/** The music sequence by itself, in the player of `/`. */
export function Music({ story, className }: { story: Story; className?: string }) {
  // Made once, or every screen would start over.
  const [screens] = useState(() => musicScenes(story));
  return <Player lines={story} className={className} sequence={screens} />;
}
