import type { ReactNode } from "react";
import type { Color } from "@/text/effects";

/** How a sheet looks before the glass is drawn, or if it can't be. */
export const plain = "bg-charcoal/85 outline outline-white/15 group-data-drawn/liquid:bg-transparent group-data-drawn/liquid:outline-transparent";

type Props = {
  children?: ReactNode;
  /** Clear glass is barely frosted, for a lens over something worth seeing. Don't put text on it. */
  clear?: boolean;
  /** Fills the glass with a color, for the one main button. */
  tint?: Color;
  /** Its size, place and corners. The glass follows them. */
  className?: string;
};

/** A sheet of iOS 26 glass. Only works inside a `LiquidScene`. */
export function Glass({ children, clear, tint, className = "" }: Props) {
  return (
    <div data-glass={clear ? "clear" : ""} data-tint={tint} className={`${plain} ${className}`}>
      {children}
    </div>
  );
}
