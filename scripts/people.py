"""Work out each member's buddy, pings, longest streak, and the numbers for Nib's roast.

  python scripts/people.py

Run it after export.py. It only reads the saved messages, leaving out bots and #mod-actions.

- Buddy: who a member replies to much more than everyone else does. Whoever they swap the most replies with would be
  one of the same two people for nearly half the server. Both have to have replied to the other at least 20 times.
- Pings: only the @s someone typed. Discord also counts most replies as mentions, and those are left out.
- Streak: the most days in a row with a message. Days are in UTC, as we don't know anyone's time zone.

Only people in data/nib_optin.txt are in it, the same list as for the avatars. Whoever isn't on that list has opted out:
they get no entry, are never named, and their messages aren't counted. The one thing they're used for is that a message
of theirs ends someone's run of messages in a row, or the run would be made up.

Output (gitignored):
  data/people.json    one entry for each opted-in member with 100 messages or more, by Discord ID
"""
import json
import re
from collections import Counter, defaultdict
from datetime import date, timedelta

from export import RAW, ROOT, load_optout

DATA = ROOT / "data"
OUT = DATA / "people.json"
LEAST = 100  # messages
EACH_WAY = 20  # replies between buddies
PINGS = 5
STREAK = 7
MENTION = re.compile(r"<@!?(\d+)>")
MARKUP = re.compile(r"<a?:\w+:\d+>|<[@#][!&]?\d+>|https?://\S+")


def load():
    """Every message by a person, by ID. Only `monologues` may look at the ones by people who opted out."""
    messages = {}
    for path in RAW.glob("*.jsonl"):
        # Not splitlines(), which also breaks at characters inside a message.
        with path.open() as file:
            for d in map(json.loads, file):
                if not d["is_bot"] and d["channel"] != "mod-actions":
                    messages[d["id"]] = d
    return messages


def allowed():
    lines = (DATA / "nib_optin.txt").read_text().splitlines()
    return {line.split("#")[0].strip() for line in lines} - {""} - load_optout()


def longest_streak(days):
    """The longest run of days in a row, as (length, first day). The latest one wins a tie."""
    best, run, start, last = (0, None), 0, None, None
    for day in sorted(map(date.fromisoformat, days)):
        if last and day - last == timedelta(1):
            run += 1
        else:
            run, start = 1, day
        last = day
        if run >= best[0]:
            best = (run, start)
    return best


def monologues(messages):
    """The most messages each person sent in a row, in one channel, before anyone else said something. Commands don't count."""
    best, now = Counter(), {}
    for d in sorted(messages.values(), key=lambda d: int(d["id"])):
        if d["channel"] == "commands":
            continue
        place = d["thread"] or d["channel"]
        who, run = now.get(place, (None, 0))
        now[place] = (d["author_id"], run + 1 if who == d["author_id"] else 1)
        best[d["author_id"]] = max(best[d["author_id"]], now[place][1])
    return best


def main():
    everything, ok = load(), allowed()
    messages = {i: d for i, d in everything.items() if d["author_id"] in ok}
    avatars = json.loads((DATA / "avatars.json").read_text())
    known = json.loads((RAW / "names.json").read_text())
    # Usernames, as nicknames in the server change all the time and are often jokes about someone else.
    call = lambda uid: avatars[uid]["username"] if uid in avatars else known.get(uid, [uid])[0]

    count, replies, pings, pinged = Counter(), defaultdict(Counter), defaultdict(Counter), defaultdict(Counter)
    days, words, crying, questions = defaultdict(Counter), defaultdict(list), Counter(), Counter()
    for d in messages.values():
        a, text = d["author_id"], d["content"] or ""
        count[a] += 1
        days[a][d["timestamp"][:10]] += 1
        to = messages.get(d["reply_to"])
        if to and to["author_id"] != a:
            replies[a][to["author_id"]] += 1
        for uid in set(MENTION.findall(text)) - {a}:
            pings[a][uid] += 1
            pinged[uid][a] += 1
        crying[a] += "😭" in text
        plain = MARKUP.sub("", text).split()
        questions[a] += "?" in MARKUP.sub("", text)
        if plain and d["channel"] != "commands":
            words[a].append(len(plain))

    into = Counter()
    for to in replies.values():
        into.update(to)
    everyone = sum(into.values())
    people = [a for a in count if count[a] >= LEAST]

    def liking(a, b):
        """How many times more of a's replies go to b than of everyone else's do, leaving out b's own."""
        mine = replies[a][b] / sum(replies[a].values())
        rest = (into[b] - replies[a][b]) / (everyone - sum(replies[a].values()) - sum(replies[b].values()))
        return mine / rest if rest else 0

    buddies = {}
    for a in people:
        both = [b for b in replies[a] if b in ok and min(replies[a][b], replies[b][a]) >= EACH_WAY]
        if both:
            buddies[a] = max(both, key=lambda b: liking(a, b))

    row = lambda uid, n: {"id": uid, "name": call(uid), "count": n}
    rows = lambda counts: [row(uid, n) for uid, n in counts.most_common() if uid in ok and n >= PINGS][:3]
    talks = monologues(everything)
    facts = {
        "messages": dict(count),
        "monologue": dict(talks),
        "busiest": {a: max(days[a].values()) for a in people},
        "crying": dict(crying),
        "questions": dict(questions),
        "words": {a: round(sum(words[a]) / len(words[a]), 1) for a in people if words[a]},
    }
    # Where someone is among these members, from 0 to 1, where 1 is the most.
    ranks = {}
    for fact, values in facts.items():
        ordered = sorted(people, key=lambda a: values.get(a, 0))
        ranks[fact] = {a: round(i / max(1, len(people) - 1), 3) for i, a in enumerate(ordered)}

    latest = max(d["timestamp"] for d in messages.values())[:10]
    result = {}
    for a in people:
        b, (run, start) = buddies.get(a), longest_streak(days[a])
        # The wrong answers are who else they talk to the most.
        others = [uid for uid, _ in replies[a].most_common() if uid in ok and uid != b][:3]
        result[a] = {
            "name": call(a),
            "buddy": {
                **row(b, replies[a][b]), "back": replies[b][a], "times": round(liking(a, b), 1),
                "mutual": buddies.get(b) == a, "others": [{"id": uid, "name": call(uid)} for uid in others],
            } if b and len(others) == 3 else None,
            "pings": {"sent": [r | {"back": pinged[a][r["id"]]} for r in rows(pings[a])], "got": rows(pinged[a])},
            "streak": {"days": run, "start": start.isoformat()} if run >= STREAK else None,
            "active": sorted(days[a]),
            "roast": {fact: {"value": values.get(a, 0), "rank": ranks[fact][a]} for fact, values in facts.items()}
            | {"busiest_day": max(days[a], key=days[a].get)},
        }
    first = min(d["timestamp"] for d in messages.values())[:10]
    OUT.write_text(json.dumps({"first": first, "last": latest, "people": result}, ensure_ascii=False, indent=1))

    has = lambda test: sum(1 for p in result.values() if test(p))
    print(f"{len(result)} members, {first} to {latest}")
    print(f"buddy {has(lambda p: p['buddy'])}, mutual {has(lambda p: p['buddy'] and p['buddy']['mutual'])}, "
          f"different buddies {len({p['buddy']['id'] for p in result.values() if p['buddy']})}")
    print(f"pinged someone {has(lambda p: p['pings']['sent'])}, got pinged {has(lambda p: p['pings']['got'])}, streak {has(lambda p: p['streak'])}")


if __name__ == "__main__":
    main()
