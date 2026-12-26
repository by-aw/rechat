"""Step 2: export every readable text channel (and its threads) to JSONL.

Read-only: only HTTP GETs through discord_api.Discord, which has no write methods.

  python scripts/export.py                 # export / resume
  python scripts/export.py --exclude mod-actions --exclude clockboard

Output (all gitignored):
  data/raw/<channel_or_thread_id>.jsonl   one message per line, oldest first
  data/raw/channels.json                  id -> name / parent / kind
  data/raw/names.json                     author id -> display names (for scrubbing in step 3)

Resumable: each file's last line gives the newest exported message id, and the
next run continues after it. Interrupt it any time with Ctrl-C.

Opt-out: user ids in optout.txt (one per line, # comments allowed) are skipped
entirely. Their messages are never written to disk.
"""
import argparse
import json
import os
from collections import defaultdict
from pathlib import Path

from discord_api import (
    READ_MESSAGE_HISTORY, TEXT_CHANNEL_TYPES, THREAD_PARENT_TYPES, VIEW_CHANNEL,
    Discord, compute_permissions, load_config,
)

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / "data" / "raw"
OPTOUT = ROOT / "optout.txt"
THREAD_TYPES = {10, 11, 12}  # announcement thread, public thread, private thread


def load_optout():
    if not OPTOUT.exists():
        return set()
    ids = set()
    for line in OPTOUT.read_text().splitlines():
        line = line.split("#", 1)[0].strip()
        if line:
            if not line.isdigit():
                raise SystemExit(f"optout.txt: '{line}' is not a numeric user id")
            ids.add(line)
    return ids


def last_exported_id(path: Path):
    """Newest id already in the file; repairs a half-written last line."""
    if not path.exists() or path.stat().st_size == 0:
        return None, 0
    lines = path.read_bytes().splitlines(keepends=True)
    while lines:
        try:
            last = json.loads(lines[-1])
            return last["id"], len(lines)
        except (json.JSONDecodeError, KeyError):
            lines.pop()  # interrupted mid-write: drop the partial line
            path.write_bytes(b"".join(lines))
    return None, 0


def record(m, channel_name, thread_name):
    author = m["author"]
    ref = m.get("message_reference") or {}
    return {
        "id": m["id"],
        "channel": channel_name,
        "thread": thread_name,
        "author_id": author["id"],
        "is_bot": bool(author.get("bot") or m.get("webhook_id")),
        "timestamp": m["timestamp"],
        "content": m.get("content", ""),
        "reply_to": ref.get("message_id") if m.get("type") == 19 else None,
        # extras used by step 3's cleaning:
        "type": m.get("type", 0),
        "n_attachments": len(m.get("attachments", [])),
        # For a later image dataset. Discord CDN urls expire; re-fetch the message to refresh them.
        "attachments": [
            {k: a.get(k) for k in ("id", "filename", "content_type", "size", "width", "height", "url")}
            for a in m.get("attachments", [])
        ],
        "n_embeds": len(m.get("embeds", [])),
        "mention_ids": [u["id"] for u in m.get("mentions", [])],
    }


def export_one(d, cid, channel_name, thread_name, optout, names):
    """Page forward (oldest -> newest) from the last exported id."""
    path = RAW / f"{cid}.jsonl"
    after, count = last_exported_id(path)
    after = after or "0"
    skipped = 0
    with path.open("a", encoding="utf-8") as f:
        while True:
            status, page = d.get(f"/channels/{cid}/messages", params={"after": after, "limit": 100})
            if status != 200:
                print(f"    ! HTTP {status} on {channel_name}/{thread_name or ''}; skipping")
                break
            if not page:
                break
            page.sort(key=lambda m: int(m["id"]))
            for m in page:
                a = m["author"]
                if a["id"] in optout:
                    skipped += 1
                    continue
                if not (a.get("bot") or m.get("webhook_id")):
                    names[a["id"]] |= {n for n in (a.get("username"), a.get("global_name")) if n}
                # Mentioned users' names are collected (opted-out users included) only
                # so step 3 can scrub them out of other people's messages.
                for u in m.get("mentions", []):
                    names[u["id"]] |= {n for n in (u.get("username"), u.get("global_name")) if n}
                f.write(json.dumps(record(m, channel_name, thread_name), ensure_ascii=False) + "\n")
                count += 1
            f.flush()
            os.fsync(f.fileno())
            after = page[-1]["id"]
            if len(page) < 100:
                break
    return count, skipped


def list_threads(d, guild_id, parent_ids):
    """Active threads in the guild plus archived public threads of each readable parent."""
    threads = {}
    _, active = d.get(f"/guilds/{guild_id}/threads/active")
    for t in (active or {}).get("threads", []):
        if t["parent_id"] in parent_ids and t["type"] in THREAD_TYPES:
            threads[t["id"]] = t
    for pid in parent_ids:
        before = None
        while True:
            params = {"limit": 100}
            if before:
                params["before"] = before
            status, res = d.get(f"/channels/{pid}/threads/archived/public", params=params)
            if status != 200 or not res:
                break
            for t in res.get("threads", []):
                threads[t["id"]] = t
            if not res.get("has_more") or not res.get("threads"):
                break
            before = res["threads"][-1]["thread_metadata"]["archive_timestamp"]
    return threads


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--exclude", action="append", default=[], help="channel name to skip (repeatable)")
    args = ap.parse_args()

    token, guild_id = load_config()
    d = Discord(token)
    optout = load_optout()
    RAW.mkdir(parents=True, exist_ok=True)

    _, me = d.get("/users/@me")
    _, member = d.get(f"/guilds/{guild_id}/members/{me['id']}")
    _, roles = d.get(f"/guilds/{guild_id}/roles")
    roles_by_id = {r["id"]: r for r in roles}
    _, channels = d.get(f"/guilds/{guild_id}/channels")

    names_path = RAW / "names.json"
    names = defaultdict(set)
    if names_path.exists():
        for k, v in json.loads(names_path.read_text()).items():
            names[k] |= set(v)
    manifest = {}

    need = VIEW_CHANNEL | READ_MESSAGE_HISTORY
    readable = [
        c for c in channels
        if (c["type"] in TEXT_CHANNEL_TYPES or c["type"] in THREAD_PARENT_TYPES)
        and c["name"] not in args.exclude
        and compute_permissions(guild_id, member, roles_by_id, c) & need == need
    ]
    by_id = {c["id"]: c for c in readable}
    print(f"Opt-out list: {len(optout)} user(s). Readable channels: {len(readable)}"
          + (f" (excluded: {', '.join(args.exclude)})" if args.exclude else ""))

    per_channel = defaultdict(int)
    skipped_total = 0
    try:
        for c in sorted(readable, key=lambda c: c.get("position", 0)):
            if c["type"] in TEXT_CHANNEL_TYPES:  # forums/media have no messages of their own
                manifest[c["id"]] = {"name": c["name"], "parent": None, "kind": TEXT_CHANNEL_TYPES[c["type"]]}
                n, s = export_one(d, c["id"], c["name"], None, optout, names)
                per_channel[c["name"]] += n
                skipped_total += s
                print(f"  #{c['name']}: {n}")

        threads = list_threads(d, guild_id, set(by_id))
        print(f"Threads found: {len(threads)}")
        for t in threads.values():
            parent = by_id[t["parent_id"]]["name"]
            manifest[t["id"]] = {"name": t["name"], "parent": parent, "kind": "thread"}
            n, s = export_one(d, t["id"], parent, t["name"], optout, names)
            per_channel[parent] += n
            skipped_total += s
    except KeyboardInterrupt:
        print("\nInterrupted: progress is saved, rerun to resume.")
    finally:
        names_path.write_text(json.dumps({k: sorted(v) for k, v in names.items()}, ensure_ascii=False, indent=0))
        old = json.loads((RAW / "channels.json").read_text()) if (RAW / "channels.json").exists() else {}
        (RAW / "channels.json").write_text(json.dumps({**old, **manifest}, ensure_ascii=False, indent=1))

    print("\nMessages per channel (incl. threads):")
    for name, n in sorted(per_channel.items(), key=lambda kv: -kv[1]):
        print(f"  #{name:<24} {n:>8}")
    print(f"  {'TOTAL':<25} {sum(per_channel.values()):>8}")
    print(f"Skipped this run from opted-out users: {skipped_total}")


if __name__ == "__main__":
    main()
