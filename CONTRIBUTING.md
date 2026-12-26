# Contributing

Get the site running with the [README](README.md) first.

## Before you start

- Pick something from [TODO.md](TODO.md) and tell Mason, so two people don't do the same thing. Things under "To decide" are Mason's call.
- Read [DESIGN.md](DESIGN.md) before changing anything people will see.
- Write jokes and copy from [LORE.md](LORE.md), and only use the ones marked for use.
- This version of Next.js is newer than most guides. Its own docs are in `web/node_modules/next/dist/docs/`, and [web/AGENTS.md](web/AGENTS.md) says more.

If you use Claude Code, it reads [CLAUDE.md](CLAUDE.md), which points to all of this.

## Make a change

1. Start a branch from `main`:

   ```bash
   git switch -c your-change
   ```

2. Make the change, and look at it at phone size (375px wide) as well as on a computer.
3. In `web/`, check it. All three should pass:

   ```bash
   npm run lint
   npm run typecheck
   npm run build
   ```

4. Update `TODO.md` if you finished or found something.
5. Open a pull request. For a visual change, add a screenshot or recording and the link to the screen, such as `/?at=buddy`.

## Never commit

- **Anything from `data/`**, or messages, IDs and numbers copied out of it. Use made-up members in sample data, like the ones in `web/src/mocks/you/sample.ts`.
- **`.env`**, or any token or key.
- **The paid fonts** in `web/fonts/`. Don't put them in `web/public/` either.

Git ignores all three, so don't use `git add -f`. Everything in `web/public/` can be seen by anyone once the site is online.

If a token does get pushed, tell Mason right away so it can be replaced. Deleting it in a later commit isn't enough.

## Fonts

Chalet and BB Manual Mono Pro are paid. If you have your own licence, put the files in `web/fonts/` with these names, replacing the stand-ins:

- `Chalet-LondonSixty.otf`
- `BBManualMonoProTX-SemiMedium.otf`
- `BBManualMonoProTX-Medium.otf`
- `BBManualMonoProOR-Medium.otf`

Otherwise `npm run dev` and `npm run build` put a free font under each missing name. Don't judge or adjust the position of lettering with those: ask someone with the real fonts to check it.

## Data scripts

You only need these to work on the data itself, and most need the saved messages, which only Mason has. Ask Mason before fetching anything.

From the main folder, with Python 3.12:

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
```

Fill in `.env`, then run `python scripts/check_perms.py` to test the bot's token. `export.py` comes first, as the others read what it saves. The top of each script says what it does, what it needs and what it writes.

Members who opted out must stay out: `optout.txt` lists who the scripts skip, and `people.py` only includes the people in `data/nib_optin.txt`. Both files are private.

`scripts/sound/render.py` makes the sounds. It needs `ffmpeg` but no data.
