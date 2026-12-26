import Image from "next/image";
import type { CSSProperties, ReactNode } from "react";
import { shapes, type ShapeName } from "@/glass/shapes";
import styles from "./aqua.module.css";
import { room } from "./room-data";

/** One of the logos as a flat shape in the text color. */
export function Glyph({ shape, className }: { shape: ShapeName; className?: string }) {
  const { width, height, d } = shapes[shape];
  return (
    <svg aria-hidden viewBox={`0 0 ${width} ${height}`} className={className}>
      {/* The thin line hides the seams where the pieces of the path meet. */}
      <path d={d} fill="currentColor" stroke="currentColor" strokeWidth={1.5} />
    </svg>
  );
}

type Tone = "blue" | "nib" | "green" | "orange" | "graphite";

/**
 * An icon as a ball of gel, `size` pixels across. With `shape` it's a logo, with `id` a member's avatar, and with only
 * a `name` their initial.
 */
export function Orb({ shape, name, id, tone = "blue", size = 64, className = "" }: { shape?: ShapeName; name?: string; id?: string; tone?: Tone; size?: number; className?: string }) {
  return (
    <span aria-hidden className={`${styles.orb} ${tone === "blue" ? "" : styles[tone]} ${id ? styles.photo : ""} ${className}`} style={{ "--size": `${size}px` } as CSSProperties}>
      {id ? <Image src={`/mocks/avatars/${id}`} alt="" width={96} height={96} draggable={false} /> : shape ? <Glyph shape={shape} /> : [...(name ?? "")][0]?.toUpperCase()}
    </span>
  );
}

/** The Aqua Blue desktop picture: soft bands of lighter blue curving across it. Drawn, not Apple's file. */
function Wallpaper() {
  return (
    <svg aria-hidden viewBox="0 0 375 812" preserveAspectRatio="xMidYMid slice" className={styles.wallpaper}>
      <defs>
        <filter id="aqua-soft" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="5" />
        </filter>
        <radialGradient id="aqua-light" cx="0.85" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#8db6ee" stopOpacity="0.55" />
          <stop offset="1" stopColor="#8db6ee" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="375" height="812" fill="url(#aqua-light)" />
      <g fill="#fff" filter="url(#aqua-soft)">
        <path d="M-60 560C70 400 250 310 440 250V350C270 400 100 500-60 690Z" opacity="0.1" />
        <path d="M-60 90C120 170 290 330 440 600V760C300 500 130 310-60 220Z" opacity="0.07" />
        <path d="M-60 330C110 300 300 380 440 520V560C290 440 110 370-60 410Z" opacity="0.08" />
        <path d="M140-40C210 120 220 330 150 560S20 800-20 860H-60V700C40 600 110 470 110 300S70 40 40-40Z" opacity="0.06" />
      </g>
    </svg>
  );
}

/** Stand-ins for the Dock when there's no data/ to read avatars from. */
const stand: { name: string; tone: Tone }[] = [
  { name: "marzipan", tone: "orange" },
  { name: "bexley", tone: "green" },
  { name: "tomato girl", tone: "graphite" },
];

/**
 * The whole screen as a Mac OS X desktop: the menu bar, the windows, and the Dock with atelier, a few members and Nib
 * in it. `app` is the menu in bold. `bare` is the desktop picture alone, as at the login window.
 */
export function Desktop({ app = "Wrapped", bare = false, children }: { app?: string; bare?: boolean; children: ReactNode }) {
  const people = room().people.slice(0, 3);
  return (
    <section className={styles.desk}>
      <Wallpaper />
      {!bare && (
        <div aria-hidden className={styles.menubar}>
          <b>{app}</b>
          <span>File</span>
          <span>Edit</span>
          {/* In the middle, where the Public Beta had its apple. */}
          <Glyph shape="nibs" className={styles.menulogo} />
        </div>
      )}
      <div className={styles.stage}>{children}</div>
      {!bare && (
        <div aria-hidden className={styles.dock}>
          <span className={`${styles.dockItem} ${styles.running}`}>
            <Orb shape="nibs" size={38} />
          </span>
          {people.length
            ? people.map(({ id }) => (
                <span key={id} className={styles.dockItem}>
                  <Orb id={id} size={38} />
                </span>
              ))
            : stand.map(({ name, tone }) => (
                <span key={name} className={styles.dockItem}>
                  <Orb name={name} tone={tone} size={38} />
                </span>
              ))}
          <span className={styles.divider} />
          <span className={`${styles.dockItem} ${styles.running}`}>
            <Orb shape="nib" tone="nib" size={38} />
          </span>
        </div>
      )}
    </section>
  );
}

type WindowProps = {
  title?: string;
  /** Which of close, minimize and zoom work. An alert or a panel has none, and an About box can't zoom. */
  lights?: "all" | "no-zoom" | "none";
  /** The pill on the right that hides a toolbar. */
  pill?: boolean;
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
};

/** A window: the pinstriped title bar with its three lights, and whatever's in it. */
export function Window({ title, lights = "all", pill = false, children, className = "", style }: WindowProps) {
  return (
    <div className={`${styles.window} ${className}`} style={style}>
      <div className={styles.titlebar}>
        {lights !== "none" && (
          <span aria-hidden className={styles.lights}>
            <span className={`${styles.light} ${styles.close}`} />
            <span className={`${styles.light} ${styles.minimize}`} />
            <span className={`${styles.light} ${lights === "all" ? styles.zoom : ""}`} />
          </span>
        )}
        {title && <span className={styles.title}>{title}</span>}
        {pill && <span aria-hidden className={styles.toolbarPill} />}
      </div>
      {children}
    </div>
  );
}

/** A label on the right of its column, then what it's for: how every Aqua form is laid out. */
export function Row({ label, children, width = "5.5rem" }: { label: string; children: ReactNode; width?: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className="shrink-0 text-right" style={{ width }}>
        {label}
      </span>
      <span className="flex min-w-0 flex-1 items-center gap-2">{children}</span>
    </div>
  );
}

/** A scroll bar down the right edge, with the resize corner under it. */
export function Scrollbar() {
  return (
    <div aria-hidden className={styles.scrollbar}>
      <span className={styles.scroller} />
      <span className={styles.arrow} />
      <span className={`${styles.arrow} ${styles.down}`} />
      <span className={styles.grip} />
    </div>
  );
}

export function Progress({ value, animate, delay = 300 }: { value: number; animate: boolean; delay?: number }) {
  return (
    <span aria-hidden className={`${styles.progress} block flex-1`}>
      <span className={`${styles.bar} ${animate ? styles.filling : ""}`} style={{ "--value": value, "--delay": `${delay}ms` } as CSSProperties} />
    </span>
  );
}
