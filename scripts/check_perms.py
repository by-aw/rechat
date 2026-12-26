"""Step 1 check: is the bot set up correctly, and can it actually read messages?

Read-only. Sends nothing, and prints no message content (only counts).

  python scripts/check_perms.py
"""
from discord_api import (
    FLAG_MESSAGE_CONTENT, FLAG_MESSAGE_CONTENT_LIMITED, READ_MESSAGE_HISTORY,
    SEND_MESSAGES, TEXT_CHANNEL_TYPES, THREAD_PARENT_TYPES, VIEW_CHANNEL,
    Discord, compute_permissions, load_config,
)

OK, BAD, WARN = "✅", "❌", "⚠️ "


def main():
    token, guild_id = load_config()
    d = Discord(token)
    problems = 0

    # 1. Token / identity
    _, me = d.get("/users/@me")
    print(f"{OK} Token works. Bot user: {me['username']} (id {me['id']})")

    # 2. Message Content intent (application flags)
    _, app = d.get("/applications/@me")
    flags = int(app.get("flags", 0))
    if flags & (FLAG_MESSAGE_CONTENT | FLAG_MESSAGE_CONTENT_LIMITED):
        print(f"{OK} Message Content intent is ON for app '{app['name']}'")
    else:
        problems += 1
        print(f"{BAD} Message Content intent is OFF. Portal > Bot > Privileged Gateway Intents.")

    # 3. Guild membership
    status, guild = d.get(f"/guilds/{guild_id}")
    if status != 200:
        raise SystemExit(f"{BAD} Bot is not in guild {guild_id} (HTTP {status}). "
                         "Have an admin open the invite URL, or check DISCORD_GUILD_ID.")
    print(f"{OK} Bot is a member of '{guild['name']}'")

    _, member = d.get(f"/guilds/{guild_id}/members/{me['id']}")
    _, roles = d.get(f"/guilds/{guild_id}/roles")
    roles_by_id = {r["id"]: r for r in roles}
    _, channels = d.get(f"/guilds/{guild_id}/channels")

    # 4. Per-channel permissions + a live read of the latest 5 messages
    print("\nChannel                          view  history  send*  live read (last 5 msgs)")
    send_granted = 0
    readable = 0
    content_seen = 0
    msgs_seen = 0
    for ch in sorted(channels, key=lambda c: (c.get("position", 0), c["name"])):
        kind = TEXT_CHANNEL_TYPES.get(ch["type"]) or THREAD_PARENT_TYPES.get(ch["type"])
        if not kind:
            continue
        p = compute_permissions(guild_id, member, roles_by_id, ch)
        v, h, s = (bool(p & b) for b in (VIEW_CHANNEL, READ_MESSAGE_HISTORY, SEND_MESSAGES))
        name = f"#{ch['name']}" + ("" if kind == "text" else f" [{kind}]")
        live = "-"
        if v and h and ch["type"] in TEXT_CHANNEL_TYPES:
            status, msgs = d.get(f"/channels/{ch['id']}/messages", params={"limit": 5})
            if status == 200:
                readable += 1
                human = [m for m in msgs if not m["author"].get("bot")]
                with_text = sum(1 for m in human if m.get("content"))
                msgs_seen += len(human)
                content_seen += with_text
                live = f"ok, {with_text}/{len(human)} human msgs have text"
            else:
                live = f"HTTP {status}"
        elif v and h:
            live = "forum threads (not sampled)"
        mark = lambda b: OK if b else BAD
        send_granted += s
        smark = WARN.strip() if s else "no"
        print(f"{name[:32]:<32} {mark(v)}   {mark(h)}      {smark:<4}  {live}")

    # 5. Verdict
    print()
    print(f"Readable text channels: {readable}")
    if msgs_seen and content_seen == 0:
        problems += 1
        print(f"{BAD} Messages came back with empty content: the Message Content intent "
              "isn't taking effect (toggle it on and save in the portal).")
    elif msgs_seen:
        print(f"{OK} Message content is visible ({content_seen}/{msgs_seen} sampled human messages have text)")
    else:
        print(f"{WARN}No human messages sampled; can't confirm content visibility yet.")
    if send_granted:
        print(f"{WARN}*Send Messages is granted in {send_granted} channel(s). The exporter never "
              "sends, but the read-only invite (permissions=66560) is safer.")
    if readable == 0:
        problems += 1
        print(f"{BAD} The bot can't read any channel. Check its role / channel overwrites.")
    print("\nAll good." if problems == 0 else f"\n{problems} problem(s) to fix.")
    raise SystemExit(1 if problems else 0)


if __name__ == "__main__":
    main()
