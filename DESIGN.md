# Design

The look of Atelier Wrapped: atelier's own colors, fonts and motifs, remade in code from the [Atelier Figma file](https://www.figma.com/design/pEJWrC0AuD6m3WRFB70FPp/Atelier). Use these before making anything new.

To see it all, run the site and open:

- `/motifs`: every color, font and effect, and the Figma originals next to the coded versions
- `/motifs/neon`, `/motifs/hollow`, `/motifs/glitch`, `/motifs/melt`, `/motifs/frayed`, `/motifs/scanline`, `/motifs/glass`: one effect each, with a panel for its settings

These pages only work while developing.

## The short version

- The background is black and the text is white.
- Big words and headlines are in Chalet London Nineteen Sixty, through `ChaletText`, `EffectText` or `GlassText`. Never in bold Google Sans. Everything else is in Google Sans Flex. Times, numbers and small labels are in Google Sans Code.
- Only use colors from the palette, by name. No hex codes, and no Tailwind shades such as `pink-500`.
- Use the motif components. Don't imitate them with CSS filters, shadows or images.
- It should feel like an app, not a web page. See [Like an app](#like-an-app).

## Like an app

Nothing can be selected, dragged off as a picture or long-pressed for a menu, except text in fields you type in. `web/src/app/globals.css` does this for every page, so new things get it by themselves. When adding something:

- Don't undo it: no `select-text`, `user-select: text`, `draggable` or `pointer-events-auto` on a picture.
- Use `<img>` or `<Image>` for pictures. They ignore presses, so put `onClick` and the like on what's around them. Anything that isn't an `<img>`, such as an SVG or a canvas, needs checking by hand.
- Give everything you can tap a look for when it's pressed (`:active` or `tap.ts`), as the browser's own flash is off.
- Size full screens with `dvh` or `svh`, not `vh` or `h-screen`.
- Keep text in fields at 16px or more, or iPhones zoom in on it. Never turn off zooming to fix that.
- Set `touch-action` on anything you drag, and only block the directions it uses.

## Colors

Each one is a Tailwind color (`bg-pink`, `text-sky`, `border-navy`) and a CSS variable (`var(--color-pink)`).

| Name | Hex in Figma | On black |
|---|---|---|
| `atelier` | FF00CC | fine for text. This is atelier pink, the brand color, and works as a background |
| `pink` | F5067D | fine for text. The pink in the text effects |
| `magenta` | EA33C6 | fine for text |
| `cyan` | 3DC3E4 | fine for text |
| `sky` | 74D7EE | fine for text |
| `green` | 2AFD3D | fine for text |
| `mint` | 35D07E | fine for text |
| `yellow` | E4DC3D | fine for text |
| `silver` | D9D9D9 | fine for text |
| `white` | FFFFFF | fine for text |
| `purple` | 750787 | too dark to read, only for big shapes and effects |
| `navy` | 051649 | a background or an effect's edge, not text |
| `maroon` | 280001 | a background, not text |
| `charcoal` | 222222 | a background, not text |
| `black` | 000000 | the page itself |

`var(--gradient-sheen)` is a fade from sky to almost clear. In Figma it fills glass nibs at 2% opacity, so it's meant to be barely there.

The Figma file is in Display P3, so screens that can show it get stronger colors than the hex codes. The names handle that, which is why hex codes don't match.

## Fonts

| Font | For | How |
|---|---|---|
| Chalet London Nineteen Sixty | Big words, headlines, buttons, quotes | `ChaletText`, `EffectText`, `GlassText` |
| Google Sans Flex | All other text | The default, also `font-sans`. Add `font-round` for round ends |
| Google Sans Code | Times, numbers, small labels | `font-mono`, weights 300 to 800 |
| BB Manual Mono Pro | All mono text in the Wrapped frames at `/` | Loaded by `web/src/app/page.tsx` for that page only. See "The Wrapped frames" |

Google Sans Flex only has its weight and roundness loaded. Width and slant would make it a much bigger download.

**Chalet is a paid font without a web licence yet.** It's turned into shapes on the server, so browsers never get the font file. Never put it in `public/` or in `@font-face`. Its file is in `web/fonts/`, in the private repository only (Mason, Dec 26).

**BB Manual Mono Pro is a paid font too, and browsers do download it.** It sets text that changes in the browser (a note as it's typed, the timer, the poll's numbers), so it can't be drawn as shapes on the server the way Chalet is. Its files are in `web/fonts/` too, and never in `public/`, but the build serves them to every visitor, so it needs a web licence before the site goes online.

## Headlines

Lowercase Chalet with tight letter spacing. It has one weight, so make something stand out with size or color, not bold.

```tsx
import { ChaletText } from "@/text/chalet-text";

<h2 className="text-[2.5rem] leading-[0.95]">
  <ChaletText>visas to atelier are suspended</ChaletText>
</h2>
```

It wraps, aligns and balances like normal text, and the spacing is built in. Like the effects, it only works in server components and with a plain string. Words Chalet can't draw show in the normal font.

## Text effects

```tsx
import { EffectText } from "@/text/effect-text";

<EffectText effect="neon" className="text-[120px]">
  loved
</EffectText>
<EffectText effect="glitch" color="magenta" settings={{ edge: "navy", back: "sky" }} animate className="text-[120px]">
  free
</EffectText>
```

| Effect | Looks like |
|---|---|
| `neon` | A solid letter with a fuzzy glow |
| `hollow` | A wobbly, fuzzy line with nothing inside |
| `glitch` | Torn into spikes, in three colors. Moves like a slow sound wave |
| `melt` | Dragged down, with a thin broken edge |
| `frayed` | Rough letters inside broken lines |
| `scanline` | A thin outline, split sideways |

- `color` is the inside of the letters, or the line itself for `hollow` and `scanline`.
- It's always in capitals, and wraps between words.

## Liquid glass

A glass shape that bends and splits the letters behind it.

```tsx
import { GlassText } from "@/glass/glass-text";

<GlassText animate className="text-[280px]">
  event
</GlassText>
<GlassText settings={{ color: "pink", x: 1.2, angle: 45 }} className="text-[280px]">
  wrapped
</GlassText>
```

- It's always lowercase, and stays on one line.
- `x` and `y` move the glass, in ems from the start of the word and up from its baseline.
- With `animate`, the glass turns once every 90 seconds.
- It goes over plain text in one color. It can't go over the text effects yet.
- The shapes are `nibs` (atelier's logo) and `nib` (the logo of Nib, the bot).

## The logos

Atelier's logo is eight nibs around a circle. Four nibs around a star-shaped opening is the logo of Nib, the bot, so only use it for things about Nib.

`LogoText` sets one short word in the middle of a huge logo made of glass. The word stays sharp, and its light smears along the nibs in orange and blue. The look is from "nib website" in the Figma file.

```tsx
import { LogoText } from "@/glass/logo-text";

<LogoText animate className="text-[80px]">
  wrapped
</LogoText>
```

- It's atelier's logo unless you add `logo="nib"`.
- It's sized by the word, and the logo is wider: a little for atelier's, about twice for Nib's. Put it in something with `overflow-hidden` and let the nibs run off the edges.
- `body` is the color of the nibs, and `glow` is the light in them. Magenta on black or maroon is closest to Figma.
- With `animate`, the logo rocks slowly, so the smears move.

## Using them

- **Server components only.** `EffectText` and `GlassText` read the font from disk. To use one inside a client component, pass it in as `children`.
- **The text has to be a plain string**, not other elements.
- **Set the size with `font-size`.** Long words don't shrink, so check them at 375px wide. WONDERFUL doesn't fit a phone at the sizes on `/motifs`.
- **Leave room around them.** Effects reach about a quarter of the font size past the letters, and glass about a third. `overflow-hidden` close to the word cuts them off.
- **Names can have emoji or other scripts**, which Chalet can't draw. Those characters are left out, and if none are left the text shows in the normal font. Try real member names.
- **Motion is off unless you add `animate`.** People who ask for less motion get the still version without extra work. Keep it to a word or two on screen at once, so there's one thing to look at.
- **Use them big and rarely.** They're for the one word that matters on a screen. Body text, buttons and labels stay plain.

### Changing a look

Every setting and its Figma value is in `web/src/text/effects.ts` and `web/src/glass/settings.ts`. For a one-off, pass `settings`. The panel's "Copy code" button gives the line to paste, so if Mason sends one, use it as it is.

Only change the defaults if Mason asks: they match Figma, and the comparisons on `/motifs` depend on them.

## Adding to it

- **A color:** add it to `colors` in `web/src/text/effects.ts` and twice in `web/src/app/globals.css`, as hex and as Display P3 (each part of the Figma hex divided by 255).
- **A glass shape:** add its SVG path and size to `web/src/glass/shapes.ts`. Take the real path from Figma instead of redrawing it.
- **A motif from Figma:** put the original PNG in `web/public/motifs`, the coded version in `web/src/motifs`, and list it in `web/src/motifs/index.ts`. It then shows up on `/motifs` to compare. Pride wall and Event are there as examples. They're fixed-size copies of the Figma frames, not parts for the site.

## The Wrapped frames

**The real designs are the 30 "wrapped" frames in the Figma file**, and the site at `/` is built from them 1:1 (`web/src/wrapped`). They're the look to follow for anything in the sequence. The mocks under "Not decided yet" came before them.

- **Everything is placed in the frame's own units.** A frame is 1092 by 2197. `wrapped.tsx` scales one stage of that size to fit the screen, so positions and sizes in the code are the numbers from Figma. On a phone it fills the screen. On anything wider than 480px the page is the size of an iPhone, 402 by 874 (`PHONE`), or smaller to fit a short window, in the middle on black. On a screen taller than a frame, the file bar stays at the top edge, the progress bar and bottom button at the bottom edge, and backgrounds fill the rest (`--pad-y`). On a phone that's a little wider than a frame, they go on to the sides too (`--pad-x`), so anything waiting off screen has to be placed past `--pad-x` as well. The page takes the color of the screen that's showing, so the browser's own bars match it: `Backdrop` does that with `paint`. Newer Safaris take a bar's color from what's `position: fixed` along that edge instead, if there is anything. The bottom button uses that (`.floor`) to go on behind the address bar, and the file bar (`.ceiling`) behind the status bar. When a screen comes up from below, `.ceiling` also holds the last screen's color until the new one touches the status bar. Don't fix anything else there. On a computer the stage stands on black.
- **Frames that follow each other are one screen** that plays through them: cover (01), cursors (02 to 05), clockboard (06 to 08), phone concepts and the poll (09 to 19), trivia (20 to 28, then a score that isn't in the frames), the member's music (up to six screens, from `web/src/mocks/fm`), the member and the others (pings, buddy, streak and Nib's roast, from `web/src/mocks/you`; not in the frames), notes (29), ending (30). A screen that ends on "Swipe ↓" waits for a swipe. One without it plays on by itself. Swiping on before a screen is done skips to where it stops by itself: at "Swipe ↓", or at something to answer. `useBeats`, `useCount` and typed text do that on their own, and so do CSS animations. A countdown someone plays against has to opt out, with `skippable` off on `useCount`.
- **Big lettering and frames glide in, and only cursors shake** (Dec 24). Chalet comes up into place in one smooth move: put it in a `Rise`, together with its selection box, so they move as one group. The curve is `--smooth`, `cubic-bezier(0.29, 0.01, 0.04, 1)`, over 347ms, from Mason's timeline in Figma. It's fully visible from the start, with no fade. "welcome to clockboard" is the exception: it's already in place as the screen comes in, and only the clocks move. Frames (`Card`), answer boxes, the word a trivia question asks about and poll rows do the same with the class `arrive`. A trivia question builds from top to bottom: what's asked, the word, the rest of the question, then the answers (`pace` in `trivia.tsx`). Small things still `pop`: badges, tags, avatars, notes and "Swipe". Mono text is still typed, except on the note on the cursors screen, which a cursor drags in with its text already on it. On the cursor notes screen, one random note at a time wiggles a little with its cursor, in 120ms poses, and then rests (`fidget` in `notes.tsx`, Dec 25). Only `Cursor` has the endless shaking (`boil`): don't put it on frames, selection boxes or anything else, and don't twist things as they pop in.
- **Other motion is stop motion.** Things jump between a few poses instead of gliding: keyframes use `step-end` and moves use `steps()`, at about 8 poses a second. Use the classes in `wrapped.module.css` (`pop`, `appear`, `drop`, `fall`, `step`, `flash`) and a list of beats with `useBeats`. Mono text is typed as in Figma (`Typed`: a caret flashes, then a box grows around the text, and both leave at the end; inside a frame there's only the caret, no box), selection boxes never come after what's in them (inside a `Card`, `Select` comes with the card), and a color flickers between old and new before it settles. People who ask for less motion get the end states, and still cursors. The ring of covers on the hours screens is an exception: its slow idle spin glides (Dec 25). **Going from one screen to the next is smooth.** Every screen glides in and pushes the last one off in 567ms, on the curve from Mason's reference video (`shove` in the CSS). Within clockboard, the welcome room slides off to the left and the room with the question comes in from the right, in the same glide (`panIn`, `panOff`). The rooms are side by side, so each far wall lags behind and the end of the wall between them shows as a line while they move. Anything that slides like this needs `data-slides`, so its `Room` follows and a skip doesn't cut it short. From clockboard to phone concepts, the yellow background turns into the stack of shapes instead (`collapse`, `dissolve`), because Mason wants it to read as one animation. The two hours screens in the music mock use the same handover (`morphs`): mark what the next screen has in the same place with `data-stays`, and it doesn't slide or fade. The text stays too: "y'all listened" is edited into "you listened", and the server's hours count down to the person's. The background closes in one move from the whole screen to flat, and the other shapes grow out of its middle while it does. The shapes are in stop motion (Dec 25), in poses of 120ms that they all change on together. It's still one move, so don't split it into growing and then shrinking.
- **Things give when they're tapped** (`tap.ts`): they shrink a little and twist to a random side, hold that until the finger lifts, and wobble back, in 70ms poses. Big things move less. It works on buttons, cards, cursors, notes, badges, pictures, coins and single letters of Chalet. Add `data-tap` to give it to something new. It uses `scale` and `rotate`, so keep other motion on `transform`. With less motion on, things only shrink while pressed.
- **The cover's logo can be edited** (`vertices.ts`): drag any point and its lines bend along, as in Figma. The point follows the finger exactly, without poses, and is bigger while it's held or under the mouse. Swipes that start anywhere on the logo don't change screens.
- **Parts** (`parts.tsx`): `Select` is Figma's selection box, `Card` a dark frame with its layer name above it, `Cursor` a member's cursor with a name tag, or a cursor chat with their name in small print above the message (Mason's addition, not in the frames), `TopBar` the file bar, `Coin` an atelier coin, `Glyphs` a line of Chalet, `T` mono text. A game ends on `Score` (`score.tsx`): how many were right, a word on it and its coins.
- **Chalet** is drawn as shapes on the server (`type.ts`), at -7% tracking, and passed to the client. "RECHAT", "y’all made" and "phone concepts" are flattened vectors in Figma, so their shapes are lifted from the export (`art.ts`).
- **The mono text is BB Manual Mono Pro**, as in Figma, in two cuts. Nearly everything is the Text cut at Semi Medium (weight 450), -2% tracking and 1.1 line height: `T`, or `composes: mono`. "+90" is Text Medium (500). Small print is the Original cut at Medium, which has a one-storey "a": cursor notes, who wrote them and captions, at 35.286px and -0.25% tracking (`.small`). Ligatures are on, since the frames join "fi" and "fl", and typed text keeps those pairs together.
- **Text sits where CSS puts it.** With the real font, a text box placed at Figma's top and left lands on the frame without any correction. Text centered in a box matches too. Where the frames place the same kind of label at different heights (some poll and clockboard answers sit 7 units lower than their neighbors), the site centers them all.
- **Cursor name tags and chats are in Inter**, Figma's own font, as in the frames. It isn't for anything else.
- **Colors that aren't in the palette** are variables in `wrapped.module.css`, for these frames only: `--w-green` 3BD189, `--w-blue` 1D8EE6 (Share and some cursors), `--w-hot` FF24BD (cursors), `--w-ink` 141414 (cards), `--w-bar` 2C2C2C (the file bar), `--w-row` 2A2A2A (poll rows). If one gets used elsewhere, move it to the palette.
- **The clocks are pictures**, taken from the export. In Figma they're a duotone shader that only runs where WebGPU does.

## Sound

The music plays out on the cursor notes screen. As it arrives, the drums and bass fade to nothing over 1.5 seconds and the chords carry on without the pulse of the kick, so no beat is left. 2 seconds in, the chords fade over 10 seconds to 25%, not to nothing, and stay there on the screen after it.

**The track is liquid glass, without its ambient bed and tune** (Mason, Dec 25): soft pads, and half-time drums and bass. The three other tries are still at `/mocks/sound`. What they all share:

- **125 BPM, A major.** A sixteenth note is 120ms, the length of a stop-motion pose, so poses land on the music's grid. New effects should be tuned to A major pentatonic (A B C# E F#), which fits every chord the tracks use.
- **Layers, not one file.** A track is `bed` (chords), `groove` (drums and bass) and `top` (the tune), 16 bars each, over an ambient bed without a beat. Only `bed` and `groove` are used now. A screen's mood sets how loud each is (`MIX` in `web/src/wrapped/sound.ts`). Layers come in on the next beat and go out slowly.
- **Effects follow the motion.** Each kind of animation has one sound, timed to it: `drop` lands at 312ms, as the clock does. `listen` plays them as the animations start, so a new screen that uses `Rise`, `pop`, `drop` and the rest is heard without extra work. Things that happen in code call `play` themselves. Nothing climbs in pitch as a row of things comes in: that got too high.
- **Mellow.** Effects sit under the music: low, rounded and quiet, with no click on top. When in doubt, lower and softer.
- **Pops and clicks, not dings.** Things arriving (lettering, frames, badges) make a short, dry pop or click. Notes with a pitch that rings are only for moments that mean something: a right answer, coins, a score.
- **No bells.** Mason doesn't like them: nothing high that rings on, so no bell, glass or music-box tones. Pitched effects are soft, rounded notes around the middle of the keyboard (`soft` in `scripts/sound/sfx.py`).
- **The cover's logo is silent**, as it draws in and when its points are dragged. Mason hated the sounds there.
- **Low and soft where there are many.** A pile of clocks landing is a row of quiet knocks, not bells. High, bright sounds are for single moments, like a right answer.
- **Short and dry.** Effects are under a second, except the ones that mark a moment (score, start, the last screen). The music carries the mood and the effects only confirm what moved.
- Everything is synthesised by `scripts/sound/render.py`. Don't add samples or music from elsewhere without checking we may use them.

## Not decided yet

**The Figma style was a try** that the real frames above grew out of. It's at `/mocks/figma`: the site as a Figma file that everyone's in. Its parts are in `web/src/mocks/figma*`, to use if Mason picks it:

- `Selection` puts a layer's selection box around anything, with its real size underneath.
- `VectorEdit` draws any SVG path in outline mode, with points to drag. `OutlineWord` does the same for a word in Chalet, without the dragging.
- `Cursor` and `Cursors` are members as multiplayer cursors, with a name tag or cursor chat.
- `TopBar` is the file's bar, and `Note` a dark text frame in Google Sans Code.

Outlines are atelier pink, selections are sky, and "Share" is cyan, since the palette has no Figma blue.

**The Aqua style is a try too.** It's at `/mocks/aqua`: the sequence as a Mac from 2000, in Mac OS X's Aqua as it was in the Public Beta and 10.0. It's meant to match the real thing, at its real pixel sizes, so it breaks three rules above on purpose:

- **Its colors are Aqua's**, not the palette's. They're all in `web/src/mocks/aqua.module.css` and stay there. Atelier pink is only on Nib's icon.
- **Its text is in Lucida Grande**, Aqua's font, 13px with 11px for small print. Macs have it. Phones and Windows don't, and fall back to Lucida Sans, Geneva or Verdana, so it has to be checked there before it's the look.
- **Chalet is only for the big name or number in a window**, where Apple's About box had "Mac OS X" in Garamond.

Its parts are in `web/src/mocks/aqua-parts.tsx` and `aqua-client.tsx`:

- `Desktop` is the whole screen: the desktop picture, the menu bar with atelier's logo in the middle, and the Dock.
- `Window` is a pinstriped window with its three lights. `lights="none"` makes an alert, and `pill` adds the toolbar pill.
- `Push` is a gel button. `primary` is the blue default one, which breathes with `animate`, and `advance` goes to the next screen.
- `Orb` is an icon as a ball of gel: a logo, a member's avatar, or their initial.
- `Row`, `Progress` and `Scrollbar`, and in the CSS: text fields, pop-up menus, radio buttons, checkboxes, sheets, chat bubbles and list heads.

Nothing in it is Apple's: no apple, no Finder face, no icons and no desktop picture file. They're all drawn in CSS and SVG, with atelier's logo where the apple was. Keep it that way.

A window's buttons only work if nothing around them has a `z-index`, `opacity` or `filter`, since the player's own buttons cover the whole screen. The CSS says where.

**The video editor style is a try too.** It's at `/mocks/editor`: every screen is a viewer and a timeline, from Mason's sketch. It started as a copy of After Effects and Premiere Pro, with their grey panels, layers and tracks, and Mason found that too busy to know where to look. So the viewer and the timeline follow the rules above: black, the palette, Chalet.

- **The viewer is one big round card**, and the whole visual is in it. Each screen's card has its own palette color.
- **The timeline is how you move.** It has a clip for each screen, in silver on charcoal lanes, and a magenta playhead that stays in the middle. Drag the clips under it, or press an arrow, to go on or back. The first clip, the cover's, says "move slider".
- **Anything that isn't the main visual is a dialog**: the guess, Nib's error, the export. It's a real window in the middle of the screen, and everything behind it goes dark. Don't add panels.
- **Dialogs and the sign-in screen are in Adobe's style**, from the screenshots in Adobe's help pages, and break the rules on purpose, as Aqua does. Their greys and blue are in `editor.module.css` and stay there, and their text is in Source Sans 3, the closest free font to Adobe's own. Buttons are pills, and the blue one goes on.
- **Sign-in is the splash screen** an Adobe app opens with, stood on its end: a dark card on yellow, with artwork on top, then the icon, the name and the small print. It has no timeline. The artwork is `LogoText` for now.
- Cards, lanes and clips have a little film grain (`grain` in `editor.module.css`).
- Nothing in it is Adobe's: no logos, no icons, no app names and no artwork. Keep it that way.

Its parts are in `web/src/mocks/editor-parts.tsx` and `editor-client.tsx`:

- `Editor` is a whole screen: give it the screen's `id`, the card's background as `className`, what's in the card, and a `dialog` if there is one.
- `Dialog` is the window, and `Pill` a button in it.
- `Splash` is the sign-in screen.
- `Bounds` selects one thing in the viewer, with handles and an anchor point. One a screen at most.
- The clips and their order are in `editor-order.ts`. Add a screen there and to `paths.editor`.

**The iOS 26 glass style is a try too.** It's at `/mocks/liquid`: big type and the logo drift behind glass cards, buttons and a lens. The glass is in `web/src/liquid`, and it isn't `GlassText`, which is the nib-shaped glass from Figma:

- `LiquidScene` draws the `layers` behind and the glass over them. Anything inside it with `data-glass` becomes glass, wherever CSS puts it and whatever its size and corners. Up to eight sheets and three layers a screen.
- `Glass` is a sheet, `GlassButton` swells and lights up under a finger, and `Lens` is clear glass to drag. `tint` fills one with a color, for the main button.
- Glass only bends what's in `layers`, not other elements. `word`, `marquee` and `wheel` in `backdrop.ts` make them, on the server.
- The light comes from the top left at 45 degrees, as in iOS 26, so the rim shines at the top left and bottom right. iOS 27 lights the top and bottom instead. Every number is in `shader.ts`, and frost and dimming are in `kinds` in `scene.tsx`.

The card layouts, spacing, buttons, corners and transitions haven't been designed. What's on `/motifs` is a plain test page, so don't copy its layout as if it were the style. Ask Mason, or show a few options.
