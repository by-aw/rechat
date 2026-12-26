// Puts a free font in place of each paid one that's missing from web/fonts, so the site runs without them.
// It runs by itself before `npm run dev` and `npm run build`, and never replaces a file that's already there.
import { copyFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";

const fonts = new URL("../fonts/", import.meta.url);
const next = new URL("../node_modules/next/dist/", import.meta.url);

// Both are Geist, which is free (SIL Open Font License) and comes with Next. After a Next upgrade they may have moved.
const sans = new URL("compiled/@vercel/og/Geist-Regular.ttf", next);
const mono = new URL("next-devtools/server/font/geist-mono-latin.woff2", next);

const paid = {
  "Chalet-LondonSixty.otf": sans,
  "BBManualMonoProTX-SemiMedium.otf": mono,
  "BBManualMonoProTX-Medium.otf": mono,
  "BBManualMonoProOR-Medium.otf": mono,
};

mkdirSync(fonts, { recursive: true });
const standIns = Object.entries(paid).filter(([name, free]) => {
  const file = new URL(name, fonts);
  if (!existsSync(file)) copyFileSync(free, file);
  return readFileSync(file).equals(readFileSync(free));
});

if (standIns.length) {
  console.warn(
    `\nUsing free stand-in fonts for:\n${standIns.map(([name]) => `  ${name}`).join("\n")}\n` +
      "Letter shapes and spacing won't match the design. Don't put this build online.\n",
  );
}
