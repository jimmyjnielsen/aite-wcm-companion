#!/usr/bin/env python3
"""Extract per-agent search scores and run narratives for the project page (docs/).

Reads the AITE framework's run workspaces (not redistributed) and prints one JSON
object to stdout. Only our own run outputs are kept: scores, the manager's ideas,
the knowledge states and the selected programs. The task prompt and the reference
code quoted in the logs belong to the framework and are never emitted.

Usage: python extract_site_runs.py <tasks_dir> > raw_runs.json   (needs numpy)
"""
import json, re, sys
from pathlib import Path
import numpy as np

TASKS = Path(sys.argv[1])
RUNS = {
    "Op-G4": (["op1", "op2", "op3", "op4", "op5"], 10),
    "So-G4": (["so1", "so2", "so3", "so4", "so5"], 10),
    "G4-G4": (["a1", "a3", "a4", "a6", "a7"], 20),
    "ML-G4": (["mg", "m1", "m2", "m4", "m5"], 10),
}
DETAIL = ["op3", "op5", "so3"]          # runs shown idea by idea
IDEA = re.compile(r"=== ASSIGNED APPROACH[^\n]*\n(.*?)(?:Reference code from workspace|=== END)", re.S)
STAMP = re.compile(r"^\[(\d{4}-\d\d-\d\d \d\d:\d\d:\d\d)\]", re.M)


def outcome(ws):
    """(status, search score) of the program an agent left behind.

    ok: valid program; limit: ran, but broke the error-rate limit on some
    trajectory; crash: error or time-out; none: no result recorded.
    """
    f = ws / "result.npy"
    if not f.exists():
        return "none", None
    r = np.load(f, allow_pickle=True).item()
    if r.get("success") and r.get("metric") is not None and np.isfinite(r["metric"]):
        return "ok", round(float(r["metric"]), 4)
    return ("limit" if "BLER target" in str(r.get("info", "")) else "crash"), None


out = {"runs": [], "detail": {}}
for cfg, (ids, gens) in RUNS.items():
    for rid in ids:
        root = TASKS / f"link_adaptation_{rid}" / "workspaces"
        agents, ideas = [], {}
        for ws in sorted(root.glob("gen*-*")):
            g = int(ws.name[3:5])
            if g >= gens:                # a3, a4 and a7 ran on past the 20 reported generations
                continue
            log = ws / "journal.log"
            text = log.read_text(errors="replace") if log.exists() else ""
            m = IDEA.search(text)
            evals = [float(x) for x in re.findall(r"^SUCCESS, ([\d.]+)", text, re.M)]
            t = STAMP.findall(text)
            status, sc = outcome(ws)
            agents.append({"ws": ws.name, "gen": g, "status": status, "score": sc, "evals": evals,
                           "start": t[0] if t else None, "end": t[-1] if t else None,
                           "log": bool(text)})
            if rid in DETAIL:
                ideas[ws.name] = m.group(1).strip() if m else None
        out["runs"].append({"config": cfg, "run": rid, "agents": agents})
        if rid in DETAIL:
            mlog = (root / "manager.log").read_text(errors="replace")
            ks = {}
            for m in re.finditer(r"\[RESPONSE \(consolidate gen (\d+)\)\]\n(.*?)(?=\n=====|\Z)", mlog, re.S):
                ks[int(m.group(1))] = m.group(2).strip()
            code = {}
            for a in agents:
                s = root / a["ws"] / "solution.py"
                if not s.exists():
                    s = root / a["ws"] / "draft.py"
                if s.exists():
                    code[a["ws"]] = s.read_text(errors="replace")
            out["detail"][rid] = {"ideas": ideas, "knowledge": ks, "code": code}
json.dump(out, sys.stdout)
