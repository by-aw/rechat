"""Count atelier's inside jokes in the saved messages, for LORE.md.

Reads data/raw only, and makes no requests. Leaves out #mod-actions, people in optout.txt
and bots, except that Nib's own messages are counted for the jokes in NIB_JOKES.

  python scripts/lore.py              # every joke below
  python scripts/lore.py "no shade"   # only the jokes whose name contains this

For each joke it prints: messages, people, the first message, the busiest week,
and who uses it most. Add a joke by adding a line to JOKES.
"""
import collections
import datetime
import json
import re
import sys

from export import RAW, load_optout

NIB = "1557335585490731058"  # Nib posts as the "atelier" bot

# name -> pattern, matched case-insensitively against each message. (?-i:...) makes part of it case-sensitive.
JOKES = {
    # catchphrases
    "no shade": r"\bno shade\b",
    "the concept of": r"\bthe concept of\b",
    "reheating nachos": r"\breheat\w*\b|\bnachos\b",
    "a mess (alone)": r"^\W*a mess\W*$",
    "aMessOS": r"\bamess ?os\b",
    "messOS": r"\bmess ?os\b",
    "look a mess": r"\blook a mess\b",
    "well yes (alone)": r"^\W*well yes\W*$",
    "ouu": r"\bouu+\b",
    "im crine": r"\bim crine\b",
    "scientists reveal the": r"scientists reveal the",
    "noche": r"\bnoche\b",
    "endings": r"\bendings\b",
    "67": r"(?<![\d.,$])\b67\b(?![\d%])",
    "NED": r"\bned\b",
    "welcome to roam": r"welcome to roam",
    "trade": r"\btrade\b",
    "chromeless": r"\bchromeless\b",
    "clocked": r"\bclock(ed|ing)?\b",
    "ATElier (ATE in caps)": r"(?-i:\bATElier\b)",
    "MESSlier": r"\bmesslier\b",
    # flat vs skeuo
    "flatist": r"\bflatis[mt]s?\b",
    "could be flatter": r"could be flatter",
    "skeuo": r"\bskeuo",
    "leather / stitching": r"\bleather\b|\bstitch",
    # made-up companies and OSes
    "Kirlandia": r"\bkirlandia\b",
    "kirOS": r"\bkir ?os\b",
    "Cherg": r"\bcherg\b",
    "bitOS": r"\bbit ?os\b",
    "beeOS": r"\bbee ?os\b",
    "pepper (OS and food)": r"\bpepper\b",
    "Sejong": r"\bsejong\b",
    "the day atelier died": r"the day atelier died",
    "Farouk Mazouni": r"farouk mazouni",
    "lil finder guy": r"finder guy",
    "five nights at atelier": r"five nights at atelier",
    # Apple
    "John Ternus": r"\bternu?s\b|\bternip|\bturnus\b",
    "godlan dye": r"\bgodlan\b",
    "iPhone Duo": r"\biphone duo\b",
    "PROLED": r"\bproled\b",
    "HomeView": r"\bhome ?view\b",
    # music
    "sombr": r"\bsombr\b",
    "BTS": r"\bbts\b",
    "Taylor Swift": r"taylor swift",
    # Nib
    "Nib": r"\bnib\b",
    "Nib's model": r"what model|which model|nemotron",
    "gochugaru vs paprika": r"gochugaru|paprika",
    "bib": r"\bbib\b",
    "Smartisan U3": r"\bu3\b|smartisan",
    "squiggle": r"\bsquiggle\b",
    # emoji
    "hea + ling": r"<:hea:\d+>\s*<:ling:\d+>",
    "eyes_healing": r"<:eyes_healing:\d+>",
    "lucaion": r"lucaion",
    "yass": r"<:yass:\d+>",
    "meep_blee": r"<:meep_blee:\d+>",
    "sam emoji": r"<:sam\w+:\d+>",
    "ned emoji": r"<:ned:\d+>",
    "cock emoji": r"<:cock:\d+>",
    # people as running jokes: see "People" in LORE.md before using any of these
    "oofus": r"\boofus\b",
    "wump": r"\bwump\b",
    "kdc": r"\bkdc\b",
    "stup": r"\bstup\b",
    "kilobyte": r"\bkilobyte\b",
    "eian": r"\beian\b",
    "avdan": r"\bavdan\b",
    "cdd": r"\bcdd\b",
}

# Jokes where Nib's own messages count too, with the pattern to find them in what Nib says
NIB_JOKES = {
    "gochugaru vs paprika": r"gochugaru",
    "bib": r"\bbib\b",
    "Nib's model": r"deepseek|nemotron|chatgpt|gemini|\bsiri\b",
    "Nib's family": r"\b(mother|aunt|uncle)\b",
    "endings": r"\bendings\b",
    "welcome to roam": r"welcome to roam",
    "Smartisan U3": r"\bu3\b|smartisan",
}


def report(title, ms, name):
    ms = sorted(ms, key=lambda m: m["timestamp"])
    if not ms:
        print(f"## {title}: none\n")
        return
    people = collections.Counter(name(m["author_id"]) for m in ms)
    weeks = collections.Counter(datetime.date.fromisoformat(m["timestamp"][:10]).isocalendar()[:2] for m in ms)
    (year, week), n = weeks.most_common(1)[0]
    first = ms[0]
    print(f"## {title}: {len(ms)} messages, {len(people)} people")
    print(f"  first: {first['timestamp'][:10]} {name(first['author_id'])}: {first['content'][:120]!r}")
    print(f"  busiest week: {datetime.date.fromisocalendar(year, week, 1):%b %d} ({n})")
    print(f"  most: {', '.join(f'{p} {c}' for p, c in people.most_common(4))}\n")


def main():
    only = sys.argv[1].lower() if len(sys.argv) > 1 else ""
    jokes = {k: re.compile(v, re.I | re.M) for k, v in JOKES.items() if only in k.lower()}
    nib_jokes = {k: re.compile(v, re.I | re.M) for k, v in NIB_JOKES.items() if only in k.lower()}
    names = json.loads((RAW / "names.json").read_text())
    channels = json.loads((RAW / "channels.json").read_text())
    hidden = {i for i, c in channels.items() if "mod-actions" in (c["name"], c["parent"])}
    optout = load_optout()
    name = lambda i: "Nib" if i == NIB else (names.get(i) or [i])[0]

    hits = collections.defaultdict(list)
    nib_hits = collections.defaultdict(list)
    for path in RAW.glob("*.jsonl"):
        if path.stem in hidden:
            continue
        for line in path.open(encoding="utf-8"):
            m = json.loads(line)
            if m["channel"] == "mod-actions" or m["author_id"] in optout or not m["content"]:
                continue
            if m["author_id"] == NIB:
                for k, rx in nib_jokes.items():
                    if rx.search(m["content"]):
                        nib_hits[k].append(m)
            elif not m["is_bot"]:
                for k, rx in jokes.items():
                    if rx.search(m["content"]):
                        hits[k].append(m)

    for k in jokes:
        report(k, hits[k], name)
    for k in nib_jokes:
        report(f"{k}, said by Nib", nib_hits[k], name)


if __name__ == "__main__":
    main()
