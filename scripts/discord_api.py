"""Minimal Discord REST client (bot token only) with rate-limit handling.

Shared by check_perms.py and, later, export.py.
"""
import os
import sys
import time

import requests
from dotenv import load_dotenv

API = "https://discord.com/api/v10"

# Permission bits
ADMINISTRATOR = 1 << 3
VIEW_CHANNEL = 1 << 10
SEND_MESSAGES = 1 << 11
READ_MESSAGE_HISTORY = 1 << 16
ALL_PERMS = (1 << 53) - 1

# Application flags
FLAG_MESSAGE_CONTENT = 1 << 18          # verified apps (100+ servers)
FLAG_MESSAGE_CONTENT_LIMITED = 1 << 19  # unverified apps: the portal toggle

TEXT_CHANNEL_TYPES = {0: "text", 5: "announcement"}
THREAD_PARENT_TYPES = {15: "forum", 16: "media"}


def load_config():
    load_dotenv()
    token = (os.getenv("DISCORD_BOT_TOKEN") or "").strip()
    guild = (os.getenv("DISCORD_GUILD_ID") or "").strip()
    missing = [n for n, v in (("DISCORD_BOT_TOKEN", token), ("DISCORD_GUILD_ID", guild)) if not v]
    if missing:
        sys.exit(f"Missing in .env: {', '.join(missing)}")
    return token, guild


class Discord:
    def __init__(self, token: str):
        self.s = requests.Session()
        self.s.headers.update({
            "Authorization": f"Bot {token}",
            "User-Agent": "DiscordBot (local-voice-model, 0.1)",
        })

    def get(self, path: str, params=None, allow=(200,)):
        """GET with retry on 429 / 5xx. Returns (status, json_or_None)."""
        for attempt in range(8):
            r = self.s.get(API + path, params=params, timeout=30)
            if r.status_code == 429:
                wait = float(r.json().get("retry_after", 1.0)) + 0.25
                time.sleep(wait)
                continue
            if r.status_code >= 500:
                time.sleep(min(2 ** attempt, 30))
                continue
            # Proactively respect the bucket so long exports never hit 429s.
            if r.headers.get("X-RateLimit-Remaining") == "0":
                time.sleep(float(r.headers.get("X-RateLimit-Reset-After", 1.0)))
            if r.status_code == 401:
                sys.exit("401 Unauthorized: the bot token in .env is wrong or was reset.")
            if r.status_code in allow:
                return r.status_code, r.json()
            return r.status_code, None
        raise RuntimeError(f"Gave up on {path} after repeated rate limits / server errors")


def compute_permissions(guild_id, member, roles_by_id, channel):
    """Standard Discord permission resolution: base role perms, then channel overwrites."""
    base = int(roles_by_id[guild_id]["permissions"])  # @everyone
    for rid in member["roles"]:
        if rid in roles_by_id:
            base |= int(roles_by_id[rid]["permissions"])
    if base & ADMINISTRATOR:
        return ALL_PERMS

    perms = base
    ows = {o["id"]: o for o in channel.get("permission_overwrites", [])}
    if guild_id in ows:  # @everyone overwrite
        perms &= ~int(ows[guild_id]["deny"])
        perms |= int(ows[guild_id]["allow"])
    allow = deny = 0
    for rid in member["roles"]:
        if rid in ows:
            allow |= int(ows[rid]["allow"])
            deny |= int(ows[rid]["deny"])
    perms = (perms & ~deny) | allow
    uid = member["user"]["id"]
    if uid in ows:
        perms &= ~int(ows[uid]["deny"])
        perms |= int(ows[uid]["allow"])
    return perms
