import type { ComponentType } from "react";
import { AquaClocks, AquaCover, AquaDuo, AquaGuess, AquaRoast, AquaShare, AquaSignIn, AquaTopClock, AquaWord } from "./aqua";
import { AlsoAte, Clocks, TopClock } from "./clocks";
import { EditorClocks, EditorCover, EditorDuo, EditorGuess, EditorRoast, EditorShare, EditorSignIn, EditorTopClock, EditorWord } from "./editor";
import { Quiet, Share } from "./ending";
import { Develop, DevelopExposure, DevelopGel, DevelopMenu, DevelopPad, DevelopTuner, DevelopWalls } from "./develop";
import { FigmaCount, FigmaCover, FigmaCursors } from "./figma";
import { FigmaClocks, FigmaDuo, FigmaGuess, FigmaRoast, FigmaShare, FigmaTopClock, FigmaWord } from "./figma-more";
import { LiquidClocks, LiquidCover, LiquidDuo, LiquidGuess, LiquidRoast, LiquidShare, LiquidTopClock, LiquidWord } from "./liquid";
import { Guess, GuessRight, GuessWrong } from "./guess";
import { Carried, Twin } from "./music";
import { Cover, SignIn } from "./opening";
import type { ScreenProps } from "./parts";
import { Duo, Roast, Word } from "./people";
import { Room } from "./room";
import { SignInCenter, SignInCopy, SignInCorner, SignInGrid, SignInHalf, SignInNib, SignInSunrise, SignInWallpaper } from "./sign-in-layouts";

type Item = {
  /** Never changes, as the saved layout goes by it. */
  id: string;
  /** Has to be different from every other one. It's how you say which screen you mean. */
  name: string;
  /** The page its name opens. */
  href: string;
  x: number;
  y: number;
  width: number;
  height: number;
  /** The item its white button goes to. */
  next?: string;
  Component: ComponentType<ScreenProps>;
};

const phone = { width: 375, height: 812 };
const at = (column: number, row: number) => ({ x: column * 460, y: row * 980 });

/** Everything on the canvas at /mocks/canvas. For another version of a screen, add an item beside it. */
export const canvasItems: Item[] = [
  { id: "sign-in", name: "Sign in", href: "/mocks/member#sign-in", ...at(0, 0), ...phone, next: "cover", Component: SignIn },
  { id: "cover", name: "Cover", href: "/mocks/member#cover", ...at(1, 0), ...phone, Component: Cover },
  { id: "clocks", name: "Total clocks", href: "/mocks/member#clocks", ...at(2, 0), ...phone, Component: Clocks },
  { id: "top-clock", name: "Top clock", href: "/mocks/member#top-clock", ...at(3, 0), ...phone, Component: TopClock },
  { id: "also-ate", name: "More top clocks", href: "/mocks/member#also-ate", ...at(4, 0), ...phone, Component: AlsoAte },
  { id: "guess", name: "Guess · question", href: "/mocks/member#guess", ...at(5, 0), ...phone, next: "duo", Component: Guess },
  { id: "duo", name: "Duo", href: "/mocks/member#duo", ...at(6, 0), ...phone, Component: Duo },
  { id: "word", name: "Word", href: "/mocks/member#word", ...at(7, 0), ...phone, Component: Word },

  { id: "roast", name: "Nib’s roast", href: "/mocks/member#roast", ...at(0, 1), ...phone, Component: Roast },
  { id: "carried", name: "Music · carried", href: "/mocks/member#carried", ...at(1, 1), ...phone, Component: Carried },
  { id: "twin", name: "Music · twin", href: "/mocks/member#twin", ...at(2, 1), ...phone, Component: Twin },
  { id: "share", name: "Share card", href: "/mocks/member#share", ...at(3, 1), ...phone, Component: Share },

  { id: "guess-right", name: "Guess · right", href: "/mocks/member#guess", ...at(5, 1), ...phone, next: "duo", Component: GuessRight },
  { id: "guess-wrong", name: "Guess · wrong", href: "/mocks/member#guess", ...at(6, 1), ...phone, next: "duo", Component: GuessWrong },
  { id: "quiet", name: "Quiet member", href: "/mocks/quiet", ...at(7, 1), ...phone, next: "guess", Component: Quiet },

  // Other layouts, a row for each screen.
  { id: "sign-in-center", name: "Sign in · logo center", href: "/mocks/sign-in#center", ...at(0, 2), ...phone, next: "cover", Component: SignInCenter },
  { id: "sign-in-corner", name: "Sign in · logo corner", href: "/mocks/sign-in#corner", ...at(1, 2), ...phone, next: "cover", Component: SignInCorner },
  { id: "sign-in-sunrise", name: "Sign in · logo sunrise", href: "/mocks/sign-in#sunrise", ...at(2, 2), ...phone, next: "cover", Component: SignInSunrise },
  { id: "sign-in-grid", name: "Sign in · letter grid", href: "/mocks/sign-in#grid", ...at(3, 2), ...phone, next: "cover", Component: SignInGrid },
  { id: "sign-in-half", name: "Sign in · half button", href: "/mocks/sign-in#half", ...at(4, 2), ...phone, next: "cover", Component: SignInHalf },
  { id: "sign-in-copy", name: "Sign in · big copy", href: "/mocks/sign-in#copy", ...at(5, 2), ...phone, next: "cover", Component: SignInCopy },
  { id: "sign-in-wallpaper", name: "Sign in · logo wallpaper", href: "/mocks/sign-in#wallpaper", ...at(6, 2), ...phone, next: "cover", Component: SignInWallpaper },
  { id: "sign-in-nib", name: "Sign in · nib logo", href: "/mocks/sign-in#nib", ...at(7, 2), ...phone, next: "cover", Component: SignInNib },

  // Ideas that aren't in the sequence yet.
  { id: "room", name: "The room", href: "/mocks/ideas#room", ...at(0, 3), ...phone, Component: Room },
  { id: "develop", name: "Develop · three sliders", href: "/mocks/develop#sliders", ...at(1, 3), ...phone, Component: Develop },

  // Other ways to do "develop your year": blend modes that show a hidden stat.
  { id: "develop-tuner", name: "Develop · tuner", href: "/mocks/develop#tuner", ...at(0, 4), ...phone, Component: DevelopTuner },
  { id: "develop-menu", name: "Develop · blend menu", href: "/mocks/develop#menu", ...at(1, 4), ...phone, Component: DevelopMenu },
  { id: "develop-pad", name: "Develop · mix pad", href: "/mocks/develop#pad", ...at(2, 4), ...phone, Component: DevelopPad },
  { id: "develop-exposure", name: "Develop · exposure", href: "/mocks/develop#exposure", ...at(3, 4), ...phone, Component: DevelopExposure },
  { id: "develop-gel", name: "Develop · gel", href: "/mocks/develop#gel", ...at(4, 4), ...phone, Component: DevelopGel },
  { id: "develop-walls", name: "Develop · walls", href: "/mocks/develop#walls", ...at(5, 4), ...phone, Component: DevelopWalls },

  // The Figma style: frames, cursors and outline mode.
  { id: "figma-cover", name: "Figma · cover", href: "/mocks/figma#cover", ...at(0, 5), ...phone, Component: FigmaCover },
  { id: "figma-cursors", name: "Figma · a lot of cursors", href: "/mocks/figma#cursors", ...at(1, 5), ...phone, Component: FigmaCursors },
  { id: "figma-count", name: "Figma · total members", href: "/mocks/figma#count", ...at(2, 5), ...phone, Component: FigmaCount },

  // The rest of the sequence in the Figma style.
  { id: "figma-clocks", name: "Figma · total clocks", href: "/mocks/figma#clocks", ...at(0, 6), ...phone, Component: FigmaClocks },
  { id: "figma-top-clock", name: "Figma · top clock", href: "/mocks/figma#top-clock", ...at(1, 6), ...phone, Component: FigmaTopClock },
  { id: "figma-guess", name: "Figma · guess the clock", href: "/mocks/figma#guess", ...at(2, 6), ...phone, Component: FigmaGuess },
  { id: "figma-duo", name: "Figma · duo", href: "/mocks/figma#duo", ...at(3, 6), ...phone, Component: FigmaDuo },
  { id: "figma-word", name: "Figma · word", href: "/mocks/figma#word", ...at(4, 6), ...phone, Component: FigmaWord },
  { id: "figma-roast", name: "Figma · Nib’s roast", href: "/mocks/figma#roast", ...at(5, 6), ...phone, Component: FigmaRoast },
  { id: "figma-share", name: "Figma · share card", href: "/mocks/figma#share", ...at(6, 6), ...phone, Component: FigmaShare },
  // The Aqua style: the sequence as Mac OS X in 2000.
  { id: "aqua-sign-in", name: "Aqua · sign in", href: "/mocks/aqua#sign-in", ...at(0, 7), ...phone, Component: AquaSignIn },
  { id: "aqua-cover", name: "Aqua · cover", href: "/mocks/aqua#cover", ...at(1, 7), ...phone, Component: AquaCover },
  { id: "aqua-clocks", name: "Aqua · total clocks", href: "/mocks/aqua#clocks", ...at(2, 7), ...phone, Component: AquaClocks },
  { id: "aqua-top-clock", name: "Aqua · top clock", href: "/mocks/aqua#top-clock", ...at(3, 7), ...phone, Component: AquaTopClock },
  { id: "aqua-guess", name: "Aqua · guess the clock", href: "/mocks/aqua#guess", ...at(4, 7), ...phone, Component: AquaGuess },
  { id: "aqua-duo", name: "Aqua · duo", href: "/mocks/aqua#duo", ...at(5, 7), ...phone, Component: AquaDuo },
  { id: "aqua-word", name: "Aqua · word", href: "/mocks/aqua#word", ...at(6, 7), ...phone, Component: AquaWord },
  { id: "aqua-roast", name: "Aqua · Nib’s roast", href: "/mocks/aqua#roast", ...at(7, 7), ...phone, Component: AquaRoast },
  { id: "aqua-share", name: "Aqua · share card", href: "/mocks/aqua#share", ...at(0, 8), ...phone, Component: AquaShare },
  // The glass of iOS 26: type and the logo drift behind glass cards and buttons.
  { id: "liquid-cover", name: "Glass · cover", href: "/mocks/liquid#cover", ...at(0, 9), ...phone, Component: LiquidCover },
  { id: "liquid-clocks", name: "Glass · total clocks", href: "/mocks/liquid#clocks", ...at(1, 9), ...phone, Component: LiquidClocks },
  { id: "liquid-top-clock", name: "Glass · top clock", href: "/mocks/liquid#top-clock", ...at(2, 9), ...phone, Component: LiquidTopClock },
  { id: "liquid-guess", name: "Glass · guess the clock", href: "/mocks/liquid#guess", ...at(3, 9), ...phone, Component: LiquidGuess },
  { id: "liquid-duo", name: "Glass · duo", href: "/mocks/liquid#duo", ...at(4, 9), ...phone, Component: LiquidDuo },
  { id: "liquid-word", name: "Glass · word", href: "/mocks/liquid#word", ...at(5, 9), ...phone, Component: LiquidWord },
  { id: "liquid-roast", name: "Glass · Nib’s roast", href: "/mocks/liquid#roast", ...at(6, 9), ...phone, Component: LiquidRoast },
  { id: "liquid-share", name: "Glass · share card", href: "/mocks/liquid#share", ...at(7, 9), ...phone, Component: LiquidShare },
  // The video editor style: the sequence as After Effects and Premiere Pro.
  { id: "editor-sign-in", name: "Editor · sign in", href: "/mocks/editor#sign-in", ...at(0, 10), ...phone, Component: EditorSignIn },
  { id: "editor-cover", name: "Editor · cover", href: "/mocks/editor#cover", ...at(1, 10), ...phone, Component: EditorCover },
  { id: "editor-clocks", name: "Editor · total clocks", href: "/mocks/editor#clocks", ...at(2, 10), ...phone, Component: EditorClocks },
  { id: "editor-top-clock", name: "Editor · top clock", href: "/mocks/editor#top-clock", ...at(3, 10), ...phone, Component: EditorTopClock },
  { id: "editor-guess", name: "Editor · guess the clock", href: "/mocks/editor#guess", ...at(4, 10), ...phone, Component: EditorGuess },
  { id: "editor-duo", name: "Editor · duo", href: "/mocks/editor#duo", ...at(5, 10), ...phone, Component: EditorDuo },
  { id: "editor-word", name: "Editor · word", href: "/mocks/editor#word", ...at(6, 10), ...phone, Component: EditorWord },
  { id: "editor-roast", name: "Editor · Nib’s roast", href: "/mocks/editor#roast", ...at(7, 10), ...phone, Component: EditorRoast },
  { id: "editor-share", name: "Editor · share card", href: "/mocks/editor#share", ...at(0, 11), ...phone, Component: EditorShare },
];
