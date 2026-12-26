"""Estimate how many hours members listened to music this year, from Last.fm.

  python scripts/lastfm.py    # everyone in data/lastfm_names.json, then the total

Needs LASTFM_API_KEY in .env. Only reads public profiles, and only sends Last.fm names to Last.fm.

Hours = plays since Jan 1 (UTC) x the person's average song length, weighted by plays over the last
12 months. Songs Last.fm has no length for are left out of the average, so they count as average ones.
Skipped songs count in full. The 12 months should cover the year, so run it in December or early January.

Output (gitignored): data/lastfm_hours.json, one entry per Last.fm account. The names are guesses until
people confirm them. People in optout.txt are left out.
"""
import json
import os
import statistics
import sys
import time
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone

import requests
from dotenv import load_dotenv

from export import RAW, load_optout

API = "https://ws.audioscrobbler.com/2.0/"
NAMES = RAW.parent / "lastfm_names.json"
OUT = RAW.parent / "lastfm_hours.json"
YEAR = 2026
START = int(datetime(YEAR, 1, 1, tzinfo=timezone.utc).timestamp())
END = int(datetime(YEAR + 1, 1, 1, tzinfo=timezone.utc).timestamp()) - 1
WORKERS = 4  # one request at a time each, to stay gentle on Last.fm


class LastfmError(Exception):
    pass


def get(key, method, root, **params):
    why = ""
    for attempt in range(5):
        try:
            r = requests.get(API, params={**params, "method": method, "api_key": key, "format": "json"}, timeout=30)
            d = r.json()
        except (requests.RequestException, ValueError) as e:
            why = type(e).__name__  # not the message, which has the key in its URL
        else:
            if root in d:
                return d[root]
            why = f"{d.get('error')}: {d.get('message')}"
            if d.get("error") not in (8, 11, 16, 29):  # those four are temporary
                break
        time.sleep(2 ** attempt)
    raise LastfmError(why)


def tracks(page):
    t = page.get("track", [])
    return t if isinstance(t, list) else [t]


def hours(key, user):
    now = min(int(time.time()), END)
    recent = get(key, "user.getRecentTracks", "recenttracks", user=user, limit=1, **{"from": START, "to": now})
    plays = int(recent["@attr"]["total"])
    top, page, pages = [], 1, 1
    while page <= pages:
        d = get(key, "user.getTopTracks", "toptracks", user=user, period="12month", limit=1000, page=page)
        pages = int(d["@attr"]["totalPages"])
        top += [(int(t["playcount"]), int(t.get("duration") or 0)) for t in tracks(d)]
        page += 1
    known = sum(p for p, s in top if s)
    if plays and not known:
        raise LastfmError("no song lengths")
    average = sum(p * s for p, s in top) / known if known else 0
    return {"plays": plays, "average_seconds": round(average, 1), "plays_12_months": sum(p for p, _ in top),
            "known_length": round(known / max(1, sum(p for p, _ in top)), 3), "hours": round(plays * average / 3600, 1)}


def load_key():
    load_dotenv()
    key = (os.getenv("LASTFM_API_KEY") or "").strip()
    if not key:
        sys.exit("Missing in .env: LASTFM_API_KEY")
    return key


def accounts():
    """(Discord id, Last.fm name) of everyone we have a name for, without the people who opted out."""
    optout = load_optout()
    users = {}  # by account, so one shared by two people counts once
    for uid, guesses in json.loads(NAMES.read_text()).items():
        if uid not in optout and guesses:
            users.setdefault(guesses[0]["lastfm"].lower(), (uid, guesses[0]["lastfm"]))
    return list(users.values())


def main():
    key = load_key()

    def one(item):
        uid, name = item
        try:
            return {"discord_id": uid, "lastfm": name, **hours(key, name)}
        except LastfmError as e:
            return {"discord_id": uid, "lastfm": name, "error": str(e)}

    with ThreadPoolExecutor(WORKERS) as ex:
        rows = list(ex.map(one, accounts()))
    rows.sort(key=lambda r: -r.get("hours", -1))
    good = [r for r in rows if "error" not in r]
    result = {"fetched": datetime.now(timezone.utc).isoformat(timespec="seconds"), "year": YEAR,
              "total_hours": round(sum(r["hours"] for r in good)), "members": rows}
    OUT.write_text(json.dumps(result, indent=1, ensure_ascii=False))

    for r in rows:
        print(f"{r['lastfm']:<22}", r.get("error") or
              f"{r['hours']:>8,.1f} h {r['plays']:>7,} plays  {r['average_seconds']:.0f}s avg  {r['known_length']:.0%} known")
    print(f"\n{len(good)} of {len(rows)} accounts, {sum(r['plays'] for r in good):,} plays, {result['total_hours']:,} hours")
    if good:
        h = [r["hours"] for r in good]
        print(f"average {statistics.mean(h):,.0f} h, median {statistics.median(h):,.0f} h")


if __name__ == "__main__":
    main()
