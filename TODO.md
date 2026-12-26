# Atelier Wrapped

A website where atelier members sign in with Discord and get their own year in the server.

Last updated: Dec 26, 2026

## Decided

- [x] It's a website, with a personal experience for each member
- [x] Members sign in with Discord, and each person can only open their own Wrapped
- [x] The data comes from the Atelier A1 Training bot, and the project lives in this folder
- [x] **In the first version:**
  - top clocks (the clockboard is the focus)
  - guess the clock: guess the top clocks and who posted them
  - your duo
  - your word
  - Nib's roast
  - music, for the members who use .fmbot
- [x] **Clock counts:** use the latest number on the post itself. If the post is deleted or the bot can't see it, use the clockboard's number
- [x] **Quiet members** see the server's top clocks and play guess the clock, without a duo or word

## To decide

- [ ] **Which music cards to make.** Ideas are under Music
- [ ] **Launch date.** Before New Year's?
- [x] **What it looks like.** The 30 "wrapped" frames in the Atelier Figma file (Dec 23). They're built at `/`. `/mocks` has the tries that came before
- [ ] **Which cards from "In the first version" still go in.** The frames have member count, the most clocked message, phone concepts with a poll, trivia on the server's words, notes and a showcase. They don't have your word. Music is in, after trivia, and your duo (as "your buddy") and Nib's roast come after that (Dec 25)

## Data

Done:

- [x] Copy the bot's data here (397,687 messages, Apr 16 to Dec 14)
- [x] Copy the export scripts and the bot's token, and set up Python
- [x] Fetch messages since Dec 14, and check them: 416,166 in total up to Dec 20, none doubled or damaged
- [x] Write `scripts/clocks.py`, which gets each clocked post, its clocks and who gave them
- [x] Fetch all 542 clocked posts, and check them: 528 have full details, 4 were deleted and 10 are in channels the bot can't see
- [x] Write `scripts/avatars.py` and save members' avatars to `data/avatars`, kept to the 43 people in `data/nib_optin.txt` (Dec 20)
- [x] List who has opted into Nib: 43 people, in `data/nib_optin.txt`, worked out from messages up to Dec 20. It's also the list for Wrapped (decided Dec 25)

Next:

- [ ] Check `data/nib_optin.txt` against Nib's own records (Juniper may have them). One person is unclear and left out for now
- [x] **Who's opted out** (decided Dec 25): `data/nib_optin.txt` is the list to go by. Whoever isn't on it has opted out, so there's no separate list to get. `people.py` leaves them out completely
- [ ] Remove opted-out people from what's already saved, including their avatars. The scripts only skip them in new fetches, and only those in `optout.txt`
- [ ] Leave opted-out people out of the music screens too: `fmbot.py`, `lastfm.py`, `carried.py` and `real.ts` don't check the list yet. While developing, the crown screen shows someone who isn't on it, by name and picture, and the carried screen likely shows another
- [ ] Leave #mod-actions out of everything. Its messages up to Dec 14 are still in `data/raw`
- [ ] Download the pictures from clocked posts. Their links expire, so run `clocks.py --refresh` just before
- [ ] Fetch everything one last time before launch

## Content

- [ ] Work out top clocks for each person
- [ ] Pick the guess the clock questions (207 text posts with 4+ clocks in the Dec 14 data)
- [ ] Show what a clocked post was replying to, so it makes sense alone
- [ ] Review the quotes before anyone sees them, and let people hide theirs
- [x] Work out each person's duo, who they pinged and who pinged them, their longest streak and the numbers for the roast (Dec 25): `scripts/people.py`, saved in `data/people.json`, for the 39 opted-in members with 100 messages or more. 36 have a buddy, 29 pinged someone at least 5 times, 31 were pinged that often and 36 have a streak of 7 days or more. A buddy is who they reply to much more than everyone else does, as going by the most replies gives nearly half of them the same two people. Only people in `data/nib_optin.txt` are in it
- [ ] Tune "your word". It works for people who post a lot and is weak for the rest
- [x] Try a Nib roast (Dec 25): three jokes picked by what stands out in a member's numbers, in `web/src/mocks/you/story.ts`. They're written by us, not by Nib, and quote no messages
- [ ] Make one full Wrapped (Mason's) to judge the content before designing the site

- [x] List the server's inside jokes and moments, with numbers: `LORE.md`, counted by `scripts/lore.py` (Dec 20)
- [ ] Fill in the story behind each joke in `LORE.md` and mark which to use. Ask people before using any joke about them
- [ ] Pick the cards built on the lore. Ideas are at the end of `LORE.md`

Other ideas, not decided: most active hour, first message, average `/howgay` score, best #design or #media post, a "which got more clocks?" round.

## Music

42 members have typed .fmbot commands, and 22 of them at least 10 times. The most used are `.wk`, `.np` and `.fm`, then the jumble games.

- [x] Write `scripts/fmbot.py` and get .fmbot's replies back from Discord with their songs, which `export.py` doesn't save (Dec 24). All 7,770 up to Dec 20, in `data/fmbot.jsonl`: 2,319 songs posted, 1,783 `.wk` rankings, 1,411 jumbles, 50 crown steals
- [x] Mock four music screens in the style of `/`: `/mocks/music` (`web/src/mocks/fm`), with made-up members and numbers (Dec 24). The covers are real, loaded from Spotify's servers through .fmbot's links. Before launch, decide where to serve covers from, and check whether we may show them. Now playing, you carried, crown heist and a jumble round
  - Mason's changes (Dec 24): lines arrive in reading order, cursor names take two lines, jumbled letters slide sideways, and the heist shows whole names
  - He didn't like "now playing" in the glitch effect, so it's back to plain letters in a selection box. The title also went missing in his browser: WebKit (Safari) left things that `pop` in invisible, in 12 of 13 loads. Fixed in `wrapped.module.css`. In new `@keyframes`, give the last one every property the others hide things with
- [x] Put four screens about the member and the others after the music (Dec 25): pings, buddy (a guess, then the two of them), streak and Nib's roast, in `web/src/mocks/you`. A screen without data is skipped, except the roast. They show wumperzz's real numbers while developing, and a made-up sample in a build. Names are usernames, as nicknames are often jokes about someone else
- [x] On pings, the pink slides up and uncovers what's on it, avatar included, instead of each thing coming in by itself (Dec 25): `uncover` in `you.module.css`
- [ ] Decide on the four: the roast's jokes and tone, streak days being in UTC, and whether people can be named. Then check them on a real iPhone and Android phone, with sound and with reduced motion
- [x] Put the music sequence into the main one at `/`, right after trivia (Dec 25): `musicScenes` in `web/src/mocks/fm/scenes.tsx`, which `/mocks/music` uses too. At `/` the jumble ends on "Swipe ↓" instead of "from the top". While developing it's wumperzz's real music. A build always gets the made-up sample, so no one's data goes online before there's a login
- [x] Real profile pictures in the file bar on the crown screen (Dec 25): `pictures` in `web/src/mocks/fm/real.ts` finds them in `data/avatars`, and whoever has none saved gets their first letter. They only load while developing, so a build shows letters
  - One person's picture was added by itself (Dec 25), so `data/avatars` has 44 people. They aren't in `data/nib_optin.txt`, so running `avatars.py --only` with that list drops them from `avatars.json`, and the crown screen goes back to a letter. They're also in the mocks that show everyone, such as the room
- [ ] Give each member their own music at `/` once there's a login, instead of the sample (`web/src/app/page.tsx`)
- [ ] Decide on the music screens: is the heist fun or mean, should there be one for stealing a crown, is 9 seconds right for the jumble, and can other members be named
- [ ] Put everyone's real songs on the screens, not only one member's. Of the 28 people with a Last.fm match, 14 have enough songs for now playing and 20 were in a crown steal. The jumble works for everyone. When doing it:
  - `.np @someone` shows that person's song, so go by the Last.fm name, not by who asked
  - Leave .fmbot's own account (`fm-bot`) out of rankings, and count repeated crown events once
  - Leave out jumble hints like "You have 77 plays on this artist", which are about whoever played it
  - `.wk` may not list everyone, so a share is of the people it listed
- [ ] Check the music screens on a real iPhone and Android phone. On one first load, now playing's badges came before its covers
- [x] Get a Last.fm API key (Dec 25): `LASTFM_API_KEY` in `.env`. Last.fm has full-year stats; .fmbot's replies only show moments, so say "most posted", not "most played"
- [x] Work out the artist each member carried from Last.fm instead of `.wk` (Dec 25): `scripts/carried.py`, saved in `data/carried.json`. It's the artist they played the most, out of those where at least half of the plays are theirs, with 100 plays or more and 3 listeners or more. 22 members have one, out of 27 accounts. The biggest share alone picks artists only one other member has ever played
  - Whoever hides their listening on Last.fm is left out, though their top artists are public
  - Last.fm can list one artist under two names (Utada and Hikaru Utada), which splits their plays
- [x] Put a real result on the carried screen at `/mocks/music` (Dec 25): wumperzz and TWICE, 75%. It says "of atelier's last.fm plays for", since it's only the members on Last.fm
- [x] Put real data on every music screen at `/mocks/music` (Dec 25), all of it wumperzz's: `web/src/mocks/fm/real.ts` reads it from `data/` while developing, and `WHO` picks the member. Without those files the made-up sample shows. The jumble's three rounds are the artists most members listen to, with the bot's hints reworded. The 12 covers on the server's ring are still picked by hand
- [ ] Ask the members named on the carried and heist screens, or leave their names out. They show up with their plays
- [ ] Save copies of the covers before launch, if we may show them. The links to Last.fm's servers often fail: 3 of wumperzz's 148 covers didn't load
- [ ] Match members to their Last.fm names. `data/lastfm_names.json` has a guess for 28 people; ask people to confirm theirs when they sign in
- [ ] Skip this part for anyone without Last.fm
- [x] Write `scripts/lastfm.py`, which estimates everyone's hours listened this year (Dec 25). Saved in `data/lastfm_hours.json`. Hours are plays since Jan 1 times the person's average song length, since some songs have no length. It came within 0.1% of matching every play to its song on one member
  - 11,823 hours and 216,678 plays from 24 members. Three more have no plays this year, and one hides theirs
  - Three of the names are guessed from only one or two messages (marked by their low `count` in `data/lastfm_names.json`). Without them it's about 10,840 hours
- [x] Mock the two hours screens at the start of `/mocks/music` (`web/src/mocks/fm/hours.tsx`), from Figma screens 31 and 32 (Dec 25). Everyone gets "y'all listened" / "10,000+ hours" / "via last.fm". Then, for members with Last.fm, "y'all" is edited into "you" and the number counts down to their hours, as in "you listened" / "642 hours". Nothing slides or fades but "Swipe", and the ring's covers turn into albums they posted. A line under it, "that's 1 in 17 of y'all's", made no sense and is out. 10,000 holds without the three unsure names. Members without Last.fm, or with under 10 hours, only get the first
  - Now playing slides in as usual, and its covers fall from the top. Mason tried them flying out of the ring instead, and prefers the fall (Dec 25)
  - Luca suggested filling in everyone without Last.fm at the average, but Last.fm users likely listen more than most
  - "y'all listened" is above the ring and comes in just before the last covers have popped in, and before the ring turns. The number comes in the middle during the turn (Dec 25). In Figma both are in the middle
  - The ring idles (Dec 25): after its half turn it goes on slowly, once around a minute (`LAP`), gliding instead of in poses, and carries on from the first screen into the second without a jump. With less motion on it stays put
- [ ] On the hours screens: ask each person if the Last.fm name is theirs before showing their hours, pick the covers (the mock's 12 are from the server's posts, not all the ones in Figma), and check them on a phone, in Safari and with reduced motion
- [ ] Run `lastfm.py` one last time before launch, in December or early January, after getting the opt-out list
- [ ] Pick the cards. Ideas, not decided:
  - your top artists, songs and total plays this year
  - the artist you carried for the server (most plays in atelier)
  - your crowns
  - your music twin: the member whose taste is closest to yours
  - how often you used `.wk`, and who you looked up most
  - jumble wins, if they can be worked out (not checked)

## Sound

Made Dec 25, while Mason was away. **Nobody has listened to any of it yet**: Claude can't hear, so it was checked by measuring (loudness, frequency balance, loop seams) and by watching it play in the browser. Expect to want changes.

- [x] Compose four tries at a track, an ambient bed and 22 sound effects, all made from scratch in code (`scripts/sound`), so there's nothing to license. Mason's references were two Figma Config films. They weren't downloaded or analysed, so "like Config" is from memory of the style: staccato, percussive, cut to the picture
  - stop motion: bouncy and staccato, with a clock ticking between the beats. The closest to Config
  - outline: two-step drums, a sliding bass and a synth voice
  - liquid glass: half-time and soft, pads and glass
  - clockwork: the drums are a clock, the tune is a music box
- [x] Every track is 125 BPM in A major: a sixteenth note is 120ms, one stop-motion pose, and the effects are tuned to fit any of them
- [x] Each track is three layers (bed, groove, top) that the site mixes by screen: `MIX` in `web/src/wrapped/sound.ts`
- [x] Play the effects from the animations themselves (`listen` in `sound.ts`), and from answers, votes, coins, typing, counting, taps and the logo's points
- [x] A page to listen to it all: `/mocks/sound`. In the Wrapped it's off unless the address says `/?sound=liquid-glass` (or another track's name)
- [x] Mason picked **liquid glass, without the ambient bed and the top tune** (Dec 25). So every screen's mix is now only bed and groove: quiet screens (cover, cursors, notes) get the pads alone, and the rest add drums and bass. The Wrapped no longer downloads the two unused layers. The other three tracks and both layers are still on `/mocks/sound`
- [x] Clocks and covers dropping in were too high and jarring (Mason, Dec 25): the falling whistle and the bell that climbed the scale are gone. A drop is now one low, soft knock as it lands, and only every other clock in the pile is heard
- [x] Mason doesn't like any of the bell sounds (Dec 25). The effects that rang (right answer, coins, score, crown, the opening and the last screen) are remade with soft, rounded notes an octave lower, and the clock bell is deleted. The tracks' own bells were only in the top layers, which aren't played
- [x] The cover's logo is silent (Dec 25): Mason hated the sounds from its points. Its lines and points no longer tick and pop as they draw in, and picking up or letting go of a point makes no sound. The grab and release effects are deleted, which leaves 28
- [x] Mellower effects all round (Dec 25, Mason: "keep it more mellow"): the pop, cursor, typing, counting, tap and fall sounds are about an octave lower with their clicks taken off, effects are a third quieter against the music, and a row of things popping in now climbs five notes, not ten
- [x] Lettering and frames coming up into place make a soft pop with a click, not a ding (Dec 25, Mason, about the cover's RECHAT and its frame). It was a mallet note that rang on and climbed the scale. It's now short, dry and the same pitch every time
- [x] A swipe to the next screen is a swoosh (Dec 25, Mason): only air, rising going on and falling going back. The low thud under it is gone, which had been louder than the air
- [x] The shuffle sound is only for cursors moving (Dec 25, Mason). The note card dragged in on the cursors screen, the jumble's letters and the bars on the carried screen are silent as they move
- [x] Nothing makes a sound as it falls off the screen (Dec 25): Mason didn't like it on trivia's key words. The effect is deleted, so wrong answers and the jumble's letters fall silently too, which leaves 27 effects
- [x] The pop is lower again and no longer climbs (Dec 25, Mason: too high pitched as trivia's key words come in). It's a low, soft bubble at one pitch, wherever small things pop in
- [x] The countdown is a plain, soft tick each second (Dec 25, Mason), not a low wooden knock with a note under it
- [x] Trivia's key words fall away with a swoosh (Dec 25, Mason: there's no screen swipe there to clash with). It's the downward swoosh of a swipe back. Wrong answers and the jumble's letters still fall silently
- [x] Trivia's key words played two swooshes (Dec 25): nine of them fall 50ms apart, which is longer than the gap that was meant to make them share one. Fixed, with `apart` in `play`
- [x] The phones of phone concepts swoosh as they slide up into the stack, and again as they slide up and away (Dec 25, Mason)
- [x] The first three cursors on the cursors screen come in silently (Dec 25, Mason): their ticks clashed with the swoosh of the screen arriving. Cursors still make their sound when they move later
- [x] No coin sound after a trivia answer (Dec 25, Mason): it clashed with the right-answer sound, 300ms before it. The same goes for the jumble, which uses trivia's rounds. Coins still sound on clockboard and the poll
- [x] The fold from clockboard into phone concepts is heard alone (Dec 25, Mason, who likes that sound): "y'all made" and "9+" coming up, and "9+" flickering pink, are silent for the 2.2s it takes (`lull` in `sound.ts`). The same holds on the hours screens' handover, which uses the fold too
- [x] Mason still heard a flicker on "9+" after that. It was inside the fold sound itself: five plucked notes rising over its last poses, which land as "9+" comes up. They're taken out, so the fold is only its thuds and air
- [x] No ding right after a poll vote (Dec 25, Mason). The vote's sound had two mallet notes with a long echo, and the coin sound came 0.3s after it. The vote is now a soft stamp with no note, and the coin sound waits until "thanks for voting! +5" shows
- [x] The highlighted word in a trivia question sounds typed (Dec 25, Mason): a typing click for each of its letters, as for the text around it. It had the pop of lettering coming up
- [x] Trivia's timer is silent (Dec 25, Mason: "remove the timer sound entirely"). It made three sounds: a tick each second, a pop as the number changed each second, and two low notes when time ran out. All gone, and the tick and time-up effects are deleted, which leaves 25. Running out of time now makes no sound at all
- [x] One typing sound for everything that types out (Dec 25, Mason). It was picked at random from three at different pitches, so lines sounded different from each other, and numbers and words that count or are edited had a separate tick. Now it's a single click for all of them. 22 effects are left
- [x] Trivia's answers no longer sound over the question (Dec 25, Mason). On screen they always came after it, but the highlighted word clicked once for each letter, up to 600ms, and the answers arrive 200ms after it. The word now clicks three times at most, in 120ms, and the answers wait 260ms after it
- [x] The going-down sound after the server's hours is matched to the number counting down (Dec 25, Mason). It was the fold sound of phone concepts, played the moment the screen changed, 0.8s before the number moved and 11 steps long for 8. It's now its own effect, `count-down`: 8 steps in the number's own rhythm, started on its first step. 23 effects
- [x] A squeak for the crown being pulled (Dec 25, Mason's idea). It follows the heist pose by pose: two test tugs, a pull that stretches and springs back, a harder one, a pop as it comes loose, and a knock when it lands. It replaces the three rising notes that played as it landed
- [x] Then removed altogether (Dec 25, Mason): no going-down sound on the hours counting down, and `count-down` is deleted. That swipe has no sound of its own now, only the typing clicks as the text and number change. 22 effects
- [x] A sound for the jumble's title as its letters slide around (Dec 25, Mason): `jumble`, six low wooden clacks in step with the six poses, played on both moves. The letters sliding into place when a round is answered are still silent, as the right or wrong sound plays then. 23 effects
- [x] Mason didn't like the clacks, so the jumble title uses the cursors' shuffle sound instead and `jumble` is deleted. 22 effects
- [x] No cursor shuffle sound on the plays bars screen (Dec 25, Mason): the "you" cursor riding up on your bar was setting it off over the count's clicks and the other cursors' pops
- [x] The music fades on the cursor notes screen (Dec 25, Mason): it plays on for 2s, then fades over 10s to 25% of its level (10% at first, which Mason raised), and stays there on the last screen. Not to nothing. Effects sound as before, and going back a screen brings the music back
- [x] The jumble's answers wait for its question (Dec 25, Mason). They came at 500ms, while the mixed up letters were still arriving one by one and before the first hint (700ms). Now it goes top to bottom: letters, then the hint 150ms after the last letter, then the answers 350ms after that. For a 10 letter name the answers come at 1.3s
- [x] The drums and bass no longer cut out as the cursor notes screen arrives (Dec 25, Mason): that screen was chords only. They play on and fade to 25% with the chords
- [x] A link can open on a screen (Dec 25, Mason): `?at=` with one of cover, cursors, clockboard, concepts, trivia, hours, your-hours, now-playing, plays, crown, jumble, notes, ending. With sound: `/?sound=liquid-glass&at=trivia`. It works for anyone with the link, not only in development
- [x] On the last screen the drums and bass fade out over 1.5s (4s at first, which Mason wanted sooner), and the chords stay at 25% (Dec 25, Mason: kill the bass there, but as a fade)
- [x] Mason still heard some of the beat on the last screen with the drums at 0. It was in the chords: they dip on every kick, which pulses in time. There's now a second copy of the chords without that dip, `still.m4a`, and the last screen crossfades to it over 1.5s. 757 KB more to download. Every other screen keeps the pulsing chords
- [x] By "last screen" Mason means the cursor notes screen, so all of this moved there (Dec 25): as it arrives the drums and bass fade to 0 over 1.5s and the chords change to the copy without the pulse; 2s in, the chords fade over 10s to 25%. The screen after it stays as that leaves it. This replaces the lines above about where the fades happen
- [ ] Clear out the three tracks that weren't picked, the ambient bed and the top layers, once it's sure they aren't wanted (about 9 MB in `web/public/sound`)
- [x] A start button before the Wrapped, when the address asks for sound (Dec 25, Mason's ask): `web/src/wrapped/sound-gate.tsx`. Pressing it loads every sound, then starts the music and the cover together, so nothing comes in late or off the beat. It also has "Start without sound". Before, the music only woke on the first tap, after the cover had begun
- [ ] Design the start button, which is a plain white pill for now, and decide if everyone gets it or sound stays behind `?sound=`. A mute button isn't in the frames either. iPhones stay silent with the ring switch off
- [ ] Tune the mix for each screen and the loudness of each effect, by ear
- [ ] Check it on a real iPhone and Android phone: loop seams, how late effects are, and how long the files take to load (a track is about 2 MB, the effects 1.7 MB)
- [ ] The music screens show a member's own songs. Decide if the soundtrack should drop to the bed there
- [ ] The cover now opens on the pads alone, where the ambient bed was. Check that isn't too bare

## Site

- [x] Write down the design system for other sessions: `DESIGN.md`
- [x] Set up the Next.js app in `web/`
- [x] Make a page to compare each motif with its coded version: `/motifs`, only while developing
- [x] Add the brand colors, from the frames "Slide 16:9 - 15" and "by luca" in the Atelier Figma file
- [x] Add the fonts: Chalet for headlines, Google Sans Flex for everything else, Google Sans Code for mono. We chose Google Sans Code over BB Manual Mono Pro, the paid mono in the Figma file. The Wrapped frames at `/` use BB Manual Mono Pro since Dec 23, see below
- [x] Remake its six text effects for any text: neon, hollow, glitch, melt, frayed, scanline (`web/src/text`)
- [x] Make the effects move (`animate` on `EffectText`), with a still version for people who turn motion off
- [x] Make glitch roll through the word like a slow sound wave. Its speed is in `web/src/text/effects.ts`
- [x] Redraw the effects on canvas so they run well in Safari on a Mac
- [x] **Build the 30 "wrapped" frames 1:1, with stop-motion animation between the frames that are a sequence** (Dec 23): `/`, in `web/src/wrapped`. Seven screens: cover (01), cursors (02 to 05), clockboard (06 to 08), phone concepts and poll (09 to 19), trivia (20 to 28), notes (29), ending (30). Swipe, scroll, arrow keys or "Swipe ↓" move on, and number keys 1 to 7 jump to a screen. Each screen was compared with its PNG in the app's browser at 546 x 1099, and the first three were looked at on a 375 x 812 phone. `DESIGN.md` has how it's built
  - Swiping or scrolling back works from inside the lists on notes and the ending too, once they're at the top (Dec 24). A push that scrolls up to the top stops there, and the next one goes back
  - The page itself doesn't bounce or pull to refresh on `/` (Dec 24): `overscroll-behavior-y: none` on `html`, in `wrapped.module.css`. Other pages scroll as usual
  - Text is in BB Manual Mono Pro, the font of the frames (Dec 23): the Text cut at Semi Medium, Medium for "+90", and the Original cut at Medium for notes, "-user" and captions. The files are in `web/fonts`. Text positions were measured against the PNGs again with the real font
  - Answers in the poll and on clockboard are all centered in their boxes. In the frames, five of them sit about 7 units lower than the rest
  - The question on clockboard, its answers and the room behind it are centered on the screen. In the frame, the cards sit 25 units to the left and the room 6 (Dec 24)
  - "that’s a lot of cursors." is centered and stays put. Frames 04 and 05 have it in two slightly different places (Dec 24)
  - "y’all made", "9+" and "phone concepts" are centered and stay put too (Dec 24)
  - The clocks are pictures from the export, not Figma's duotone shader
  - The progress bar shows how far through the screens you are. In the frames it's the same on every screen. Mason doesn't want it to show time: trivia and the jumble have the countdown at the top for that (Dec 24)
  - The page is the size of an iPhone on anything bigger than a phone, and the note on the cursors screen waits fully off screen at every size (Dec 24)
  - The cursor that drags the note in holds it by its bottom edge. In frame 04 it's beside the note (Dec 24)
  - oofus drags the note in instead of "BYEEEE", which waits below where the note lands and doesn't move, and kuka arrives with everyone else (Dec 25)
  - The note comes in with its text already on it, instead of being typed once it's there. The count starts a second sooner (Dec 25)
  - The welcome room slides off to the left, clocks and all, and a second room slides in from the right with the trivia question already in it (Dec 25). The answers follow. The clocks no longer fall out of the bottom
  - "welcome to clockboard" is already there as its screen comes in, and only the clocks animate (Dec 25)
  - Fixed a typo in frame 19: "#annoucnements"
- [x] The cursors on the notes screen wiggle slightly at random, one at a time (Dec 25). Only ones in view, silently, and not for people who ask for less motion
- [x] Big lettering and frames glide in on Mason's curve instead of a letter at a time in stop motion, and only cursors shake now (Dec 24): `Rise` in `web/src/wrapped/parts.tsx`, and `arrive` in `wrapped.module.css`. The music screens at `/mocks/music` have it too
- [x] Every point of the cover's logo can be dragged, and the lines bend along (Dec 25): `web/src/wrapped/vertices.ts`. Coming back to the cover puts the logo right again. A swipe that starts anywhere on the logo doesn't change screens, so a missed point does nothing
  - [ ] Check it with a finger on a real phone
- [x] Things shrink and twist a random way when tapped, in stop motion (Dec 24): `web/src/wrapped/tap.ts`
- [x] Swiping before a screen is done skips its animations, and the next swipe goes on (Dec 24): `skip` in `web/src/wrapped/wrapped.tsx`. Scrolling and the arrow keys do it too. The countdown in trivia can't be skipped, and neither can the pause after each answer
  - [ ] Check it with a finger on a real phone
- [x] The file bar no longer covers the last screen while its own slides in or out (Dec 24): `.topbar` in `web/src/wrapped/wrapped.module.css` used to reach 600 units above its screen
- [x] Every change of screen is smooth, not only the ones to and from clockboard (Dec 24): `shove` and `collapse` in `wrapped.module.css`
- [x] The shapes after clockboard come in and collapse in one continuous move, instead of growing, stopping and then shrinking (Dec 24): `collapse` in `wrapped.module.css`
  - They do it in stop motion again, in poses of 120ms, still as one move (Dec 25)
- [x] The room behind clockboard has parallax (Dec 24): `web/src/wrapped/room.tsx`. Its far wall lags behind while the screen slides in or out, so the ceiling or floor opens up. The glide (`shove`) is measured from Mason's reference video. The depth was too, at 0.32, but that warped the perspective, so now it follows from the drawn room (0.46) and the vanishing points stay put. The lines run into the corners of the screen, whatever its size. It doesn't follow the mouse
  - [ ] Check it on a real phone at full speed. It was only checked pose by pose in the app's browser
- [x] The status bar keeps the last screen's color until the next one, coming up from below, touches it (Dec 24): `held` in `web/src/wrapped/wrapped.tsx`. Recorded in Safari on an iOS 18.5 simulator
  - [x] Now playing's green reaches the bars too (Dec 25). `--w-green` and the other frame colors were only set inside the player, so the page got no color. Clockboard, now playing and the carried screen were looked at in Safari on an iOS 18.5 simulator, where the address bar is a frosted tint of the color
  - [ ] Check it on a real iPhone with iOS 26 or later, where Safari picks its bar colors another way
- [x] Make it feel like an app on phones (Dec 25): nothing can be selected, dragged or long-pressed except text in fields, in `web/src/app/globals.css`, with the rule for new things in `DESIGN.md` under "Like an app". Added to the home screen, it opens full screen as "Wrapped" (`web/src/app/manifest.ts`). Checked in an iOS 18.5 simulator
  - [ ] Check it on a real iPhone and Android phone: long-pressing pictures and links, typing a note, and adding it to the home screen
- [ ] Decide on clocks that fill the screen (Dec 25): `/mocks/clocks`, in `web/src/mocks/clock-flood.tsx`. The pile from frame 06 comes up from the bottom and grows to the top, then disappears from the bottom up with the letters of "welcome to clockboard", and the question follows in the same room. If it's picked, move it into `web/src/wrapped/clockboard.tsx`: its question is a copy of the one there
- [x] Trivia ends on a score screen like the jumble's, with the coins it earned, and waits for a swipe (Dec 25): `web/src/wrapped/score.tsx`, which both use. It isn't in the frames. With none right it says "do you even go here?"
- [ ] **Confirm the trivia answers.** They aren't in the Figma file or `LORE.md`, so all six are guesses, marked in `web/src/wrapped/questions.ts`: IGDS and "a mess" are "all of the above", kiki is a chat/laugh, bruja is a witch, godlan dye was popularized by gleep, and what we lost on December 22nd is aidak. The last two are plain guesses
- [ ] **Confirm 4 seconds a question.** It's what the timer in the frames starts on, and it's tight for the longer answers. `SECONDS` in `trivia.tsx`
- [ ] **Wire up what's sample data in the frames:** the poll's shares (14, 6, 22, 12, 46) and saving a vote, other members' notes ("-user") and saving yours (check the 32-letter limit on the server too), the showcased designs ("lorem ipsum"), and keeping coins. Nothing is saved yet: votes, notes and coins last until the page reloads
- [ ] **Say who's behind the five cursor chats** ("No shade", "BYEEEE", "IGDS", "member order is random" and the orange). Their bubbles have a name above the message now, but the frames don't name anyone, so they all say "user". Set `name` for each in `web/src/wrapped/cursors.tsx`
- [ ] **Ask the people whose names and avatars are in the frames** before launch: the seven avatars in the file bar (in `web/public/wrapped/avatars`, so they're public once deployed) and the fifteen cursors
- [ ] Count the members and joins per week from the data. 110 and "3 a week" are from the frames
- [ ] Check the frames' screens on a real iPhone and Android phone, in Safari and Firefox, with reduced motion, how tapping things feels, and typing a note with the phone keyboard up
- [ ] Add a way to pause the motion on the real site, since it loops
- [ ] **Get a web licence for Chalet** (House Industries), or pick another font. The desktop licence covers 6 devices on one network
- [ ] **Get a web licence for BB Manual Mono Pro before the site goes online**, or go back to Google Sans Code. Unlike Chalet, visitors' browsers download its font files, so a desktop licence doesn't cover it. The files name the foundry as "Bold", 2015
- [ ] Cut the three BB Manual Mono files down to the letters the site uses. Each is 190 KB with 1,436 glyphs, and they're sent whole
- [ ] Check the effects in Firefox and on a real iPhone and Android phone, including how fast they draw. `/motifs` shows the speed in the corner
- [ ] Shrink long words to fit on phones, such as WONDERFUL at the big size
- [x] Remake the liquid glass from "event": `GlassText` in `web/src/glass`, for any word and any SVG shape. It can turn slowly
- [x] A page for each effect with a Tweakpane panel for all its settings, at `/motifs/neon`, `/motifs/glass` and so on. "Copy code" gives the `settings` to paste into the site
- [ ] Let the glass sit on top of the six text effects too, not only plain text
- [ ] Remake the other motifs
- [x] Mock the whole sequence on phone screens, with made-up people and numbers: `/mocks`, only while developing (`web/src/mocks`)
- [x] Put the mocks on a canvas to move around and compare: `/mocks/canvas`. Add screens or other versions in `web/src/mocks/canvas-items.tsx`
- [x] On the cover, show the clock count as a Discord-style reaction that gets pressed and goes up by one (`web/src/mocks/reaction.tsx`)
- [ ] Try other layouts of each screen. Sign-in has nine, in the third row of the canvas and at `/mocks/sign-in`. "Logo center" has atelier's logo in glass, like "nib website" in Figma, and "Nib logo" is the same with Nib's. Next: the cover
- [x] Try a screen of members' avatars in a wave, pushing each other around, with top clocks popping out at the crest: `/mocks/ideas` (`web/src/mocks/room*`). The avatars and posts are real, read from `data/` while developing
- [x] In the player (`/mocks/member` and the others), an "Other versions" switch in the bottom right puts a screen's other layouts and states beside it, to scroll across and use. The screen you're on stays in the middle. It's saved between pages, and only on screens wider than a phone. Which screens are versions of each other is `versions` in `web/src/mocks/index.ts`: for now the sign-in layouts, and guess the clock with its answered states. A nav along the top goes back to all the mocks, the canvas, or another path
- [x] Try a screen where stats are hidden under a layer of glitchy bars, and a slider changes the layer's blend to reveal each one: where it is, how see-through, or its blend mode: `/mocks/develop#sliders` (`web/src/mocks/develop-plate.tsx`). Mason didn't like the first slider, which only slides the layer off a pile of rectangles
- [x] Try other ways for blend modes to show a hidden stat: `/mocks/develop`, and the fifth row of the canvas. "Other versions" in the player puts them side by side
  - **Tuner:** one slider goes through normal, multiply, screen and difference, mixing each into the next. Each stat clears at one of them. This is the one on `/mocks/ideas` now
  - **Blend menu:** Figma's blend menu as the slider. Run a finger down it
  - **Mix pad:** a puck in a triangle of three modes, with normal in the middle
  - **Exposure:** the stats are there already, too faint to see. The slider stacks the layer on itself with screen, up to 2,048 times
  - **Gel:** a printed card with the stats in pale blue under pink words. Drag a pink nib over it, set to darken
  - **Walls:** two stats as walls of type printed over each other. The slider tints a sheet over them, set to multiply
  - The first four hide the stat in static (`web/src/mocks/develop-static.ts`), which does the blending itself so that modes can be mixed. Gel and Walls are CSS blend modes on real type (`develop-print.tsx`)
- [x] Try a Figma style, from Mason's Figma frames: `/mocks/figma`, and the sixth row of the canvas (`web/src/mocks/figma*`). Layers have selection boxes with their size, a file bar shows who's in it, members are multiplayer cursors, and shapes are in outline mode with a dot on every point
  - **Cover:** atelier's logo in outline mode. It starts with nine points out of place, and two members' cursors put them right one by one. Drag any point to bend it, and they leave yours alone. "Reset vector" puts it back. Mason didn't like the first try, where the cursors kept bending the logo out of shape
  - **A lot of cursors:** three cursors are there, then everyone else's fly in from the sides one by one, some with cursor chat, and their avatars fill the bar
  - **Total members:** one cursor drags the "that's a lot of cursors" card in and lets go, another clicks in the middle and types the count, which stays selected like a layer. Mason asked for these two to play out instead of being a tap each
  - **Seven more screens, a first pass by a sub-agent** (`figma-more*`, the seventh row of the canvas): total clocks as a selected layer with a Design panel a cursor scrubs; top clock as a pinned comment and a selected reply with the clockers' cursors; guess the clock as a component set of variants; your duo as two outlined names in one group with two cursors that stay together; your word typed into a text layer with a Find panel; Nib's roast as review comments on pins; the share card as a frame with an Export panel. They use the made-up sample people, so their bars show initials, not avatars
  - The usernames and avatars are real, read from `data/` while developing, like The room. The 110 members and 3 a week are from the Figma frames, not counted from the data yet
- [x] Try a skeuomorphic style, Mac OS X's Aqua from 2000, from screenshots of the Public Beta and a gallery of 10.0: `/mocks/aqua`, and the eighth row of the canvas (`web/src/mocks/aqua*`). Nine screens, checked at 390 x 844 in Chrome: the login window for sign-in, About This Mac for the cover, a progress window for total clocks, a chat for the top clock, an alert with radio buttons for guess the clock, an Info window for your duo, a document with its Find panel for your word, an alert from Nib for the roast, and a Save sheet for the share card. `DESIGN.md` has its parts and the rules it breaks on purpose
- [ ] Decide if the Aqua style is the look. If it is: check it on a real iPhone and Android phone, which don't have Lucida Grande; do the music cards, more top clocks and the quiet member, which aren't in it yet (iTunes and QuickTime would suit the music); ask the people whose avatars are in the Dock; and hide the player's white progress bar, which sits on the menu bar. Save and the Dock don't do anything yet
- [x] Try an iOS 26 liquid glass style: `/mocks/liquid`, and the tenth row of the canvas (`web/src/liquid`, `web/src/mocks/liquid*`). Eight screens: cover, total clocks with a lens to drag, top clock, guess the clock, duo, word, Nib's roast and the share card. The glass is drawn in WebGL, so it's the same in Safari: the rim bends what's behind it, the middle is frosted, and the light is from the top left at 45 degrees as in iOS 26. Checked in the app's browser only
- [x] Try a video editor style: `/mocks/editor`, and the eleventh row of the canvas (`web/src/mocks/editor*`). The first try copied After Effects and Premiere Pro, with panels, layers and tracks, and Mason didn't know what to look at. Now, from his sketch: the viewer is one big round card with the whole visual in it, and under it a timeline with a clip for each screen and a magenta playhead in the middle. Drag the timeline or press an arrow to move. The guess, Nib's roast and the export are dialogs: windows in Adobe's style in the middle of the screen, with the rest darkened. Sign-in is the splash screen an Adobe app opens with, stood on its end, with no timeline. Nine screens, checked at 390 x 844 in the app's browser, with dragging by mouse. `DESIGN.md` has its parts
- [ ] Decide if the video editor style is the look. If it is: check dragging with a finger on a real iPhone and Android phone, and reduced motion; do the music cards, more top clocks and the quiet member, which aren't in it yet; and take out the player's white progress bar, since the timeline shows where you are. pick the splash screen's artwork, which is the glass logo around "2026" for now. Export, Cancel and Ouch don't do anything yet
- [ ] On the glass style, check what wasn't: a real iPhone and Safari, how fast it draws, reduced motion, and how screens change (they cut). The numbers were tuned by eye against two reference pictures, as Apple doesn't publish them
- [ ] Decide if the glass style is the look. If it is: it needs a sign-in screen, the music cards and the quiet path, and sheets that merge and morph like the real thing
- [ ] On the seven extra Figma screens, check what wasn't: a right guess, the Export button going on, the still overview and reduced motion, and touch. "kerning" is typed a letter at a time, so it isn't really kerned
- [x] Decide if the Figma style is the look: it is, as the "wrapped" frames (Dec 23)
- [ ] Settle the name. The frames say "rechat", everything else says "wrapped"
- [ ] Decide if "develop your year" goes in the sequence, and which idea. Known rough edges: on the pad and the menu, a stat can show faintly at a mode that isn't its own (difference shows the other two); on the gel card the blue can be read without the gel if you try; Walls only has room for two stats, since only atelier pink and green have nothing in common
- [ ] Check the blend ideas on a real phone: dragging the sliders, the pad and the gel, and how fast the static draws
- [ ] Decide if "the room" goes in the sequence, and where. If it does: ask the people shown, review its 12 posts (hand-picked in `room-data.ts`), and find a way to serve the avatars, as they only load while developing. It shows all 43 people in `data/avatars`: 28 seats on screen and 26 just off it, which repeat people when there are too few. The peak avatar is about 2.2 seats wide (212px on a 375px phone) and pushes its neighbors off the edges
- [ ] Decide on the look of the cards from the mocks. Layouts, the white button and the jokes are all a first try
- [ ] Design how one card changes into the next. The mocks just cut
- [ ] Take the original PNGs out of `web/public` before launch, since anything in there is public
- [ ] Build the cards, the game and a card to share
- [ ] Build the Discord login. Check that the person is in atelier, and only send them their own cards
- [ ] Put only finished cards online, never `data/` or `.env`
- [ ] Test it with a few members
- [ ] Choose where to host it, then launch

## Housekeeping

- [x] Take everyone who isn't in `data/nib_optin.txt` out of the files that go to GitHub (Dec 26): names and quotes in `LORE.md`. aidak (trivia and clockboard) and elsie (the poll) stay on the site, as Mason wants them there
- [x] Get the project ready for GitHub and a second person (Dec 26): `README.md`, `CONTRIBUTING.md`, and free fonts that fill in for the paid ones (`web/scripts/fonts.mjs`), so the site runs from a fresh copy without `data/` or `.env`. The paid fonts are in the repository since later that day (Mason), so it can never be made public with its history
- [x] Put it on GitHub as a **private** repository, `by-aw/rechat` (Dec 26). Keep it private: `LORE.md` quotes members, and names and avatars are in `web/`
- [ ] Invite the second person to `by-aw/rechat`
- [ ] Back up `data/` somewhere private
- [ ] Decide whether to delete the original copy in the `atelier-voice` folder. Its training scripts still use it

## Commands

```bash
npm --prefix web run dev                                   # run the site at localhost:3000
python3 scripts/sound/render.py                            # make the music and sound effects again (numpy, scipy, ffmpeg)
.venv/bin/python scripts/export.py --exclude mod-actions   # get new messages
.venv/bin/python scripts/clocks.py                         # get newly clocked posts
.venv/bin/python scripts/clocks.py --refresh               # get all clocked posts again
.venv/bin/python scripts/fmbot.py                          # get new .fmbot replies and sort them, after export.py
.venv/bin/python scripts/fmbot.py --parse-only             # sort the saved ones again, offline
.venv/bin/python scripts/lastfm.py                         # estimate members' hours listened this year
.venv/bin/python scripts/carried.py                        # work out the artist each member carried, after lastfm.py
.venv/bin/python scripts/people.py                         # work out buddies, pings, streaks and the roast's numbers, after export.py
.venv/bin/python scripts/avatars.py --only data/nib_optin.txt   # get the opted-in people's current avatars again
.venv/bin/python scripts/lore.py                           # count the inside jokes in LORE.md
```
