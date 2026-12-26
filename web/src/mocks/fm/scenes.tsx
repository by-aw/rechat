"use client";

import type { ReactNode } from "react";
import { Carried } from "./carried";
import { Heist } from "./heist";
import { Hours, Share } from "./hours";
import { Jumble } from "./jumble";
import { NowPlaying } from "./now-playing";
import type { Story } from "./story";

/**
 * The music screens a member gets, at `/` and at `/mocks/music`. Someone without Last.fm only gets the server's hours
 * and the jumble. The numbers are places in `scenes`.
 */
export function musicScenes({ hours, share, playing, carried, heist, jumble }: Story) {
  const scenes: (() => ReactNode)[] = [() => <Hours hours={hours} />];
  // What each is called in a link, as `?at=`.
  const names = ["hours"];
  // The same ring of covers goes on into the next screen, so it doesn't slide.
  const morphs = share ? [scenes.length] : [];
  if (share) {
    names.push("your-hours");
    scenes.push(() => <Share share={share} />);
  }
  if (playing) {
    names.push("now-playing");
    scenes.push(() => <NowPlaying playing={playing} />);
  }
  if (carried) {
    names.push("plays");
    scenes.push(() => <Carried carried={carried} />);
  }
  const ceiled = heist ? [scenes.length] : [];
  if (heist) {
    names.push("crown");
    scenes.push(() => <Heist heist={heist} />);
  }
  if (jumble) {
    names.push("jumble");
    scenes.push(() => <Jumble jumble={jumble} />);
  }
  return { scenes, ceiled, morphs, names };
}
