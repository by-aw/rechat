import type { Viewport } from "next";
import localFont from "next/font/local";
import { real } from "@/mocks/fm/real";
import { sample } from "@/mocks/fm/sample";
import { story } from "@/mocks/fm/story";
import { real as realYou } from "@/mocks/you/real";
import { sample as sampleYou } from "@/mocks/you/sample";
import { story as storyYou } from "@/mocks/you/story";
import { lines } from "@/wrapped/type";
import { Wrapped } from "@/wrapped/wrapped";

// BB Manual Mono Pro, the mono of the Wrapped frames. It's a paid font and browsers download it, so it needs a web
// licence before the site goes online. The files are in web/fonts, which git ignores.

// The Text cut: Semi Medium for nearly everything, Medium for "+90".
const manual = localFont({
  src: [
    { path: "../../fonts/BBManualMonoProTX-SemiMedium.otf", weight: "450" },
    { path: "../../fonts/BBManualMonoProTX-Medium.otf", weight: "500" },
  ],
  variable: "--font-manual",
  fallback: ["ui-monospace", "monospace"],
});

// The Original cut, with its one-storey "a": cursor notes, who wrote them, and captions.
const original = localFont({
  src: [{ path: "../../fonts/BBManualMonoProOR-Medium.otf", weight: "500" }],
  variable: "--font-manual-original",
  fallback: ["ui-monospace", "monospace"],
});

export const viewport: Viewport = {
  themeColor: "#000000",
  viewportFit: "cover",
  // The keyboard covers the page instead of squeezing it, so nothing changes size while you type a note.
  interactiveWidget: "resizes-visual",
};

export default function Home() {
  // A build has the made-up sample, or a member's real music and friends would be online for everyone until there's a login.
  const online = process.env.NODE_ENV === "production";
  const music = story(online ? sample : real());
  const you = storyYou(online ? sampleYou : realYou());
  return <Wrapped lines={lines()} music={music} you={you} className={`${manual.variable} ${original.variable}`} />;
}
