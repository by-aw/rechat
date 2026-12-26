"""Download the avatar of every current member we know of.

Read-only: only HTTP GETs through discord_api.Discord. Run export.py first.

  python scripts/avatars.py                               # fetch everyone's current avatar again
  python scripts/avatars.py --only data/nib_optin.txt     # only the people in that list

The bot can't list the server's members (that needs the Server Members intent), so
this looks up each person who posted, was mentioned or gave a clock in the saved data.
Someone who never did any of those is missed. People who left are skipped.

Output (gitignored):
  data/avatars/<username>.png  the avatar shown in the server, up to 1024px
  data/avatars/<username>.gif  the moving version too, if theirs is animated
  data/avatars.json            user id -> name, username, source, animated, file
                               source is "server", "profile" or "default"
A dot at the start of a username is dropped from the file name, or the file would be hidden.
People in optout.txt are left out.
"""
import argparse
import json
from pathlib import Path

import requests

from discord_api import Discord, load_config
from export import OPTOUT, RAW, load_optout

DATA = RAW.parent
OUT = DATA / "avatars"
CDN = "https://cdn.discordapp.com"


def known_ids():
    """Everyone who posted, was mentioned or gave a clock. Webhooks fail the member lookup."""
    ids = set(json.loads((RAW / "names.json").read_text()))
    for path in RAW.glob("[0-9]*.jsonl"):
        for line in path.open(encoding="utf-8"):
            m = json.loads(line)
            ids.add(m["author_id"])
            ids.update(m["mention_ids"])
    clocks = DATA / "clocks.jsonl"
    if clocks.exists():
        for line in clocks.open(encoding="utf-8"):
            ids.update(json.loads(line).get("clocked_by", []))
    return ids


def load_ids(path):
    """User ids from a file, one per line. Anything after a # is a comment."""
    ids = {line.split("#", 1)[0].strip() for line in path.read_text(encoding="utf-8").splitlines()} - {""}
    if bad := [i for i in ids if not i.isdigit()]:
        raise SystemExit(f"{path}: not numeric user ids: {', '.join(bad)}")
    return ids


def avatar(guild, member):
    """(source, animated, url without extension) of the avatar the server shows."""
    user = member["user"]
    if h := member.get("avatar"):
        return "server", h.startswith("a_"), f"{CDN}/guilds/{guild}/users/{user['id']}/avatars/{h}"
    if h := user.get("avatar"):
        return "profile", h.startswith("a_"), f"{CDN}/avatars/{user['id']}/{h}"
    old = user.get("discriminator", "0")
    n = int(old) % 5 if old != "0" else (int(user["id"]) >> 22) % 6
    return "default", False, f"{CDN}/embed/avatars/{n}"


def file_stem(uid, username, taken):
    """The username, minus any leading dots. Adds the id if someone else has that name."""
    stem = username.lstrip(".") or uid
    return f"{stem}-{uid}" if stem in taken else stem


def download(url, path):
    r = requests.get(url, timeout=30)  # public CDN: the bot's token isn't sent
    r.raise_for_status()
    path.write_bytes(r.content)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--only", type=Path, metavar="FILE", help="only fetch the user ids in this file")
    args = ap.parse_args()

    token, guild = load_config()
    d, optout = Discord(token), load_optout()
    if not OPTOUT.exists():
        print("! No optout.txt: nobody is being left out.")
    OUT.mkdir(parents=True, exist_ok=True)

    wanted = load_ids(args.only) if args.only else known_ids()
    ids = sorted(wanted - optout, key=int)
    print(f"Ids to look up: {len(ids)}", flush=True)
    index_path = DATA / "avatars.json"
    old = json.loads(index_path.read_text()) if index_path.exists() else {}
    index, files, gone, bots, failed = {}, set(), 0, 0, []
    for uid in ids:
        status, member = d.get(f"/guilds/{guild}/members/{uid}")
        if status == 404:
            gone += 1
            continue
        if status != 200:
            failed.append(f"{uid} (HTTP {status})")
            continue
        user = member["user"]
        if user.get("bot"):
            bots += 1
            continue
        source, animated, url = avatar(guild, member)
        stem = file_stem(uid, user["username"], files)
        try:
            download(f"{url}.png" + ("" if source == "default" else "?size=1024"), OUT / f"{stem}.png")
            if animated:
                download(f"{url}.gif?size=1024", OUT / f"{stem}.gif")
        except requests.RequestException as e:
            failed.append(f"{uid} ({type(e).__name__})")
            continue
        files.add(stem)
        index[uid] = {
            "name": member.get("nick") or user.get("global_name") or user["username"],
            "username": user["username"],
            "source": source,
            "animated": animated,
            "file": f"avatars/{stem}.png",
        }
    # Someone who changed their username would otherwise leave their old file behind.
    current = {v["file"] for v in index.values()}
    for uid in index.keys() & old.keys():
        if old[uid]["file"] not in current:
            for ext in (".png", ".gif"):
                (DATA / old[uid]["file"]).with_suffix(ext).unlink(missing_ok=True)
    index_path.write_text(json.dumps(index, ensure_ascii=False, indent=1))
    print(f"Saved: {len(index)}. Not in the server: {gone}. Bots skipped: {bots}.")
    print(f"Failed: {', '.join(failed) or 'none'}")


if __name__ == "__main__":
    main()
