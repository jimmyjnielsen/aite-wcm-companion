#!/usr/bin/env python3
"""Cloud (Anthropic) manager costs and token volumes from the provider's usage
exports in usage_exports/ (article Table II token counts, Sec. IV-D, Sec. IV-E).

Two independent sources, cross-checked where both exist:
  claude_api_tokens_*.csv  hourly (or daily) token counts per model
  claude_api_cost_*.csv    daily billed dollars per model

Runs are mapped to billing windows in UTC. Cache read/write columns are zero
throughout (no prompt caching was used), and the export's list price equals the
billed price, so tokens x list price must reproduce the bill.

    python costs/cloud_costs.py
"""
import csv
from collections import defaultdict
from pathlib import Path

EXP = Path(__file__).resolve().parent / "usage_exports"
PRICING = {"claude-opus-4-7": (5.0, 25.0), "claude-sonnet-4-6": (3.0, 15.0)}  # $/MTok
SLUG = {"Claude Opus 4.7": "claude-opus-4-7", "Claude Sonnet 4.6": "claude-sonnet-4-6"}

# Pilot runs (May 2026): whole UTC days, one run per model per day.
PILOTS = [
    dict(run="f0", config="So-G4 pilot", model="claude-sonnet-4-6", gens=10,
         days=["2026-05-15", "2026-05-16"]),
    dict(run="f1", config="Op-G4 pilot", model="claude-opus-4-7", gens=10,
         days=["2026-05-16"]),
    dict(run="f2", config="Op-G4* pilot, no consolidation", model="claude-opus-4-7",
         gens=14, days=["2026-05-17"]),
]
# Replication seeds whose windows the hourly export separates cleanly
# (first workspace minus the generation-0 manager call, to last workspace; UTC).
HOURLY_WINDOWS = [
    dict(runs="op1+op2", model="claude-opus-4-7", seeds=2,
         start="2026-09-10 20:00", end="2026-09-11 08:00"),
    dict(runs="op3", model="claude-opus-4-7", seeds=1,
         start="2026-09-11 14:00", end="2026-09-11 19:00"),
]


def rows(pattern):
    for path in sorted(EXP.glob(pattern)):
        yield from csv.DictReader(path.open())


def tok(r):
    i = sum(int(r[c]) for c in ("usage_input_tokens_no_cache", "usage_input_tokens_cache_write_5m",
                                "usage_input_tokens_cache_write_1h", "usage_input_tokens_cache_read"))
    return i, int(r["usage_output_tokens"])


def main():
    daily_tok = defaultdict(lambda: [0, 0])
    hourly = []
    for r in rows("claude_api_tokens_*.csv"):
        if not r.get("model_version"):
            continue
        i, o = tok(r)
        stamp = r["usage_date_utc"]
        if " " in stamp:
            hourly.append((stamp, r["model_version"], i, o))
        daily_tok[(stamp.split()[0], r["model_version"])][0] += i
        daily_tok[(stamp.split()[0], r["model_version"])][1] += o
    billed = defaultdict(float)
    for r in rows("claude_api_cost_*.csv"):
        if r.get("model") in SLUG:
            billed[(r["usage_date_utc"], SLUG[r["model"]])] += float(r["cost_usd"])

    print("Pilot runs")
    per_gen = {}
    for p in PILOTS:
        m = p["model"]
        ti = sum(daily_tok[(d, m)][0] for d in p["days"])
        to = sum(daily_tok[(d, m)][1] for d in p["days"])
        pin, pout = PRICING[m]
        bill = sum(billed[(d, m)] for d in p["days"])
        computed = (ti * pin + to * pout) / 1e6
        per_gen[p["run"]] = bill / p["gens"]
        check = "billed only" if ti == 0 else ("OK" if abs(computed - bill) < 0.02 else "MISMATCH")
        print(f"  {p['run']:4} {p['config']:32} tokens {ti + to:>9,}  from tokens ${computed:5.2f}"
              f"  billed ${bill:5.2f}  [{check}]")
    print(f"  consolidation, $/generation: {per_gen['f1']:.2f} with vs "
          f"{per_gen['f2']:.2f} without ({per_gen['f2'] / per_gen['f1']:.2f}x)")

    print("\nReplication seeds, hourly windows")
    tot_i = tot_o = tot_s = 0
    for w in HOURLY_WINDOWS:
        sel = [(i, o) for t, m, i, o in hourly if m == w["model"] and w["start"] <= t <= w["end"]]
        i, o = sum(x for x, _ in sel), sum(y for _, y in sel)
        pin, pout = PRICING[w["model"]]
        tot_i, tot_o, tot_s = tot_i + i, tot_o + o, tot_s + w["seeds"]
        print(f"  {w['runs']:8} input {i:>9,} output {o:>8,}  "
              f"{(i + o) / (10 * w['seeds']) / 1e3:5.1f}K tokens/gen  "
              f"${(i * pin + o * pout) / 1e6 / w['seeds']:.2f}/seed")
    print(f"  Op-G4 (op1-op3): {(tot_i + tot_o) / (10 * tot_s) / 1e3:.1f}K tokens/gen, "
          f"input {tot_i:,} output {tot_o:,} over {10 * tot_s} generations")

    # So-G4 (so1-so5) ran back to back from 2026-09-09 13:51 to 2026-09-10 21:59
    # UTC. The first so3 attempt (00:51 to about 05:00 on 09-10) was lost to a
    # power cut and so3 was restarted from generation 0 at 06:39, so the hours that
    # hold only the lost attempt are left out. Its first minutes share the 00:00
    # hour with the end of so2 and stay in, which makes the figure slightly high.
    m = "claude-sonnet-4-6"
    lost = ("2026-09-10 01:00", "2026-09-10 04:00")
    sel = [(i, o) for t, mm, i, o in hourly
           if mm == m and "2026-09-09 13:00" <= t <= "2026-09-10 21:00"
           and not lost[0] <= t <= lost[1]]
    i, o = sum(x for x, _ in sel), sum(y for _, y in sel)
    pin, pout = PRICING[m]
    print(f"  So-G4 (so1-so5): {(i + o) / 50 / 1e3:.1f}K tokens/gen, "
          f"input {i:,} output {o:,} over 50 generations  "
          f"${(i * pin + o * pout) / 1e6 / 5:.2f}/seed (mean)")

    # Channel estimation, Op-G4 (armc1-armc6): only a daily export covers these
    # runs. The UTC days 2026-09-13 and 09-14 hold armc2-armc6 in full and the
    # part of armc1 after midnight (00:00-04:13 of its 21:01-04:13 window); no
    # other Opus 4.7 runs fall on those days.
    m = "claude-opus-4-7"
    i = sum(daily_tok[(d, m)][0] for d in ("2026-09-13", "2026-09-14"))
    o = sum(daily_tok[(d, m)][1] for d in ("2026-09-13", "2026-09-14"))
    gens = 10 * (5 + (4 + 13 / 60) / (7 + 12 / 60))
    print("\nChannel estimation, Op-G4, daily export")
    pin, pout = PRICING[m]
    print(f"  armc: input {i:,} output {o:,} over {gens:.1f} generations  "
          f"{(i + o) / gens / 1e3:.1f}K tokens/gen  "
          f"${(i * pin + o * pout) / 1e6 / (gens / 10):.2f}/seed (mean)")


if __name__ == "__main__":
    main()
