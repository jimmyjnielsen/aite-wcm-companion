# Companion repository: Deploying LLM Algorithm-Discovery Agents at the Wireless Edge

Supporting data and scripts for

> J. J. Nielsen and G. Berardinelli, "Deploying LLM Algorithm-Discovery Agents at
> the Wireless Edge: Hybrid Patterns and Trade-offs," accepted for publication in
> *IEEE Wireless Communications* (WCM-26-00362).

The experiments run the two-tier discovery loop of the AI Telco Engineer (AITE)
framework ([paper](https://arxiv.org/abs/2604.19803),
[code](https://github.com/NVlabs/the-ai-telco-engineer)) on its link-adaptation
and channel-estimation tasks, varying where the manager and agent models run.
The framework itself is not redistributed here (its licence is non-commercial);
this repository holds our per-seed results, the analysis behind every number in
the article, and our one change to the loop.

**Interactive project page:** https://jimmyjnielsen.github.io/aite-wcm-companion/

## Contents

| Path | What it holds | Article |
|---|---|---|
| `results/link_adaptation_seeds.csv` | Held-out spectral efficiency of every link-adaptation seed | Table II(a), Fig. 4 |
| `results/channel_estimation_seeds.csv` | Held-out NVE of every channel-estimation seed, on UMi (seen) and RMa (unseen) | Table II(b), Sec. IV-C |
| `results/link_adaptation_per_generation_replication.json` | Held-out SE of the running-best workspace per generation, So-G4 and Op-G4 seeds | Fig. 2 |
| `results/link_adaptation_per_generation_earlier_runs.json` | The same for the G4-G4 and ML-G4 seeds, copied from the data behind the figure (no workspace IDs for ML-G4) | Fig. 2 |
| `docs/` | Interactive project page: the edge concept, all 2,460 link-adaptation attempts, three runs idea by idea, and the results | Sec. IV |
| `scripts/extract_site_runs.py`, `scripts/build_site_data.py` | Extract the page's data from the run logs (not included) and check it against `results/` | |
| `analysis/stats.py` | Medians, ranges and every p-value quoted in the article and response letter | Sec. IV |
| `analysis/idea_specificity.py` | Specificity of manager proposals (numerals per idea), per run and manager | Sec. IV-A |
| `audit/` | Knowledge-state dead-end audit script and per-configuration summary | Sec. IV-D |
| `costs/cloud_costs.py` | Manager costs and token volumes from the Anthropic usage exports | Table II, Sec. IV-D/E, Fig. 4 |
| `costs/gpt54_estimate.py` | Estimated cost of a fully-cloud GPT-5.4 run from measured token volumes | Sec. IV-E, Fig. 4 |
| `costs/agent_tokens_mlg4.json` | Agent token volumes of the ML-G4 runs, from the local vLLM server log (input to `gpt54_estimate.py`) | Sec. IV-E |
| `costs/per_seed_costs.csv` | Cloud cost per seed and its source | Fig. 4 |
| `framework/consolidation_prompt.md` | The knowledge-state consolidation prompt, our change to the loop | Sec. III-B |
| `framework/configs/` | Framework configuration of one run per configuration | Sec. III-A |
| `scripts/` | Held-out and per-generation evaluation drivers (need the AITE framework) | Sec. III-A, Fig. 2 |

```bash
pip install numpy scipy
python analysis/stats.py
python costs/cloud_costs.py
python costs/gpt54_estimate.py
```

`audit/audit_deadends.py`, `analysis/idea_specificity.py` and `scripts/` read the
framework's run logs and workspaces, which are not included here; each script's
header gives its arguments. Their outputs are summarised in `audit/audit_summary.csv`
and in the article.

## Definitions

- **Run**: one execution of the loop, reporting the held-out score of the workspace
  with the highest agent-observed search score. The held-out set plays no part in
  the selection.
- **Seed**: an independent repetition of a run with an identical configuration.
  Seeds, not the agents within a run, are the independent samples.
- Configurations are named *manager*-*agent*: Op = Claude Opus 4.7, So = Claude
  Sonnet 4.6, ML = Mistral Large, G4 = Gemma4-26B-A4B, OSS = GPT-OSS 120B.

## Notes and caveats

- **Reference values** (OLLA 3.4196 bps/Hz, GPT-5.4 and GPT-OSS 120B rows, LS and
  LMMSE NVE) are the benchmark's published results. We reproduce the OLLA score
  exactly.
- **Channel-estimation values** are rounded to two decimals per seed here, so
  medians recomputed from this file can differ from Table II in the last digit.
- **Knowledge-state audit.** The single contradicted dead-end verdict is so3,
  "binary search inverted", recorded as a dead end at generation 0 and moved to
  moderate approaches at generation 1. The audit covers the 32 runs whose
  per-generation consolidation responses are logged: the ten Claude-managed
  link-adaptation seeds and all twenty-two channel-estimation seeds.
- **Discarded ML-G4 run.** The five ML-G4 seeds are mg, m1, m2, m4 and m5. A further
  run, m3, was discarded: a Docker failure in generation 0 made all agents fail, which
  contaminated the knowledge state for the rest of the run. It has no held-out score and
  enters no result. `costs/agent_tokens_mlg4.json` covers m1, m2, m4 and m5, as no token
  volumes are available for mg.
- **Costs.** Claude-managed costs are billed amounts from the provider's usage
  exports (API-key identifiers removed). The per-seed amounts for op4 and op5 cannot
  be recomputed from the exports retained here, and the Op-G4 token count (46K per generation) uses op1-op3, which the retained hourly
  exports separate cleanly. The channel-estimation Op-G4 figures (54K tokens per generation,
  $3.93 per seed) come from a daily export, which covers armc2-armc6 fully and armc1 in part;
  `cloud_costs.py` explains the pro-rating. The So-G4 count (35K per generation) leaves out
  a first so3 attempt that was lost to a power cut and restarted from generation 0. Mistral costs are estimates: per-run Mistral billing is
  not available on our institutional account. The GPT-5.4 figure is an estimate
  and a lower bound (see `costs/gpt54_estimate.py`).
- **Hardware.** Local models ran on NVIDIA DGX Spark (GB10, 128 GB unified memory)
  with vLLM 0.20.2. For the GPT-OSS 120B channel-estimation runs the model occupied
  one Spark and the GPU evaluation containers ran on a second.

## Licence

Code in this repository is released under the MIT licence, and the data under
CC BY 4.0. See `LICENSE`.
