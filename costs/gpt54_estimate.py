#!/usr/bin/env python3
"""Estimated cloud cost of a fully-cloud GPT-5.4 run of the link-adaptation loop
(article Sec. IV-E and Fig. 4).

Agent token volumes are measured in our ML-G4 runs (agent_tokens_mlg4.json), where
only the agents were served locally; they cover four of the five seeds (m1, m2, m4,
m5). Manager volumes are measured in our Op-G4 runs
(Anthropic hourly usage export, see cloud_costs.py). Both are priced at GPT-5.4
list rates, with cache hits priced as cached input.

Caveats, all of which make the estimate a LOWER bound on a GPT-5.4 run:
  - GPT-5.4 reasoning tokens are billed as output and are not included.
  - Token counts are Gemma4 tokenizer counts standing in for GPT-5.4's.
  - The published GPT-5.4 run used twenty agents per generation, twice our pool.

    python costs/gpt54_estimate.py
"""
import json
from pathlib import Path
from statistics import median

HERE = Path(__file__).resolve().parent
PRICE_IN, PRICE_CACHED, PRICE_OUT = 2.50, 0.25, 15.00   # USD per 1M tokens, GPT-5.4 list

# Op-G4 manager, op1-op3 (the seeds the hourly export separates cleanly):
# 1,184,403 input and 198,191 output tokens over 30 generations.
MGR_IN_PER_GEN, MGR_OUT_PER_GEN = 1_184_403 / 30, 198_191 / 30

runs = {k: v for k, v in json.load(open(HERE / "agent_tokens_mlg4.json")).items()
        if not k.startswith("_")}
uncached = median(r["computed_prompt"] for r in runs.values())
total_in = median(r["total_prompt_est"] for r in runs.values())
out = median(r["generated"] for r in runs.values())

agents10 = (uncached * PRICE_IN + (total_in - uncached) * PRICE_CACHED + out * PRICE_OUT) / 1e6
manager = 10 * (MGR_IN_PER_GEN * PRICE_IN + MGR_OUT_PER_GEN * PRICE_OUT) / 1e6

print(f"agent tokens per run (10 agents x 10 gens, median of {len(runs)}): "
      f"input {total_in / 1e6:.2f}M ({uncached / 1e6:.2f}M uncached), output {out / 1e6:.2f}M")
print(f"GPT-5.4 agents, 10 per generation : ${agents10:6.2f}")
print(f"GPT-5.4 manager, 10 generations   : ${manager:6.2f}")
print(f"fully-cloud GPT-5.4, our pool (10) : ${agents10 + manager:6.2f}")
print(f"fully-cloud GPT-5.4, published (20): ${2 * agents10 + manager:6.2f}")
print(f"Op-G4 billed mean per seed          : $  3.41 "
      f"-> {3.41 / (agents10 + manager):.2f} of an equally sized fully-cloud run")
