"""Work out which artist each member carried: one that at least half of atelier's plays are theirs for.

  python scripts/carried.py              # fetch everyone's top artists, then compare them
  python scripts/carried.py --offline    # compare the saved ones again
  python scripts/carried.py --min 200    # only artists the member played at least this often (100 by default)

Of the artists a member carried, it picks the one they played the most. The biggest share would nearly always be someone
only one other member has ever played. At least 3 members have to have played it.

Run fmbot.py first for the names members go by in the server, and lastfm.py: anyone it couldn't read is left out, such as people who hide their listening on Last.fm. Their top
artists are still public, but they likely don't want them shown.

Uses the same accounts as lastfm.py. "Atelier's plays" are the plays of those accounts over the last 12 months, so run
it in December or early January.

Output (gitignored):
  data/lastfm_artists.json    everyone's artists and plays, as fetched
  data/carried.json           the best artists for each member, best first
"""
import argparse
import json
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor

from lastfm import NAMES, OUT as HOURS, WORKERS, LastfmError, accounts, get, load_key

ARTISTS = NAMES.parent / "lastfm_artists.json"
OUT = NAMES.parent / "carried.json"
FMBOT = NAMES.parent / "fmbot.jsonl"
KEEP = 5  # how many artists to save for each member
HALF = 0.5
LISTENERS = 3


def display_names():
    """What each Last.fm account's owner was last called in the server, from .fmbot's replies."""
    names = {}
    for line in FMBOT.read_text().splitlines() if FMBOT.exists() else []:
        d = json.loads(line)
        for row in [d] if d["kind"] == "np" else d.get("rows") or []:
            if row.get("lastfm") and row.get("display_name"):
                names[row["lastfm"].lower()] = row["display_name"]
    return names


def fetch(key, user):
    plays, page, pages = {}, 1, 1
    while page <= pages:
        d = get(key, "user.getTopArtists", "topartists", user=user, period="12month", limit=1000, page=page)
        pages = int(d["@attr"]["totalPages"])
        rows = d.get("artist", [])
        for a in rows if isinstance(rows, list) else [rows]:
            plays[a["name"]] = plays.get(a["name"], 0) + int(a["playcount"])
        page += 1
    return plays


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--offline", action="store_true")
    p.add_argument("--min", type=int, default=100)
    args = p.parse_args()

    readable = {m["lastfm"] for m in json.loads(HOURS.read_text())["members"] if "error" not in m}
    people = [person for person in accounts() if person[1] in readable]
    if not args.offline:
        key = load_key()

        def one(person):
            try:
                return person[1], fetch(key, person[1])
            except LastfmError as e:
                print(f"{person[1]}: {e}")
                return person[1], {}

        with ThreadPoolExecutor(WORKERS) as ex:
            ARTISTS.write_text(json.dumps(dict(ex.map(one, people)), ensure_ascii=False))
    saved = json.loads(ARTISTS.read_text())

    # The same artist can be spelled in different cases.
    by_artist, spelling = defaultdict(dict), {}
    for _, name in people:
        for artist, plays in saved.get(name, {}).items():
            k = artist.casefold()
            by_artist[k][name] = by_artist[k].get(name, 0) + plays
            if plays > spelling.get(k, ("", 0))[1]:
                spelling[k] = (artist, plays)

    names = display_names()
    result = []
    for uid, name in people:
        best = []
        for k, plays in by_artist.items():
            total = sum(plays.values())
            if plays.get(name, 0) < args.min or plays[name] < HALF * total or len(plays) < LISTENERS:
                continue
            others = sorted(((n, c) for n, c in plays.items() if n != name), key=lambda x: -x[1])
            best.append({"artist": spelling[k][0], "share": round(plays[name] / total, 4),
                         "plays": plays[name], "listeners": len(plays), "others": [{"name": names.get(n.lower(), n), "plays": c} for n, c in others[:3]]})
        best.sort(key=lambda a: -a["plays"])
        result.append({"discord_id": uid, "lastfm": name, "name": names.get(name.lower(), name), "artists": best[:KEEP]})
    OUT.write_text(json.dumps(result, indent=1, ensure_ascii=False))

    for r in sorted(result, key=lambda r: -(r["artists"][0]["share"] if r["artists"] else 0)):
        a = r["artists"][0] if r["artists"] else None
        print(f"{r['lastfm']:<22}", f"{a['share']:>4.0%}  {a['artist'][:34]:<34} {a['plays']:>5} plays, {a['listeners']:>2} listeners, next {a['others'][0]['plays']}"
              if a else "nothing")


if __name__ == "__main__":
    main()
