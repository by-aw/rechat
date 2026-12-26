import { Source_Sans_3 } from "next/font/google";
import type { CSSProperties, ReactNode } from "react";
import { shapes } from "@/glass/shapes";
import { ChaletText } from "@/text/chalet-text";
import { Scrub } from "./editor-client";
import styles from "./editor.module.css";
import { STEP, order, type EditorId } from "./editor-order";

/** One of the logos as a flat shape in the text color. */
export function Logo({ shape = "nibs", className }: { shape?: keyof typeof shapes; className?: string }) {
  const { width, height, d } = shapes[shape];
  return (
    <svg aria-hidden viewBox={`0 0 ${width} ${height}`} className={className}>
      <path d={d} fill="currentColor" stroke="currentColor" strokeWidth={1.5} />
    </svg>
  );
}

/** The closest free font to the one in Adobe's apps, and by Adobe too. For dialogs and the splash screen. */
const font = Source_Sans_3({ subsets: ["latin"], weight: ["400", "600"] });

const LANE = 64;
const bar = `absolute h-[52px] rounded-[16px] ${styles.grain}`;

/** The timeline under the viewer: four lanes, and a clip for each screen, with this screen's under the playhead. */
function Timeline({ id, animate }: { id: EditorId; animate: boolean }) {
  const index = order.findIndex((screen) => screen.id === id);
  return (
    <Scrub index={index} back={order[index - 1]?.id} more={index < order.length - 1} animate={animate}>
      {[0, 1, 2, 3].map((lane) => (
        <span key={lane} aria-hidden className={`${bar} left-0 bg-charcoal`} style={{ top: lane * LANE, width: order.length * STEP }} />
      ))}
      {order.map(({ id, clip }, i) => (
        <span key={id} aria-hidden className={`${bar} flex items-center overflow-hidden bg-silver px-[18px] text-[22px] whitespace-nowrap text-black/40`} style={{ top: (i % 3) * LANE, left: i * STEP, width: STEP }}>
          <ChaletText>{clip}</ChaletText>
        </span>
      ))}
    </Scrub>
  );
}

type EditorProps = {
  id: EditorId;
  animate: boolean;
  /** The viewer's background and layout. */
  className?: string;
  /** What's in the viewer. */
  children: ReactNode;
  /** A dialog over all of it. */
  dialog?: ReactNode;
};

/** One screen: the viewer as a big card, the timeline under it, and sometimes a dialog over both. */
export function Editor({ id, animate, className = "", children, dialog }: EditorProps) {
  return (
    <section className="relative flex size-full flex-col overflow-hidden bg-black text-white">
      <div className={`relative mx-5 mt-[calc(env(safe-area-inset-top)+2.25rem)] flex min-h-0 flex-1 flex-col overflow-hidden rounded-[36px] ${styles.grain} ${className}`}>{children}</div>
      <Timeline id={id} animate={animate} />
      {dialog}
    </section>
  );
}

/**
 * A dialog: a window in the middle of the screen, in the style of After Effects and Premiere Pro, with everything
 * behind it darkened. For whatever isn't the main thing on the screen.
 */
export function Dialog({ title, animate, children }: { title: string; animate: boolean; children: ReactNode }) {
  return (
    <div className={`${styles.scrim} ${font.className} ${animate ? styles.fade : ""}`}>
      <div role="dialog" aria-label={title} className={`${styles.dialog} ${animate ? styles.rise : ""}`}>
        <div aria-hidden className={styles.dialogTitle}>
          {title}
        </div>
        {children}
      </div>
    </div>
  );
}

/** A selected layer in the viewer: its box, a handle on each corner and side, and the anchor point in the middle. */
export function Bounds({ children, color = "white", anchor = true }: { children: ReactNode; color?: string; anchor?: boolean }) {
  const spots = [0, 50, 100];
  return (
    <span className={styles.bounds} style={{ "--label": `var(--color-${color})` } as CSSProperties}>
      {children}
      {spots.flatMap((top) => spots.map((left) => (top === 50 && left === 50 ? null : <span key={`${top} ${left}`} aria-hidden className={styles.handle} style={{ top: `${top}%`, left: `${left}%` }} />)))}
      {anchor && <span aria-hidden className={styles.anchor} />}
    </span>
  );
}

/**
 * The splash screen an Adobe app opens with, stood on its end for a phone: a dark card on a flat color, with the
 * artwork on top, then the app's icon and name, the small print, and who it's by. `children` is the artwork, and
 * `action` the button, which a real one doesn't have.
 */
export function Splash({ name, print, by, action, children }: { name: string; print: ReactNode; by: string; action: ReactNode; children: ReactNode }) {
  return (
    <section className={`flex size-full flex-col justify-center overflow-hidden bg-yellow px-5 pt-[calc(env(safe-area-inset-top)+2.25rem)] pb-[calc(env(safe-area-inset-bottom)+1.5rem)] ${font.className}`}>
      <div className={styles.splash}>
        <div className={styles.artwork}>{children}</div>
        <div className="flex flex-col gap-4 px-2 pt-5 pb-2">
          <h1 className="flex items-center gap-3 text-[21px] leading-none font-semibold text-white">
            <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-[10px] bg-atelier text-black">
              <Logo className="size-7" />
            </span>
            {name}
          </h1>
          <div className="flex flex-col gap-2 text-[12px] leading-[16px]">{print}</div>
          {/* Over the player's own buttons, which cover the whole screen. */}
          <div className="relative z-20 flex">{action}</div>
          <p aria-hidden className="mt-3 flex items-center gap-2 text-[13px] text-white">
            <Logo className="size-4 text-atelier" />
            {by}
          </p>
        </div>
      </div>
    </section>
  );
}
