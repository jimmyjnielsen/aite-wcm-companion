#!/usr/bin/env python3
"""Per-generation held-out SE for the WCM-revision replication seeds (so1-5, op1-5).

Same selection rule as run_heldout_evals.sh: at each generation the running-best
workspace is the one with the highest AGENT-OBSERVED score (max SUCCESS line in
journal.log) up to and including that generation. Scores solution.py where present,
else draft.py. Final-generation values must equal the Table II held-out scores.
Writes per_gen_eval_replication.json next to this script.
"""
import csv, glob, json, os, re, statistics as st, subprocess
REPO = "/home/jjn/repos/the-ai-telco-engineer"
T = REPO + "/tasks"
LA = T + "/link_adaptation"
PY = "/home/jjn/LLM/venv/bin/python"
NUM = r"[0-9]+(?:\.[0-9]+)?(?:[eE][-+]?\d+)?"
SUCCESS = re.compile(r"SUCCESS, *(" + NUM + r")", re.I)
RUNS = [f"so{i}" for i in range(1, 6)] + [f"op{i}" for i in range(1, 6)]

def mean_se(csv_path, label):
    v = [float(r["se"]) for r in csv.DictReader(open(csv_path))
         if (r.get("algorithm") or "").strip() == label]
    return st.mean(v) if v else None

def heldout(run, ws):
    out = f"eval/eval_results/pergen_{run}_{ws}"
    for d in (f"{LA}/eval/eval/eval_results/heldout_{run}_{ws}", f"{LA}/eval/{out}", f"{LA}/{out}"):
        f = d + "/results_evaluation.csv"
        if os.path.exists(f):
            return mean_se(f, run)
    wd = f"{T}/link_adaptation_{run}/workspaces/{ws}"
    sol = wd + "/solution.py"
    if not os.path.exists(sol): sol = wd + "/draft.py"
    if not os.path.exists(sol): return None
    subprocess.run([PY, "evaluate_final.py", sol, "--split", "evaluation",
                    "--no-olla", "--output-dir", out, "--workers", "10", "--label", run],
                   cwd=LA, capture_output=True, text=True)
    for f in glob.glob(f"{LA}/**/pergen_{run}_{ws}/results_evaluation.csv", recursive=True):
        return mean_se(f, run)
    return None

res = {}
for run in RUNS:
    per = {}
    for wd in glob.glob(f"{T}/link_adaptation_{run}/workspaces/gen*"):
        m = re.match(r"gen(\d+)-", os.path.basename(wd))
        jl = wd + "/journal.log"
        if not m or not os.path.exists(jl): continue
        o = [float(x) for x in SUCCESS.findall(open(jl, errors="ignore").read())]
        if o: per.setdefault(int(m.group(1)), []).append((max(o), os.path.basename(wd)))
    best = (-1.0, None); rows = []
    for g in range(10):
        for sc, ws in sorted(per.get(g, [])):
            if sc > best[0]: best = (sc, ws)
        rows.append([g, best[1], best[0] if best[1] else None,
                     heldout(run, best[1]) if best[1] else None])
    res[run] = rows
    print(run, [(r[0], r[1], None if r[3] is None else round(r[3], 4)) for r in rows], flush=True)
json.dump(res, open(REPO + "/per_gen_eval_replication.json", "w"), indent=1)
