import type { Color } from "@/text/effects";

/** One of the brand colors, as CSS a canvas can use. */
export const css = (color: Color) => getComputedStyle(document.documentElement).getPropertyValue(`--color-${color}`).trim();

/** One of the brand colors as Display P3, 0 to 1, for a shader. */
export function p3(color: Color) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1;
  const context = canvas.getContext("2d", { colorSpace: "display-p3" })!;
  context.fillStyle = css(color);
  context.fillRect(0, 0, 1, 1);
  return [...context.getImageData(0, 0, 1, 1, { colorSpace: "display-p3" }).data.slice(0, 3)].map((n) => n / 255);
}
