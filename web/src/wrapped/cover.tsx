"use client";

import { useEffect, useRef } from "react";
import { logo, rechat } from "./art";
import {
  Backdrop,
  BLACK,
  Card,
  cx,
  Letters,
  Rise,
  Select,
  SKY,
  Swipe,
  T,
  useBeats,
} from "./parts";
import { editVertices } from "./vertices";
import css from "./wrapped.module.css";

/** When the name, the note and "Swipe" come in, after the logo has drawn itself. */
const BEATS = [1700, 2500, 3900];

/** Frame 01: the logo as an outline, with points to drag, and the name selected like a text layer. */
export function Cover() {
  const beat = useBeats(BEATS);
  const outline = useRef<SVGSVGElement>(null);
  useEffect(() => editVertices(outline.current!), []);
  return (
    <>
      <Backdrop color={BLACK} />
      <svg
        ref={outline}
        className={cx(css.abs, css.logo)}
        style={{ left: 0, top: 0, overflow: "visible" }}
        width="1092"
        height="2197"
        viewBox="0 0 1092 2197"
        role="img"
        aria-label="atelier"
        dangerouslySetInnerHTML={{ __html: logo }}
      />
      {beat >= 1 && (
        <Rise>
          <Letters paths={rechat} fill={SKY} label="Rechat" />
          <Select
            x={46.6}
            y={1140.7}
            w={995.7}
            h={271.7}
            color={SKY}
            base={[{ y: 1357, x1: 54, x2: 1030 }]}
          />
        </Rise>
      )}
      {beat >= 2 && (
        <Card
          x={42.4}
          y={1513.2}
          w={855}
          h={283}
          label="Frame 28832848432"
          className={css.arrive}
        >
          <T x={29} y={22.1} typed delay={300}>
            {"dive into your and\nthe community’s\nstats for 2026"}
          </T>
        </Card>
      )}
      {beat >= 3 && <Swipe />}
    </>
  );
}
