"use client";

import { rechat } from "./art";
import {
  ATELIER,
  Backdrop,
  BLACK,
  Card,
  Coin,
  cx,
  Letters,
  Rise,
  Select,
  SKY,
  T,
  useBeats,
  useStage,
  vars,
} from "./parts";
import css from "./wrapped.module.css";

/** Designs the server showed off this year. The frame has two empty boxes and a made-up caption for now. */
const SHOWCASE = [
  { y: 709.1, caption: "lorem ipsum showcased design" },
  { y: 1631, caption: "lorem ipsum showcased design" },
];

/** 1: the coins. 2: the showcase. */
const BEATS = [800, 1400];

/** Frame 30: the coins you ended up with, and the year's showcased designs to scroll through. */
export function Ending() {
  const { coins, index, goTo } = useStage();
  const beat = useBeats(BEATS);

  return (
    <>
      <Backdrop color={BLACK} />
      <div className={css.scroll} data-scrolls>
        <div className={css.scrolled} style={{ height: 2510 }}>
          {/* Once the screen itself has nearly glided in. */}
          <Rise delay={400}>
            <Letters
              paths={rechat}
              dx={1.5}
              dy={-1020.3}
              fill={SKY}
              label="Rechat"
            />
            <Select x={48.1} y={120.4} w={995.7} h={271.7} color={SKY} />
          </Rise>
          {beat >= 1 && (
            <Card
              x={149.3}
              y={472}
              w={808}
              h={110}
              label={null}
              className={cx(css.tally, css.mono, css.arrive)}
            >
              you got
              <b style={{ color: ATELIER }}>{coins}</b>
              <Coin flow />
              <span>atelier coin{coins === 1 ? "" : "s"}</span>
            </Card>
          )}
          {beat >= 2 &&
            SHOWCASE.map((design, i) => (
              <div
                key={i}
                data-tap
                className={cx(css.abs, css.arrive)}
                style={{
                  left: 38.5,
                  top: design.y,
                  width: 1013.3,
                  height: 738,
                  background: "var(--color-silver)",
                  ...vars({ i, gap: "200ms" }),
                }}
              >
                <T x={0} y={738 + 39} size={35.286} className={css.small}>
                  {design.caption}
                </T>
              </div>
            ))}
        </div>
      </div>
      <button type="button" className={css.slab} onClick={() => goTo(index - 1)}>
        <span>back to notes</span>
      </button>
    </>
  );
}
