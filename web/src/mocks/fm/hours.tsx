"use client";

import { useEffect, useRef } from "react";
import { Backdrop, Bar, BLACK, cx, FAINT, Glyphs, Rise, Select, SKY, Swipe, T, useCount, vars, YELLOW } from "@/wrapped/parts";
import type { Line } from "@/wrapped/type";
import css from "@/wrapped/wrapped.module.css";
import { CoverArt } from "./cover";
import { Still, useStill, useStory } from "./fm-parts";
import m from "./fm.module.css";
import type { Part } from "./story";

/** The ring in Figma's screens 31 and 32: its middle, how far out the middle of each cover is, and their size. */
const MIDDLE = { x: 546, y: 1098 };
const RADIUS = 561;
const SIZE = 216;

/** How far around the ring is in each pose. From screen 31 to 32 it goes half way around, as one move that eases in and out. */
const TURNS = [0, 0.019, 0.084, 0.206, 0.375, 0.558, 0.715, 0.833, 0.914, 0.965, 0.992, 1];
const POSE = 120;

/** How long the ring takes to go around once while it idles. It glides, unlike the turn before it. */
const LAP = 60_000;

/**
 * When the ring started to idle, on the page's clock. The next screen has the same ring and goes on from there, so it
 * doesn't jump.
 */
let idling: number | null = null;

/**
 * The covers, in a ring. They stay upright while it turns. Once it's `idle` it goes on slowly, for good. The screen that
 * takes over from another `continues` its ring.
 */
function Ring({
  covers,
  turn,
  idle,
  fresh,
  continues,
}: {
  covers: { url: string; swapped?: boolean }[];
  turn: number;
  idle: boolean;
  fresh?: boolean;
  continues?: boolean;
}) {
  const ring = useRef<HTMLDivElement>(null);
  const still = useStill();
  useEffect(() => {
    if (!idle || still || !ring.current) return;
    if (!continues || idling === null) idling = Number(document.timeline.currentTime);
    const start = idling;
    // The covers turn back as far as the ring turns, all from the same moment, which keeps them upright.
    const spin = (element: Element, degrees: number) => {
      const animation = element.animate([{ transform: "rotate(0deg)" }, { transform: `rotate(${degrees}deg)` }], {
        duration: LAP,
        iterations: Infinity,
      });
      animation.startTime = start;
      return animation;
    };
    const spins = [spin(ring.current, 360), ...[...ring.current.children].map((cover) => spin(cover, -360))];
    return () => spins.forEach((animation) => animation.cancel());
  }, [idle, still, continues, covers.length]);

  return (
    // It has no size, so it turns around its middle.
    <div ref={ring} data-stays className={css.abs} style={{ left: MIDDLE.x, top: MIDDLE.y }}>
      {covers.map(({ url, swapped }, i) => {
        const angle = (i / covers.length + turn / 2) * 2 * Math.PI;
        return (
          <div
            key={i}
            className={css.abs}
            style={{
              left: RADIUS * Math.sin(angle) - SIZE / 2,
              top: -RADIUS * Math.cos(angle) - SIZE / 2,
            }}
          >
            <div key={url} className={cx(m.cover, (fresh || swapped) && css.pop)} style={fresh ? vars({ i, delay: `${COVERS}ms` }) : undefined} data-tap>
              <CoverArt url={url} size={SIZE} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** A line of big lettering in the middle of the ring, over the covers it reaches. `y` is its baseline. With its `size`, it's selected. */
function Big({ line, y, fill, label, size }: { line: Line; y: number; fill?: string; label: string; size?: number }) {
  const x = MIDDLE.x - line.width / 2;
  return (
    <div className={m.lifted}>
      <Glyphs line={line} x={x} y={y} fill={fill} label={label} />
      {size && <Select x={x - 14} y={y - size * 0.867} w={line.width + 28} h={size * 1.119} color={YELLOW} base={[{ y: y + 4, x1: x, x2: x + line.width }]} />}
    </div>
  );
}

/** The baseline of the line above the ring, where "now playing" is two screens on, and of one in its middle. */
const TOP = 289;
const middle = (size: number) => MIDDLE.y + size * 0.308;

/** Last.fm's logo, from Figma. */
const LASTFM =
  "M46.9414 47.9886L44.4662 41.4041C44.4662 41.4041 40.4441 45.7942 34.4125 45.7942C29.0754 45.7942 25.2862 41.2527 25.2862 33.9865C25.2862 24.6769 30.0808 21.3466 34.7992 21.3466C41.6046 21.3466 43.7699 25.6607 45.6265 31.1863L48.1017 38.7553C50.576 46.0966 55.2164 52.0003 68.596 52.0003C78.1869 52.0003 84.683 49.1244 84.683 41.5558C84.683 35.425 81.1249 32.2458 74.4735 30.7319L69.524 29.6724C66.1214 28.9156 65.1161 27.5531 65.1161 25.2823C65.1161 22.7089 67.2037 21.195 70.6072 21.195C74.3194 21.195 76.33 22.5575 76.6396 25.8121L84.3734 24.9036C83.7547 18.0918 78.9599 15.2913 71.0712 15.2913C64.1111 15.2913 57.305 17.8647 57.305 26.1148C57.305 31.2617 59.8572 34.5166 66.2757 36.0302L71.5355 37.2408C75.4797 38.1492 76.794 39.7385 76.794 41.9339C76.794 44.7338 74.0101 45.8693 68.7509 45.8693C60.9396 45.8693 57.6919 41.8579 55.8354 36.3323L53.2832 28.7639C50.0355 18.9243 44.8531 15.2913 34.5669 15.2913C23.1983 15.2913 17.1655 22.3302 17.1655 34.2889C17.1655 45.7939 23.1983 52 34.0261 52C42.7643 52 46.9414 47.9886 46.9414 47.9886ZM13.8444 44.431C13.0711 44.6584 12.2975 44.8097 11.2922 44.8097C9.43592 44.8097 8.12099 43.9775 8.12099 41.7819V0.529766H0V43.6742C0 49.3509 4.02213 51.6981 8.73964 51.6981C10.2866 51.6981 11.7562 51.4705 13.6124 51.017L13.8444 44.431ZM111.675 43.2201C109.664 44.5833 107.962 45.2647 105.642 45.2647C102.703 45.2647 101.079 43.7508 101.079 40.0418V22.329H111.752V16.1229H101.156V7.72032L92.9581 8.70446V16.1226H87.776V22.3288H92.9581V41.706C92.9581 48.6709 97.0569 51.9997 103.709 51.9997C107.344 51.9997 110.592 51.3195 113.145 49.8815L111.675 43.2201ZM118.728 45.9447C118.728 49.0487 121.204 51.5462 124.374 51.5462C127.701 51.5462 130.175 49.0487 130.175 45.9447C130.175 42.7658 127.7 40.3446 124.374 40.3446C121.204 40.3446 118.728 42.7658 118.728 45.9447ZM138.582 22.329V51.0921H146.703V22.329H155.83V16.1229H146.703V12.9435C146.703 8.17527 148.792 6.66137 152.195 6.66137C154.592 6.66137 156.217 7.19055 158.073 8.17527L159.388 1.51362C157.222 0.529766 154.67 0 151.576 0C144.77 0 138.582 3.17889 138.582 12.6404V16.1229H133.401V22.329H138.582ZM188.189 23.011C187.261 17.3341 183.471 15.2896 178.521 15.2896C173.572 15.2896 169.318 17.4849 167.461 22.8588L166.456 16.1229H159.882V51.0921H168.003V31.3371C168.003 24.5998 171.561 22.0263 175.35 22.0263C179.295 22.0263 180.919 24.5998 180.919 28.7628V51.0918H188.963V31.2611C188.963 24.5995 192.598 22.026 196.388 22.026C200.255 22.026 201.879 24.5995 201.879 28.7625V51.0915H210V25.9632C210 18.4696 205.514 15.2896 199.558 15.2896C194.532 15.2896 190.046 17.4849 188.189 23.011Z";

/** "via last.fm", under the number. It `pops` in on the first screen, and is still there on the second. */
function Via({ pops }: { pops?: boolean }) {
  return (
    <div data-stays={pops ? "" : undefined} className={cx(css.abs, pops && css.pop)} style={{ left: 388, top: 1244, width: 318, height: 52 }}>
      <T x={0} y={6} size={47} color={FAINT}>
        via
      </T>
      <svg className={css.abs} style={{ left: 108, top: 0 }} width="210" height="52" viewBox="0 0 210 52" role="img" aria-label="last.fm">
        <path d={LASTFM} fill={FAINT} />
      </svg>
    </div>
  );
}

/** When the first cover pops in, and "y'all listened": a little before the last cover is done, at 1550. */
const COVERS = 500;
const LISTENED = 1150;
/** 1: the ring turns. 2: the number, while it does. 3: "via last.fm". 4: "Swipe". */
const TOTAL = [2600, 3080, 4500, 5300];

/** How many hours the server listened to together. */
export function Hours({ hours }: { hours: Part<"hours"> }) {
  const { listened, size, label, totals, covers } = hours;
  const still = useStill();
  const beat = useStory(TOTAL);
  const turning = useCount(TURNS.length - 1, POSE, beat >= 1);
  const ticking = useCount(totals.length - 1, POSE, beat >= 2);
  const turn = TURNS[still ? TURNS.length - 1 : turning];
  const line = totals[still ? totals.length - 1 : ticking];

  return (
    <Still>
      <Backdrop color={BLACK} />
      <Ring covers={covers.map((url) => ({ url }))} turn={turn} idle={turn === 1} fresh />
      {/* It stays, so it reads on into the number. All of it but "Swipe" is still there on the next screen. */}
      <Rise delay={LISTENED}>
        <div data-stays>
          <Big line={listened} y={TOP} label="y’all listened" />
        </div>
      </Rise>
      {beat >= 2 && (
        <Rise>
          <div data-stays>
            <Big line={line} y={middle(size)} fill={SKY} label={label} size={size} />
          </div>
        </Rise>
      )}
      {beat >= 3 && <Via pops />}
      <Bar />
      {beat >= 4 && <Swipe />}
    </Still>
  );
}

/** 1: the covers start to change. 2: the text does. 3: "Swipe". */
const YOURS = [400, 700, 2700];
/** The time between one cover changing and the next. */
const SWAP = 120;

/**
 * How many of those hours were the member's. It goes on from the last screen as it was: "y'all listened" is edited into
 * "you listened", and the number counts down to theirs.
 */
export function Share({ share }: { share: Part<"share"> }) {
  const { label, listened, counts, covers } = share;
  const still = useStill();
  const beat = useStory(YOURS);
  const swapping = useCount(covers.length, SWAP, beat >= 1);
  const editing = useCount(listened.length - 1, POSE, beat >= 2);
  const ticking = useCount(counts.length - 1, POSE, beat >= 2);
  const swapped = still ? covers.length : swapping;
  const { line, size } = counts[still ? counts.length - 1 : ticking];

  return (
    <Still>
      <Backdrop color={BLACK} />
      <Ring covers={covers.map(({ before, after }, i) => (after && i < swapped ? { url: after, swapped: true } : { url: before }))} turn={1} idle continues />
      <Big line={listened[still ? listened.length - 1 : editing]} y={TOP} label="you listened" />
      <Big line={line} y={middle(size)} fill={SKY} label={label} size={size} />
      <Via />
      <Bar />
      {beat >= 3 && <Swipe />}
    </Still>
  );
}
