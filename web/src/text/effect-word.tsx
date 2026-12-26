import { drawWord, type Look } from "./drawing";
import { EffectCanvas } from "./effect-canvas";
import { CAP_HEIGHT, em } from "./metrics";
import type { Outline } from "./outline";

type Props = { outline: Outline; look: Look; animate: boolean };

/** One word in one of the effects. Works on the server, and in the browser for trying settings out. */
export function EffectWord({ outline, look, animate }: Props) {
  const drawing = drawWord(outline, look);
  const { area } = drawing;
  const lines = look.effect === "hollow" || look.effect === "scanline";
  const paint = `var(--color-${look.settings.color})`;

  return (
    <span className="relative shrink-0" style={{ width: em(outline.width), height: em(CAP_HEIGHT) }}>
      <EffectCanvas
        drawing={drawing}
        animate={animate}
        style={{ left: em(area.x), top: em(area.y), width: em(area.width), height: em(area.height) }}
      />
      {/* Plain letters, until the effect is drawn or if it can't be. */}
      <svg
        viewBox={`0 0 ${outline.width.toFixed(1)} ${CAP_HEIGHT.toFixed(1)}`}
        className="absolute inset-0 size-full overflow-visible peer-data-drawn:invisible"
      >
        <path d={outline.d} fill={lines ? "none" : paint} stroke={lines ? paint : "none"} strokeWidth={3} />
      </svg>
    </span>
  );
}
