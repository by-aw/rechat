import { CAP_HEIGHT, FONT_SIZE, em } from "@/text/metrics";
import type { Outline } from "@/text/outline";
import { GlassCanvas } from "./glass-canvas";
import type { Drawing } from "./paint";
import type { GlassSettings } from "./settings";
import { shapes } from "./shapes";

type Props = { outline: Outline; settings: GlassSettings; animate: boolean };

/** A line of text under glass. Works on the server, and in the browser for trying settings out. */
export function GlassWord({ outline: { d, width }, settings, animate }: Props) {
  const { shape, size, x, y, depth, refraction, dispersion } = settings;
  const { width: w, height: h } = shapes[shape];
  const wide = size * FONT_SIZE;
  // The furthest the glass can pull the letters.
  const reach = wide * 0.14 * (depth / 100) * refraction * ((1 + 0.52 * dispersion) / 1.52);
  const tail = FONT_SIZE * 0.25;
  const area = { x: -reach, y: -reach, width: width + reach * 2, height: CAP_HEIGHT + tail + reach * 2 };
  const drawing: Drawing = {
    letters: d,
    center: [x * FONT_SIZE, CAP_HEIGHT - y * FONT_SIZE],
    size: wide * (Math.max(w, h) / w),
    area,
    settings,
  };

  return (
    <span className="relative inline-block shrink-0" style={{ width: em(width), height: em(CAP_HEIGHT) }}>
      <GlassCanvas
        drawing={drawing}
        animate={animate}
        style={{ left: em(area.x), top: em(area.y), width: em(area.width), height: em(area.height) }}
      />
      {/* Plain letters, until the glass is drawn or if it can't be. */}
      <svg
        viewBox={`0 0 ${width.toFixed(1)} ${CAP_HEIGHT.toFixed(1)}`}
        className="absolute inset-0 size-full overflow-visible peer-data-drawn:invisible"
      >
        <path d={d} fill={`var(--color-${settings.color})`} />
      </svg>
    </span>
  );
}
