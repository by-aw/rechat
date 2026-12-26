"use client";

import { useEffect, useState } from "react";

/** How smoothly the page is running, for checking on other browsers and phones. */
export function Speed() {
  const [text, setText] = useState("measuring…");

  useEffect(() => {
    let gaps: number[] = [];
    let last = 0;
    let drawn = 0;
    let request = requestAnimationFrame(function frame(now) {
      if (last) gaps.push(now - last);
      last = now;
      const words = document.querySelectorAll("canvas[data-drawn]").length;
      if (words && !drawn) drawn = now;
      if (gaps.length && gaps.reduce((a, b) => a + b) > 2000) {
        const fps = Math.round(1000 / (gaps.reduce((a, b) => a + b) / gaps.length));
        setText(`${fps} fps, slowest frame ${Math.round(Math.max(...gaps))} ms, ${words} words drawn, first at ${(drawn / 1000).toFixed(1)} s`);
        gaps = [];
      }
      request = requestAnimationFrame(frame);
    });
    return () => cancelAnimationFrame(request);
  }, []);

  return <p className="fixed right-4 bottom-4 z-10 rounded-md bg-white px-2.5 py-1 text-sm text-black tabular-nums">{text}</p>;
}

/** Goes to the section in the link. Safari doesn't, because the sections arrive after the page. */
export function GoToSection() {
  useEffect(() => {
    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
  }, []);
  return null;
}
