import type { Viewport } from "next";
import localFont from "next/font/local";
import { notFound } from "next/navigation";
import { ClockFloodPlayer } from "@/mocks/clock-flood";
import { lines } from "@/wrapped/type";

// The same as in app/page.tsx, which has why.
const manual = localFont({
  src: [
    { path: "../../../../fonts/BBManualMonoProTX-SemiMedium.otf", weight: "450" },
    { path: "../../../../fonts/BBManualMonoProTX-Medium.otf", weight: "500" },
  ],
  variable: "--font-manual",
  fallback: ["ui-monospace", "monospace"],
});

export const viewport: Viewport = {
  themeColor: "#000000",
  viewportFit: "cover",
};

/** Clockboard with clocks that fill the screen from the bottom, to compare with the one at `/`. For development only. */
export default function ClocksPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return <ClockFloodPlayer lines={lines()} className={manual.variable} />;
}
