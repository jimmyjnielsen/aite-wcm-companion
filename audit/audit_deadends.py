#!/usr/bin/env python3
"""Knowledge-state dead-end audit (article Sec. IV-D, response to R1.2).

For each run, recovers the knowledge state as it stood after every generation
from the framework's manager.log (one consolidation response per generation),
and counts
  - distinct approaches ever recorded as "Algorithmic dead ends" (fuzzy label
    match, cutoff 0.85, so an entry that persists across generations counts once)
  - how many of those were later listed under "Best approaches" or "Moderate
    approaches" by the manager itself (cutoff 0.75), i.e. contradicted verdicts
  - generations in which the dead-end category was empty.

Usage, from the framework repository root:
    python audit_deadends.py . link_adaptation_so1 link_adaptation_op1 ...
"""
import difflib
import json
import os
import re
import sys

root, tasks = sys.argv[1], sys.argv[2:]
os.chdir(root)
CATS = ["Best approaches", "Moderate approaches", "Implementation failures",
        "Algorithmic dead ends"]


def norm(s):
    s = re.sub(r"\(gen\d+[^)]*\)", "", s)
    s = re.sub(r"[^a-z0-9 ]", " ", s.lower())
    return " ".join(s.split())


def sections(txt):
    out = {}
    for c in CATS:
        m = re.search(r"### " + re.escape(c) + r".*?\n(.*?)(?=\n### |\Z)", txt, re.S)
        body = m.group(1) if m else ""
        out[c] = [norm(l.lstrip("- ").split(" - ")[0])
                  for l in body.splitlines() if l.strip().startswith("-")]
    return out


res = {}
for t in tasks:
    ml = f"tasks/{t}/workspaces/manager.log"
    if not os.path.exists(ml):
        continue
    txt = open(ml, errors="ignore").read()
    states = {int(m.group(1)): sections(m.group(2)) for m in re.finditer(
        r"RESPONSE \(consolidate gen (\d+)\)\]?\n(.*?)(?=\n=+\n\[|\Z)", txt, re.S)}
    if not states:
        continue
    first = {}
    for g in sorted(states):
        for d in states[g]["Algorithmic dead ends"]:
            if d and not difflib.get_close_matches(d, list(first), n=1, cutoff=0.85):
                first[d] = g
    contradicted = []
    for lab, g in first.items():
        for later in [x for x in sorted(states) if x > g]:
            promoted = states[later]["Best approaches"] + states[later]["Moderate approaches"]
            if difflib.get_close_matches(lab, promoted, n=1, cutoff=0.75):
                contradicted.append(dict(label=lab, dead_end_at=g, promoted_at=later))
                break
    res[t] = dict(distinct_deadends=len(first), contradicted=contradicted,
                  generations=len(states),
                  generations_with_no_deadend=sum(
                      1 for g in states if not states[g]["Algorithmic dead ends"]))
print(json.dumps(res, indent=1))
