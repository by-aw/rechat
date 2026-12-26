# Atelier Wrapped

A website where members of the atelier Discord server get their own year in review.

**Keep this repository private.** The docs quote members' messages, and the site has their names and pictures in it.

## Run it

You need [Node.js](https://nodejs.org) 20.9 or later.

```bash
cd web
npm install
npm run dev
```

Then open <http://localhost:3000>. You don't need the Discord data, the bot's token or the paid fonts:

- **Data:** without `data/`, the music and "you" screens show a made-up member, and a few pages under `/mocks` are empty or partly empty.
- **Fonts:** without the real ones, free fonts take their place, so lettering looks different and some of it won't line up. See [Fonts](CONTRIBUTING.md#fonts).

## Pages

| Page | What it is |
| --- | --- |
| `/` | The Wrapped itself. `/?at=buddy` opens it at one screen |
| `/motifs` | The colors, fonts and effects. Only while developing |
| `/mocks` | Designs we tried. Only while developing |

## What's where

| Folder or file | What it is |
| --- | --- |
| `web/` | The site, in Next.js |
| `web/src/wrapped/` | The main sequence and its shared parts |
| `web/src/mocks/fm/`, `web/src/mocks/you/` | The music screens and the ones about a member. They're in the main sequence too |
| `scripts/` | Python scripts that fetch and count the Discord and Last.fm data |
| `scripts/sound/` | Makes the music and sound effects |
| `data/` | Private messages and everything worked out from them. Never in git |
| [DESIGN.md](DESIGN.md) | The look, and the rules for it |
| [LORE.md](LORE.md) | The server's inside jokes |
| [TODO.md](TODO.md) | What's decided, done and left |
| [CONTRIBUTING.md](CONTRIBUTING.md) | How to make a change |
