import type { ComponentType } from "react";
import { AquaClocks, AquaCover, AquaDuo, AquaGuess, AquaRoast, AquaShare, AquaSignIn, AquaTopClock, AquaWord } from "./aqua";
import { AlsoAte, Clocks, TopClock } from "./clocks";
import { EditorClocks, EditorCover, EditorDuo, EditorGuess, EditorRoast, EditorShare, EditorSignIn, EditorTopClock, EditorWord } from "./editor";
import { Quiet, Share } from "./ending";
import { FigmaCount, FigmaCover, FigmaCursors } from "./figma";
import { FigmaClocks, FigmaDuo, FigmaGuess, FigmaRoast, FigmaShare, FigmaTopClock, FigmaWord } from "./figma-more";
import { LiquidClocks, LiquidCover, LiquidDuo, LiquidGuess, LiquidRoast, LiquidShare, LiquidTopClock, LiquidWord } from "./liquid";
import { Guess, GuessRight, GuessWrong } from "./guess";
import { Carried, Twin } from "./music";
import { Develop, DevelopExposure, DevelopGel, DevelopMenu, DevelopPad, DevelopTuner, DevelopWalls } from "./develop";
import { Cover, SignIn } from "./opening";
import type { ScreenProps } from "./parts";
import { Duo, Roast, Word } from "./people";
import { Room } from "./room";
import { SignInCenter, SignInCopy, SignInCorner, SignInGrid, SignInHalf, SignInNib, SignInSunrise, SignInWallpaper } from "./sign-in-layouts";

export type Mock = { id: string; name: string; Component: ComponentType<ScreenProps> };

const guess: Mock = { id: "guess", name: "Guess the clock", Component: Guess };

const signIn: Mock[] = [
  { id: "glass", name: "Glass", Component: SignIn },
  { id: "center", name: "Logo center", Component: SignInCenter },
  { id: "nib", name: "Nib logo", Component: SignInNib },
  { id: "corner", name: "Logo corner", Component: SignInCorner },
  { id: "sunrise", name: "Logo sunrise", Component: SignInSunrise },
  { id: "grid", name: "Letter grid", Component: SignInGrid },
  { id: "half", name: "Half button", Component: SignInHalf },
  { id: "copy", name: "Big copy", Component: SignInCopy },
  { id: "wallpaper", name: "Logo wallpaper", Component: SignInWallpaper },
];

const develop: Mock[] = [
  { id: "tuner", name: "Tuner", Component: DevelopTuner },
  { id: "menu", name: "Blend menu", Component: DevelopMenu },
  { id: "pad", name: "Mix pad", Component: DevelopPad },
  { id: "exposure", name: "Exposure", Component: DevelopExposure },
  { id: "gel", name: "Gel", Component: DevelopGel },
  { id: "walls", name: "Walls", Component: DevelopWalls },
  { id: "sliders", name: "Three sliders", Component: Develop },
];

/** Each way through, in order. "sign-in" is different layouts of one screen, and "ideas" are screens that aren't in the sequence yet. */
export const paths = {
  member: [
    { id: "sign-in", name: "Sign in", Component: SignIn },
    { id: "cover", name: "Cover", Component: Cover },
    { id: "clocks", name: "Total clocks", Component: Clocks },
    { id: "top-clock", name: "Top clock", Component: TopClock },
    { id: "also-ate", name: "More top clocks", Component: AlsoAte },
    guess,
    { id: "duo", name: "Your duo", Component: Duo },
    { id: "word", name: "Your word", Component: Word },
    { id: "roast", name: "Nib’s roast", Component: Roast },
    { id: "carried", name: "Music: the artist you carried", Component: Carried },
    { id: "twin", name: "Music: your twin", Component: Twin },
    { id: "share", name: "Card to share", Component: Share },
  ],
  "sign-in": signIn,
  quiet: [{ id: "quiet", name: "Quiet member", Component: Quiet }, guess],
  develop,
  figma: [
    { id: "cover", name: "Cover", Component: FigmaCover },
    { id: "cursors", name: "A lot of cursors", Component: FigmaCursors },
    { id: "count", name: "Total members", Component: FigmaCount },
    // The rest of the sequence, tried in the same style (figma-more.tsx).
    { id: "clocks", name: "Total clocks", Component: FigmaClocks },
    { id: "top-clock", name: "Top clock", Component: FigmaTopClock },
    { id: "guess", name: "Guess the clock", Component: FigmaGuess },
    { id: "duo", name: "Your duo", Component: FigmaDuo },
    { id: "word", name: "Your word", Component: FigmaWord },
    { id: "roast", name: "Nib’s roast", Component: FigmaRoast },
    { id: "share", name: "Card to share", Component: FigmaShare },
  ],
  aqua: [
    { id: "sign-in", name: "Sign in", Component: AquaSignIn },
    { id: "cover", name: "Cover", Component: AquaCover },
    { id: "clocks", name: "Total clocks", Component: AquaClocks },
    { id: "top-clock", name: "Top clock", Component: AquaTopClock },
    { id: "guess", name: "Guess the clock", Component: AquaGuess },
    { id: "duo", name: "Your duo", Component: AquaDuo },
    { id: "word", name: "Your word", Component: AquaWord },
    { id: "roast", name: "Nib’s roast", Component: AquaRoast },
    { id: "share", name: "Card to share", Component: AquaShare },
  ],
  liquid: [
    { id: "cover", name: "Cover", Component: LiquidCover },
    { id: "clocks", name: "Total clocks", Component: LiquidClocks },
    { id: "top-clock", name: "Top clock", Component: LiquidTopClock },
    { id: "guess", name: "Guess the clock", Component: LiquidGuess },
    { id: "duo", name: "Your duo", Component: LiquidDuo },
    { id: "word", name: "Your word", Component: LiquidWord },
    { id: "roast", name: "Nib’s roast", Component: LiquidRoast },
    { id: "share", name: "Card to share", Component: LiquidShare },
  ],
  editor: [
    { id: "sign-in", name: "Sign in", Component: EditorSignIn },
    { id: "cover", name: "Cover", Component: EditorCover },
    { id: "clocks", name: "Total clocks", Component: EditorClocks },
    { id: "top-clock", name: "Top clock", Component: EditorTopClock },
    { id: "guess", name: "Guess the clock", Component: EditorGuess },
    { id: "duo", name: "Your duo", Component: EditorDuo },
    { id: "word", name: "Your word", Component: EditorWord },
    { id: "roast", name: "Nib’s roast", Component: EditorRoast },
    { id: "share", name: "Card to share", Component: EditorShare },
  ],
  ideas: [
    { id: "room", name: "The room", Component: Room },
    { id: "develop", name: "Develop your year", Component: DevelopTuner },
  ],
} satisfies Record<string, Mock[]>;

export type Path = keyof typeof paths;

/** What each path is called on /mocks and in the player's nav. */
export const titles: Record<Path, string> = { member: "The sequence", "sign-in": "Sign-in layouts", quiet: "If you were quiet", develop: "Develop your year: blend ideas", figma: "Figma style", aqua: "Aqua style", liquid: "iOS 26 glass style", editor: "Video editor style", ideas: "Ideas" };

/**
 * Versions of one screen: other layouts, or the same screen in another state. Wherever one of them is in a path, the
 * player can show the rest beside it.
 */
export const versions: Mock[][] = [
  signIn,
  develop,
  [guess, { id: "guess-right", name: "Guess · right", Component: GuessRight }, { id: "guess-wrong", name: "Guess · wrong", Component: GuessWrong }],
];
