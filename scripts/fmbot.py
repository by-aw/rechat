"""Get .fmbot's replies back in full and parse them for the music cards.

export.py keeps only a message's text, and .fmbot puts nearly everything in embeds and components.
Read-only: only HTTP GETs through discord_api.Discord. Run export.py first.

  python scripts/fmbot.py                # fetch replies not fetched yet (resumable), then parse
  python scripts/fmbot.py --parse-only   # parse what's already fetched, offline

Output (gitignored):
  data/fmbot_raw.jsonl    .fmbot's replies as fetched, or why one is missing ("deleted", "no access")
  data/fmbot.jsonl        one parsed reply per line, oldest first. All have id, channel_id, timestamp,
                          kind, requester_id and requester_from ("reply", "interaction", "nearby" or null)
    np      lastfm, display_name, track, artist, album, cover_url, total_scrobbles
    wk      scope, subject, artist, rows, crown_event. Only the server's lists, not the global ones
    jumble  scramble, mode, hints, answer, winner, winner_id. The message announcing a win is
            folded into its game, so it has no line of its own
    other   everything else: top lists, help, errors, song previews
  data/lastfm_names.json  Discord id -> likely Last.fm names. Guesses until people confirm them

People in optout.txt are left out as requesters and winners, and from lists when we can match their
Last.fm name. data/fmbot_raw.jsonl keeps what was fetched before they opted out.
"""
import argparse
import json
import re
from collections import Counter, defaultdict
from datetime import datetime
from difflib import SequenceMatcher
from urllib.parse import unquote_plus

import requests

from discord_api import Discord, load_config
from export import OPTOUT, RAW, load_optout

DATA = RAW.parent
FETCHED = DATA / "fmbot_raw.jsonl"
PARSED = DATA / "fmbot.jsonl"
NAMES = DATA / "lastfm_names.json"
FMBOT = "356268235697553409"
NEARBY = 10  # seconds a reply may come after the command it's matched to
GUESS = 60  # seconds before a win to look for the winner's guess

INVISIBLE = re.compile("[\u200b\u200e\u200f\u202a-\u202e\u2060-\u2069]")
COMMAND = re.compile(r"\.([a-z]+)\b\s*(.*)", re.S | re.I)
FAMILY = {
    "np": {"np", "fm", "n", "nowplaying"},
    "wk": {"wk", "w", "whoknows", "wka", "wkt", "wkalbum", "wktrack", "wksong", "whoknowsalbum", "whoknowstrack"},
    "jumble": {"jumble", "j", "px", "pixel", "pixeljumble", "jumblealbum", "artistjumble"},
}
LINK = r"\[(?P<{0}>.*?)\]\(<?https?://(?:www\.)?last\.fm/user/(?P<{1}>[^)>\s]+)>?\)"
NP_HEAD = re.compile(r"(?:-# )?(?:Now playing|Last played.*?|Last track.*?)(?: for|:)\s+(?:" + LINK.format("name", "lastfm")
                     + r"[^\w,]{0,4}|(?P<plain>.+?))(?P<asker>, requested by .+)?\s*$")
NP_TRACK = re.compile(r"### (?:\[(?P<linked>.*)\]\(<?https?://.*\)|(?P<plain>.*))$")
NP_BY = re.compile(r"\*\*(?P<artist>.+?)\*\*(?:\s*•\s*\*(?P<album>.+)\*)?\s*$")
WK_ROW = re.compile(r"(?P<rank>👑|\d+\.)\s*(?:" + LINK.format("name", "lastfm")
                    + r"|(?P<plain>.+?))\s+-\s+(?P<plays>[\d.,]+) plays?$")


def exported():
    """channel id -> its exported messages, oldest first, for each channel where .fmbot has replied."""
    channels = json.loads((RAW / "channels.json").read_text())
    for path in sorted(RAW.glob("*.jsonl")):
        c = channels.get(path.stem, {})
        if "mod-actions" in (c.get("name"), c.get("parent")):
            continue
        text = path.read_text(encoding="utf-8")
        if FMBOT not in text:
            continue
        rows = [json.loads(line) for line in text.split("\n") if line]
        if any(r["author_id"] == FMBOT for r in rows):
            yield path.stem, rows


def slim(m):
    """The parts of a reply worth keeping. Other people's messages and profiles stay out."""
    ref = m.get("referenced_message") or {}
    by = m.get("interaction_metadata") or {}
    return {
        **{k: m.get(k) for k in ("id", "channel_id", "timestamp", "edited_timestamp", "type", "content",
                                 "embeds", "components")},
        "reply_to": (m.get("message_reference") or {}).get("message_id") if m.get("type") == 19 else None,
        "reply_to_author": (ref.get("author") or {}).get("id"),
        "mention_ids": [u["id"] for u in m.get("mentions", [])],
        "interaction": {"type": by.get("type"), "user_id": by["user"]["id"],
                        "name": (m.get("interaction") or {}).get("name")} if by.get("user") else None,
    }


def why_missing(d, cid, i):
    """Ask for one message that wasn't in its page. None means the answer wasn't clear."""
    try:
        status, _ = d.get(f"/channels/{cid}/messages/{i}")
    except (requests.RequestException, RuntimeError):
        return None
    return {403: "no access", 404: "deleted"}.get(status)


def fetch(d, optout):
    done = set()
    if FETCHED.exists():
        *lines, partial = FETCHED.read_text(encoding="utf-8").split("\n")
        if partial:  # interrupted mid-write: drop the partial line
            FETCHED.write_text("".join(line + "\n" for line in lines), encoding="utf-8")
        done = {json.loads(line)["id"] for line in lines}

    failed = 0
    with FETCHED.open("a", encoding="utf-8") as f:
        def save(row):
            f.write(json.dumps(row, ensure_ascii=False) + "\n")

        for cid, rows in exported():
            todo = [r["id"] for r in rows if r["author_id"] == FMBOT and r["id"] not in done]
            print(f"Channel {cid}: {len(todo)} to fetch", flush=True)
            requests_made = 0
            while todo:
                # Up to 100 messages starting at the oldest one still needed.
                try:
                    status, page = d.get(f"/channels/{cid}/messages",
                                         params={"after": str(int(todo[0]) - 1), "limit": 100})
                except (requests.RequestException, RuntimeError) as e:
                    print(f"  ! {type(e).__name__}; rerun to try the rest of this channel again", flush=True)
                    failed += len(todo)
                    break
                requests_made += 1
                if status in (403, 404):
                    for i in todo:
                        save({"id": i, "channel_id": cid, "missing": "no access"})
                    break
                if status != 200:
                    print(f"  ! HTTP {status}; rerun to try the rest of this channel again", flush=True)
                    failed += len(todo)
                    break
                found = {m["id"]: m for m in page if m["author"]["id"] == FMBOT}
                # A page of fewer than 100 reaches the end of the channel.
                end = max(int(m["id"]) for m in page) if len(page) == 100 else float("inf")
                covered = [i for i in todo if int(i) <= end]
                for i in covered:
                    if i not in found:
                        missing = why_missing(d, cid, i)
                        if missing:
                            save({"id": i, "channel_id": cid, "missing": missing})
                        else:
                            failed += 1
                        continue
                    row = slim(found[i])
                    by = (row["interaction"] or {}).get("user_id")
                    if by in optout or row["reply_to_author"] in optout:
                        continue
                    save(row)
                f.flush()
                todo = todo[len(covered):]
                if requests_made % 50 == 0:
                    print(f"  {len(todo)} left", flush=True)
    if failed:
        print(f"! {failed} not fetched. Rerun to try again.")


def walk(parts):
    """Every component in a message, in reading order."""
    for c in parts or []:
        yield c
        yield from walk(c.get("components"))
        if c.get("accessory"):
            yield from walk([c["accessory"]])


def clean(text):
    """Plain text from .fmbot's markdown, without its invisible direction marks."""
    if text is None:
        return None
    return re.sub(r"\\([^\w\s])", r"\1", INVISIBLE.sub("", text)).strip() or None


def number(text):
    return int(re.sub(r"\D", "", text))


def picture(m):
    for c in walk(m["components"]):
        url = (c.get("media") or {}).get("url") if c["type"] == 11 else None
        if url:
            return url
    return next((e[k]["url"] for e in m["embeds"] or [] for k in ("thumbnail", "image") if e.get(k)), None)


def lines_of(m):
    """All the text in a message, a line at a time."""
    texts = [m["content"] or ""] + [c["content"] for c in walk(m["components"]) if c["type"] == 10]
    for e in m["embeds"] or []:
        texts += [(e.get("author") or {}).get("name"), e.get("title"), e.get("description"),
                  *(v for f in e.get("fields") or [] for v in (f["name"], f["value"])),
                  (e.get("footer") or {}).get("text")]
    return [line.strip() for t in texts if t for line in INVISIBLE.sub("", t).split("\n") if line.strip()]


def parse_np(m, lines):
    for n, line in enumerate(lines):
        head = NP_HEAD.match(line)
        track = head and n + 1 < len(lines) and NP_TRACK.match(lines[n + 1])
        if not track:
            continue
        by = NP_BY.match(lines[n + 2]) if n + 2 < len(lines) else None
        album = by and by["album"]
        if album:
            album = re.sub(r"^\[(.*)\]\(https?://.*\)$", r"\1", album)  # some link their albums
        total = re.search(r"([\d.,]+) total scrobbles?", "\n".join(lines))
        return {
            "lastfm": head["lastfm"],
            "display_name": clean(head["name"] or head["plain"]),
            "track": clean(track["linked"] or track["plain"]),
            "artist": clean(by and by["artist"]),
            "album": clean(album),
            "cover_url": picture(m),
            "total_scrobbles": number(total[1]) if total else None,
            "_other": bool(head["asker"]),  # someone else's account, asked for by name
        }


def split_title(title, url):
    """("track", "Dreams Come True", "aespa") from "Dreams Come True by aespa" and its Last.fm link."""
    parts = [unquote_plus(p) for p in re.sub(r"^https?://(www\.)?last\.fm/music/(\+noredirect/)?", "", url or "").split("/")]
    if len(parts) < 2 and " by " not in title:
        return "artist", title, title
    if len(parts) < 2 and url:
        return "artist", title, title
    end = f" by {parts[0]}"
    subject, artist = (title[:-len(end)], title[-len(parts[0]):]) if title.lower().endswith(end.lower()) \
        else title.rsplit(" by ", 1) if " by " in title else (title, parts[0])
    return "track" if len(parts) > 2 or not url else "album", subject, artist


def parse_wk(m, lines):
    # Classic embeds, and one variant that puts the same lines in components under a "###" title.
    blocks = [(e.get("title") or "", e.get("url"), e.get("description") or "", (e.get("footer") or {}).get("text") or "")
              for e in m["embeds"] or []]
    if lines and lines[0].startswith("### "):
        blocks.append((lines[0][4:], None, "\n".join(lines[1:]), "\n".join(line.removeprefix("-# ") for line in lines)))
    for heading, url, text, footer in blocks:
        title = re.fullmatch(r"(.+) in Atelier", INVISIBLE.sub("", heading), re.S | re.I)
        if not title:
            continue
        kind = re.search(r"^(Artist|Album|Track) - ", footer, re.M)
        if not kind and "last.fm/music/" not in (url or ""):  # genres and countries have the same layout
            continue
        scope, subject, artist = split_title(clean(title[1]), url)
        rows, event, own = [], None, None
        text = INVISIBLE.sub("", text)
        for line in text.split("\n"):
            row = WK_ROW.match(line.replace("**", "").strip())
            if row:
                rows.append({
                    "rank": 1 if row["rank"] == "👑" else int(row["rank"][:-1]),
                    "lastfm": row["lastfm"],
                    "display_name": clean(row["name"] or row["plain"]),
                    "plays": number(row["plays"]),
                    "crown": row["rank"] == "👑",
                })
                if "**[" in line:  # the person who asked has their whole row in bold
                    own = row["lastfm"]
        crown = re.search(r"Crown (claimed|stolen) by (.+?)(?: with `[\d.,]+` plays?)?!\s*(?:\n|$)", text)
        if crown:
            before = re.search(r"Previous owner: (.+?) with `[\d.,]+` plays?", text)
            event = {"type": crown[1], "by": clean(crown[2]), "from": clean(before[1]) if before else None}
            # Display names change, so keep the Last.fm names too when only one row matches.
            for key in ("by", "from"):
                found = {row["lastfm"] for row in rows if event[key] and row["display_name"] == event[key]}
                event[f"{key}_lastfm"] = found.pop() if len(found) == 1 else None
        return {"scope": kind[1].lower() if kind else scope, "subject": subject, "artist": artist,
                "rows": rows, "crown_event": event, "_own": own}


def parse_jumble(m, lines):
    text = "\n".join(lines)
    game = re.search(r"^(?:\*\*)?(Pixel )?Jumble - Guess the ", text, re.M)
    if not game:
        return None
    scramble = re.search(r"^### `(.+)`$", text, re.M)
    answer = re.search(r"^It was (?:\*\*(.+?)\*\*|`(.+?)`)", text, re.M)
    return {
        "scramble": scramble[1].strip() if scramble else None,
        "mode": "pixel" if game[1] else "artist",
        "hints": [clean(line[2:].replace("**", "")) for line in lines if line.startswith("- ")],
        "answer": clean(answer[1] or answer[2]) if answer else None,
        "winner": None,
    }


def parse_win(lines):
    """A solved jumble's answer comes in a message of its own."""
    for line in lines:
        win = re.match(r"\*\*(.+)\*\* got it! It was `(.+?)`(?: by (.+))?", line)
        if win:
            return {"answer": clean(win[2]), "winner": clean(win[1])}
        nobody = re.match(r"Nobody guessed it right\. It was `(.+?)`", line)
        if nobody:
            return {"answer": clean(nobody[1]), "winner": None}


def family(command):
    return next((k for k, names in FAMILY.items() if command in names), "other")


def guessed(text, answer):
    """Whether a message is the answer. .fmbot forgives small typos."""
    a, b = plain(text), plain(answer)
    return a == b or SequenceMatcher(None, a, b).ratio() >= 0.8


def plain(text):
    return re.sub(r"\W", "", text or "").casefold()


def requester(m, kind, rec, commands, by_id, now):
    """(who asked, how we know, the command they typed). Claims the command, so only one reply gets it."""
    if m["interaction"]:
        return m["interaction"]["user_id"], "interaction", None
    source = by_id.get(m["reply_to"])
    if m["reply_to"]:
        who = m["reply_to_author"] or (source or {}).get("author_id")
        if who and who != FMBOT and not (source or {}).get("is_bot"):
            for c in commands:
                c["claimed"] |= c["id"] == m["reply_to"]
            return who, "reply", COMMAND.match((source or {}).get("content", ""))
        return None, None, None
    near = [c for c in commands if not c["claimed"] and now - c["at"] <= NEARBY and c["family"] == kind]
    if kind == "wk" and len({c["author_id"] for c in near}) > 1:  # keep whoever typed this artist or song
        near = [c for c in near if plain(c["match"][2]) and plain(c["match"][2]) in plain(rec["subject"] + rec["artist"])]
    if len({c["author_id"] for c in near}) != 1:
        return None, None, None
    near[-1]["claimed"] = True
    return near[-1]["author_id"], "nearby", near[-1]["match"]


def without(records, votes, optout):
    """Leave opted-out people out, including from replies to others when we can tell which account is theirs."""
    owners = defaultdict(Counter)
    for who, found in votes.items():
        for name, c in found.items():
            owners[name][who] += sum(c.values())
    hidden = {name for name, c in owners.items() if c.most_common(1)[0][0] in optout}
    kept = []
    for r in records:
        if r["requester_id"] in optout or r.get("lastfm") in hidden:
            continue
        if r["kind"] == "wk":
            gone = {row["display_name"] for row in r["rows"] if row["lastfm"] in hidden}
            r["rows"] = [row for row in r["rows"] if row["lastfm"] not in hidden]
            event = r["crown_event"]
            if event and {event["by"], event["from"]} & gone:
                r["crown_event"] = None
        kept.append(r)
    return kept


def parse(optout):
    replies = {}
    with FETCHED.open(encoding="utf-8") as f:
        for line in f:
            m = json.loads(line)
            if "missing" not in m:
                replies[m["id"]] = m

    races = []  # games where more than one person typed the answer
    records, votes = [], defaultdict(lambda: defaultdict(Counter))
    for cid, rows in exported():
        by_id = {r["id"]: r for r in rows}
        commands, said, game, game_at = [], [], None, 0
        for r in rows:
            now = datetime.fromisoformat(r["timestamp"]).timestamp()
            if r["author_id"] != FMBOT:
                if not r["is_bot"]:
                    said = [*said[-30:], r]
                    match = COMMAND.match(r["content"])
                    if match:
                        commands = [*commands[-10:], {"id": r["id"], "author_id": r["author_id"], "at": now, "match": match,
                                                      "family": family(match[1].lower()), "claimed": False}]
                continue
            m = replies.get(r["id"])
            if not m:
                continue
            lines = lines_of(m)
            for kind, parser in (("np", parse_np), ("wk", parse_wk), ("jumble", parse_jumble)):
                rec = parser(m, lines)
                if rec:
                    break
            else:
                kind, rec = "other", {}
            own, other = rec.pop("_own", None), rec.pop("_other", False)

            win = parse_win(lines)
            if win:
                # Whoever typed the answer since the game began is the winner. Names change, ids don't.
                start = max(now - GUESS, game_at)
                tries = [s for s in said if win["winner"] and guessed(s["content"], win["answer"])
                         and datetime.fromisoformat(s["timestamp"]).timestamp() >= start]
                exact = [s for s in tries if plain(s["content"]) == plain(win["answer"])]
                typed = list(dict.fromkeys(s["author_id"] for s in exact or tries))
                who = typed[0] if len(typed) == 1 else None
                if who in optout:
                    game = None
                    continue
                if game and not game["answer"]:
                    game.update(win, winner_id=who)
                    if len(typed) > 1:
                        races.append((game, typed))
                    continue
                if game and game["answer"] == win["answer"]:  # "Nobody guessed it right" repeats a game that ran out
                    continue
                kind, rec = "jumble", {"scramble": None, "mode": None, "hints": [], **win, "winner_id": who}

            who, how, command = requester(m, kind, rec, commands, by_id, now) if not win else (None, None, None)
            row = {"id": m["id"], "channel_id": cid, "timestamp": m["timestamp"], "kind": kind,
                   "requester_id": who, "requester_from": how, **rec}
            if kind == "jumble" and not win:
                row["winner_id"] = None
                game, game_at = row, now
            records.append(row)

            # `.np @someone` shows someone else's account, so commands with anything after them don't count.
            # A slash command's options can't be seen, but .fmbot then says "requested by".
            if who and kind == "np" and rec["lastfm"] and not other and not (command and command[2].strip()):
                votes[who][rec["lastfm"]]["np"] += 1
            if who and own:
                votes[who][own]["wk"] += 1

    # Give a race to the one who won other games under that name on the same day, if only one of them did.
    known = {(r["winner"], r["timestamp"][:10], r["winner_id"]) for r in records if r.get("winner_id")}
    for r, typed in races:
        fits = [who for who in typed if (r["winner"], r["timestamp"][:10], who) in known]
        r["winner_id"] = fits[0] if len(fits) == 1 else None
    records = [r for r in records if r.get("winner_id") not in optout]

    if optout:
        records = without(records, votes, optout)
        votes = {who: found for who, found in votes.items() if who not in optout}
    records.sort(key=lambda r: int(r["id"]))
    PARSED.write_text("".join(json.dumps(r, ensure_ascii=False) + "\n" for r in records), encoding="utf-8")
    names = {who: sorted(({"lastfm": n, "count": sum(c.values()), "np": c["np"], "wk": c["wk"]} for n, c in found.items()),
                         key=lambda n: -n["count"])
             for who, found in votes.items()}
    NAMES.write_text(json.dumps(names, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"Parsed {len(records)}: " + ", ".join(f"{n} {k}" for k, n in Counter(r["kind"] for r in records).most_common()))
    print(f"People with a likely Last.fm name: {len(names)}")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--parse-only", action="store_true", help="don't fetch, only parse what's saved")
    args = ap.parse_args()
    optout = load_optout()
    if not OPTOUT.exists():
        print("! No optout.txt: nobody is being left out.")
    if not args.parse_only:
        token, _ = load_config()
        fetch(Discord(token), optout)
    parse(optout)


if __name__ == "__main__":
    main()
