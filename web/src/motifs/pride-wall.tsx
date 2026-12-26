import { EffectText } from "@/text/effect-text";
import type { Color, Effect } from "@/text/effects";

/** word, effect, color, and the left and top edge of its capitals in the 1920 x 1080 frame */
const words: [string, Effect, Color | undefined, number, number, number?][] = [
  ["FREED", "neon", "cyan", -450.7, 0],
  ["SAFE", "hollow", undefined, 328.5, 0],
  ["TRANSNESS", "neon", "cyan", 936.5, 0],
  ["RIGHTS", "neon", "silver", -146.4, 231.7],
  ["PROTECTION", "frayed", undefined, 717.6, 231.7],
  ["BELONGING", "neon", "cyan", -1087, 454.3],
  ["SUPPORT", "neon", "green", 271.2, 454.3],
  ["BOUNDARIES", "scanline", undefined, 1307.4, 452],
  ["ICONIC", "neon", "white", -297.6, 677.7, 1.037],
  ["FREE", "glitch", undefined, 549.9, 679.8],
  ["LOVED", "neon", "cyan", 1185.5, 675],
  // The layer says GENDER, but only this much of it shows in Figma.
  ["GEN", "neon", "white", -297.6, 895.6, 1.037],
  ["TOGETHER", "neon", "purple", 247.4, 907],
  ["AWARE", "melt", undefined, 1461.9, 911.2, 1.037],
];

/** "Slide 16:9 - 15" from the Atelier file. */
export function PrideWall() {
  return (
    <div className="relative size-full overflow-hidden bg-black">
      {words.map(([word, effect, color, left, top, scale = 1]) => (
        <div key={word} className="absolute leading-[0]" style={{ left, top, fontSize: 234.9 * scale }}>
          <EffectText effect={effect} color={color}>
            {word}
          </EffectText>
        </div>
      ))}
    </div>
  );
}
