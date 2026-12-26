"""Fetch the posts behind the clockboard: current clocks, who gave them, and attachments.

Read-only: only HTTP GETs through discord_api.Discord. Run export.py first.

  python scripts/clocks.py             # fetch posts not fetched yet (resumable)
  python scripts/clocks.py --refresh   # fetch them all again: new counts, fresh picture links

Output (gitignored): data/clocks.jsonl, one clocked post per line:
  id, channel_id, author_id, is_bot, timestamp, content, reply_to, attachments, embeds,
  board_count    the count the clockboard showed when it was exported
  clocks         how many clocks the post has now
  clocked_by     ids of the people who gave them
  missing        "deleted", or "no access" when the bot can't read its channel;
                 only id, channel_id and board_count are then set

Discord's picture links expire, so download pictures soon after a --refresh.
People in optout.txt are left out, both as authors and as clock givers.
"""
import argparse
import json
import re
from pathlib import Path
from urllib.parse import quote

from discord_api import Discord, load_config
from export import OPTOUT, RAW, load_optout

OUT = RAW.parent / "clocks.jsonl"
CLOCK = "⏰"
POST = re.compile(r"\*\*\s*(\d+)\s*\|\*\*.*?channels/\d+/(\d+)/(\d+)", re.S)


def board_posts():
    """post id -> (channel id, count), from the exported clockboard."""
    channels = json.loads((RAW / "channels.json").read_text())
    board = next(i for i, c in channels.items() if c["name"] == "clockboard")
    hidden = {i for i, c in channels.items() if "mod-actions" in (c["name"], c["parent"])}
    posts = {}
    for line in (RAW / f"{board}.jsonl").open(encoding="utf-8"):
        found = POST.search(json.loads(line)["content"])
        if found and found[2] not in hidden:
            posts[found[3]] = (found[2], int(found[1]))
    return posts


def clockers(d, channel, post):
    """Everyone who reacted with a clock, 100 at a time."""
    ids, after = [], None
    while True:
        params = {"limit": 100, **({"after": after} if after else {})}
        status, users = d.get(f"/channels/{channel}/messages/{post}/reactions/{quote(CLOCK)}", params=params)
        if status != 200 or not users:
            return ids
        ids += [u["id"] for u in users if not u.get("bot")]
        if len(users) < 100:
            return ids
        after = users[-1]["id"]


def fetch(d, post, channel, count, optout):
    row = {"id": post, "channel_id": channel, "board_count": count}
    status, m = d.get(f"/channels/{channel}/messages/{post}")
    if status in (403, 404):
        return {**row, "missing": "no access" if status == 403 else "deleted"}
    if status != 200:
        raise RuntimeError(f"HTTP {status} on post {post}")
    if m["author"]["id"] in optout:
        return None
    clocks = next((r["count"] for r in m.get("reactions", []) if r["emoji"]["name"] == CLOCK), 0)
    return {
        **row,
        "author_id": m["author"]["id"],
        "is_bot": bool(m["author"].get("bot") or m.get("webhook_id")),
        "timestamp": m["timestamp"],
        "content": m.get("content", ""),
        "reply_to": (m.get("message_reference") or {}).get("message_id") if m.get("type") == 19 else None,
        "attachments": [{k: a.get(k) for k in ("id", "filename", "content_type", "size", "width", "height", "url")}
                        for a in m.get("attachments", [])],
        "embeds": [{k: e.get(k) for k in ("type", "url", "title", "description")} for e in m.get("embeds", [])],
        "clocks": clocks,
        "clocked_by": [i for i in clockers(d, channel, post) if i not in optout] if clocks else [],
    }


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--refresh", action="store_true", help="fetch every post again")
    args = ap.parse_args()

    token, _ = load_config()
    d, optout = Discord(token), load_optout()
    if not OPTOUT.exists():
        print("! No optout.txt: nobody is being left out.")
    posts = board_posts()
    done = set()
    if OUT.exists() and not args.refresh:
        done = {json.loads(line)["id"] for line in OUT.open(encoding="utf-8")}
    todo = [p for p in posts if p not in done]
    print(f"Clocked posts: {len(posts)}, to fetch: {len(todo)}", flush=True)

    # A refresh only replaces the old file once it has everything.
    target = OUT.with_suffix(".part") if args.refresh else OUT
    with target.open("w" if args.refresh else "a", encoding="utf-8") as f:
        for n, post in enumerate(todo, 1):
            row = fetch(d, post, *posts[post], optout)
            if row:
                f.write(json.dumps(row, ensure_ascii=False) + "\n")
                f.flush()
            if n % 50 == 0:
                print(f"  {n}/{len(todo)}", flush=True)
    if args.refresh:
        target.replace(OUT)
    print("Done.")


if __name__ == "__main__":
    main()
