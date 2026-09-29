#!/usr/bin/env python3
"""Reproduce every summary statistic and p-value quoted in the article and the
response letter from the per-seed tables in results/.

    python analysis/stats.py
"""
import csv
import itertools
from pathlib import Path
from statistics import mean, median, stdev

import numpy as np
from scipy import stats

ROOT = Path(__file__).resolve().parents[1]
OLLA = 3.4196            # published OLLA held-out SE, bps/Hz
GPT54_UMI = 31.70        # published GPT-5.4 NVE on UMi


def load(name, value_cols):
    out = {}
    for r in csv.DictReader(open(ROOT / "results" / name)):
        out.setdefault(r["configuration"], []).append(
            tuple(float(r[c]) for c in value_cols))
    return out


def exact_perm_mean_diff(a, b):
    """Two-sided exact permutation test on the difference of means."""
    pooled = np.array(a + b)
    obs = abs(mean(a) - mean(b))
    n, hits, total = len(a), 0, 0
    for idx in itertools.combinations(range(len(pooled)), n):
        mask = np.zeros(len(pooled), bool)
        mask[list(idx)] = True
        d = abs(pooled[mask].mean() - pooled[~mask].mean())
        hits += d >= obs - 1e-12
        total += 1
    return hits / total


la = {k: [v[0] for v in vs] for k, vs in load("link_adaptation_seeds.csv", ["heldout_se_bps_hz"]).items()}
ce = load("channel_estimation_seeds.csv", ["nve_umi_seen", "nve_rma_unseen"])
umi = {k: [v[0] for v in vs] for k, vs in ce.items()}
rma = {k: [v[1] for v in vs] for k, vs in ce.items()}

print("== Link adaptation: held-out SE (bps/Hz) ==")
for k, v in la.items():
    extra = f"  mean {mean(v):.4f}  sd {stdev(v):.3f}" if len(v) > 1 else ""
    print(f"  {k:6} n={len(v)}  median {median(v):.4f}  range {min(v):.4f}-{max(v):.4f}"
          f"  vs OLLA {100 * (median(v) / OLLA - 1):+.2f}%  above OLLA {sum(x > OLLA for x in v)}/{len(v)}{extra}")

op, so = la["Op-G4"], la["So-G4"]
tab = [[sum(x > OLLA for x in op), sum(x <= OLLA for x in op)],
       [sum(x > OLLA for x in so), sum(x <= OLLA for x in so)]]
print(f"\n  Op-G4 vs So-G4, seeds above OLLA: Fisher exact one-sided p = "
      f"{stats.fisher_exact(tab, alternative='greater')[1]:.3f}")
print(f"  Op-G4 vs So-G4, medians: Mann-Whitney exact two-sided p = "
      f"{stats.mannwhitneyu(op, so, alternative='two-sided', method='exact').pvalue:.3f}")

print("\n== Channel estimation: held-out NVE (lower is better) ==")
for k in umi:
    print(f"  {k:8} n={len(umi[k])}  UMi median {median(umi[k]):.2f} ({min(umi[k]):.2f}-{max(umi[k]):.2f})"
          f"  RMa median {median(rma[k]):.2f} ({min(rma[k]):.2f}-{max(rma[k]):.2f})"
          f"  CV(UMi) {100 * stdev(umi[k]) / mean(umi[k]):.0f}%")

opc, g4c, oss = umi["Op-G4"], umi["G4-G4"], umi["OSS-OSS"]
tab = [[sum(x < GPT54_UMI for x in opc), sum(x >= GPT54_UMI for x in opc)],
       [sum(x < GPT54_UMI for x in g4c), sum(x >= GPT54_UMI for x in g4c)]]
print(f"\n  Op-G4 vs G4-G4, seeds beating GPT-5.4 ({tab[0][0]}/6 vs {tab[1][0]}/10): "
      f"Fisher exact one-sided p = {stats.fisher_exact(tab, alternative='greater')[1]:.3f}")
print(f"  Op-G4 vs G4-G4, UMi: Mann-Whitney exact two-sided p = "
      f"{stats.mannwhitneyu(opc, g4c, method='exact').pvalue:.3f}")
print(f"  OSS-OSS vs G4-G4, UMi: Welch p = {stats.ttest_ind(oss, g4c, equal_var=False).pvalue:.3f}, "
      f"Mann-Whitney exact p = {stats.mannwhitneyu(oss, g4c, method='exact').pvalue:.3f}, "
      f"permutation p = {exact_perm_mean_diff(oss, g4c):.3f}")
for other in ("Op-G4", "G4-G4"):
    v = umi[other]
    f = np.var(v, ddof=1) / np.var(oss, ddof=1)
    bf = stats.levene(oss, v, center="median").pvalue
    print(f"  Spread, OSS-OSS vs {other}: variance ratio F = {f:.2f}, "
          f"Brown-Forsythe p = {bf:.3f}")
print(f"\n  OSS-OSS median vs published GPT-OSS 120B (22.80): "
      f"{100 * (median(oss) / 22.80 - 1):+.1f}%")
