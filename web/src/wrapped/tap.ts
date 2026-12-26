import { play } from "./sound";
import css from "./wrapped.module.css";

/** Only the class itself, without the ones it composes. */
const own = (name: string) => `.${name.split(" ")[0]}`;

/** What gives when it's tapped: the buttons, and anything that looks like you could poke it. Letters go one by one. */
const TAPPABLE = [
  `${own(css.option)}:not(:disabled)`,
  own(css.swipe),
  own(css.slab),
  own(css.share),
  own(css.avatar),
  own(css.badge),
  own(css.tagbox),
  own(css.coin),
  own(css.noted),
  own(css.row),
  `${own(css.tilt)} > div`,
  `${own(css.type)} path`,
  `${own(css.letters)} path`,
  "[data-tap]",
].join();

/** How long each pose is held, in ms. The same as in `pop`. */
const POSE = 70;

const wide = (element: Element) =>
  element instanceof SVGGraphicsElement
    ? element.getBBox().width
    : (element as HTMLElement).offsetWidth;

/** The selection box around a card is next to it, not in it, so it has to be found to move along. */
function selection(element: Element): Element[] {
  if (!(element instanceof HTMLElement)) return [];
  const near = (a: number, b: number) => Math.abs(a - b) < 4;
  return [...(element.parentElement?.children ?? [])].filter(
    (other) =>
      other instanceof HTMLElement &&
      other.matches(own(css.select)) &&
      near(other.offsetLeft, element.offsetLeft) &&
      near(other.offsetTop, element.offsetTop) &&
      near(other.offsetWidth, element.offsetWidth) &&
      near(other.offsetHeight, element.offsetHeight),
  );
}

/**
 * Squashes what was pressed a little and twists it to a random side, in stop motion. It stays like that until the finger
 * lifts, then wobbles back. It uses `scale` and `rotate`, as everything else moves with `transform`, so the two add up.
 */
export function tap(target: EventTarget) {
  const hit = target instanceof Element ? target.closest(TAPPABLE) : null;
  if (!hit) return;
  play("tap-down");
  // The button along the bottom edge would come away from the sides of the screen, so only its text moves.
  const thing = hit.matches(own(css.slab)) ? hit.firstElementChild! : hit;

  // Big things turn and shrink less, or their corners would go a long way.
  const width = wide(thing);
  const most = Math.min(8, Math.max(2, 1600 / Math.max(width, 1)));
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const side = Math.random() < 0.5 ? -1 : 1;
  const twist = calm ? 0 : side * most * (0.7 + Math.random() * 0.5);
  const squash = width > 500 ? 0.06 : 0.12;

  /** `by` is how far into the press it is: 1 is all the way, and below 0 is past where it started. */
  const pose = (by: number): Keyframe => ({
    scale: String(1 - squash * by),
    rotate: `${twist * by}deg`,
    easing: "step-end",
  });

  const lifted = new Promise<void>((resolve) => {
    const done = new AbortController();
    const lift = () => {
      play("tap-up");
      done.abort();
      resolve();
    };
    for (const type of ["pointerup", "pointercancel"])
      window.addEventListener(type, lift, { signal: done.signal });
  });

  for (const element of [thing, ...selection(thing)]) {
    for (const old of element.getAnimations()) if (old.id === "tap") old.cancel();
    const press = element.animate([pose(calm ? 1 : 0.55), pose(1), pose(1)], {
      id: "tap",
      duration: POSE * 2,
      fill: "forwards",
    });
    // A quick tap still shows every pose. Cancelling it, for the next tap, ends up in the empty catch.
    Promise.all([press.finished, lifted])
      .then(() => {
        if (press.playState === "idle") return;
        press.cancel();
        if (calm) return;
        element.animate([pose(-0.5), pose(0.3), pose(-0.12), pose(0)], {
          id: "tap",
          duration: POSE * 3,
        });
      })
      .catch(() => {});
  }
}
