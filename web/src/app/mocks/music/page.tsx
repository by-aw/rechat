import type { Viewport } from "next";
import localFont from "next/font/local";
import { notFound } from "next/navigation";
import { Music } from "@/mocks/fm/fm";
import { real } from "@/mocks/fm/real";
import { story } from "@/mocks/fm/story";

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

/** The music screens, in the style of `/` and in its player. For development only. */
export default function MusicPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return <Music story={story(real())} className={manual.variable} />;
}
