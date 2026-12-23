#!/usr/bin/env python3
"""Build docs/data/*.js for the project page from the published results.

Usage: python scripts/build_site_data.py raw_runs.json
raw_runs.json comes from extract_site_runs.py (needs the framework's workspaces).
Stops if the raw logs disagree with the published per-seed results.
"""
import csv, json, statistics as st, sys
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
raw = json.load(open(sys.argv[1]))
rows = lambda p: list(csv.DictReader(open(ROOT / p)))
la, ce = rows("results/link_adaptation_seeds.csv"), rows("results/channel_estimation_seeds.csv")
costs = {(r["configuration"], r["run_id"]): float(r["cloud_cost_usd"]) for r in rows("costs/per_seed_costs.csv")}
pergen = {}
for f in ("replication", "earlier_runs"):
    pergen.update(json.load(open(ROOT / f"results/link_adaptation_per_generation_{f}.json")))
seed = {r["run_id"]: r for r in la if r["run_id"]}

runs = []
for r in raw["runs"]:
    rid, s = r["run"], seed[r["run"]]
    # In op1-op5 and so3-so5 the last five agents of generation 7 never started
    # (empty workspaces, no log). They are not attempts, so they are left out.
    r["agents"] = [a for a in r["agents"] if a["log"]]
    held = float(s["heldout_se_bps_hz"])
    curve = [None if x[3] is None or x[3] != x[3] else round(x[3], 4) for x in pergen[rid]]
    assert abs(curve[-1] - held) < 6e-4, (rid, curve[-1], held)
    scored = [a for a in r["agents"] if a["score"] is not None]
    # m1, m2, m4, m5 have no recorded selection: use the best search score
    win = s["selected_workspace"] or max(scored, key=lambda a: a["score"])["ws"]
    if s["selected_workspace"] and rid != "op4":      # op4: chosen on the agent-observed score
        assert max(scored, key=lambda a: a["score"])["ws"] == win, rid
    for a in r["agents"]:                             # op4's winner timed out in the post-run re-check;
        if a["ws"] == win and a["score"] is None:     # plot the score its agent observed
            a["status"], a["score"] = "ok", max(a["evals"])
    runs.append({"cfg": r["config"], "run": rid, "seed": int(s["seed"]), "held": held, "win": win,
                 "cost": costs.get((r["config"], rid), costs.get((r["config"], "all seeds"))), "curve": curve,
                 # [generation, status, search score]
                 "a": [[a["gen"], a["status"], a["score"]] for a in r["agents"]]})

ceout = [{"cfg": r["configuration"], "umi": float(r["nve_umi_seen"]), "rma": float(r["nve_rma_unseen"])} for r in ce]
site = {"runs": runs, "ce": ceout, "olla": 3.4196, "gpt54": 3.5370, "oss": 3.3976,
        "ceref": {"umi": {"gpt54": 31.70, "oss": 22.80, "ls": 89.91, "lmmse": 14.25},
                  "rma": {"gpt54": 8.55, "oss": 6.42, "ls": 19.13, "lmmse": 3.98}}}

detail = {}
for r in raw["runs"]:
    d = raw["detail"].get(r["run"])
    if not d:
        continue
    win = next(x["win"] for x in runs if x["run"] == r["run"])
    gens, best = [], None
    for g in range(10):
        ag = [a for a in r["agents"] if a["gen"] == g]
        groups = {}
        for a in ag:
            groups.setdefault(d["ideas"].get(a["ws"]), []).append(a)
        for a in ag:
            if a["score"] is not None and (best is None or a["score"] > best["score"]):
                best = a
        gens.append({"ideas": [{"text": t, "agents": [{"ws": a["ws"], "status": a["status"], "score": a["score"],
                                                       "evals": len(a["evals"])} for a in v]}
                               for t, v in groups.items() if t],
                     "best": best and {"ws": best["ws"], "score": best["score"]},
                     "knowledge": d["knowledge"][str(g)]})
    t = lambda k, f: f(datetime.fromisoformat(a[k]) for a in r["agents"] if a[k])
    detail[r["run"]] = {"gens": gens, "win": win, "code": d["code"][win],
                        "hours": round((t("end", max) - t("start", min)).total_seconds() / 3600, 1)}

out = ROOT / "docs/data"
out.mkdir(parents=True, exist_ok=True)
for name, var, obj in (("site.js", "SITE", site), ("runs.js", "RUNS", detail)):
    s = json.dumps(obj, allow_nan=False, separators=(",", ":"), ensure_ascii=False)
    for bad in ("/home/", "NVIDIA", "api_key", "connectivity"):
        assert bad not in s, bad
    (out / name).write_text(f"window.{var}={s};\n")
n = [a for r in runs for a in r["a"]]
print(len(n), "attempts;", {k: sum(a[1] == k for a in n) for k in ("ok", "limit", "crash", "none")})
for c in ("Op-G4", "So-G4", "G4-G4", "ML-G4"):
    v = [r["held"] for r in runs if r["cfg"] == c]
    print(c, st.median(v), sum(x > 3.4196 for x in v), "of", len(v))
print({k: (v["hours"], [len(g["ideas"]) for g in v["gens"]]) for k, v in detail.items()})
