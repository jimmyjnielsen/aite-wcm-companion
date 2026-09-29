# Knowledge-state consolidation prompt

Our only change to the reference framework's search loop
([NVlabs/the-ai-telco-engineer](https://github.com/NVlabs/the-ai-telco-engineer),
base commit `69f9611`). After each generation, the manager makes one additional
call with the prompt below. The resulting knowledge state replaces the accumulated
list of all agent result summaries in the manager's idea-generation prompt. The
agents, the evaluation and the selection of results are unchanged.

Per-category limits: `k_best = 10`, `k_moderate = 5`, `k_failures = 5`,
`k_dead_ends = 5`. The limits were added on 19 June 2026 and apply to the So-G4
and Op-G4 replication seeds and all channel-estimation runs. Earlier runs (G4-G4
and ML-G4 link adaptation, and the pilots) used an earlier version of this prompt
without explicit per-category limits. The score thresholds (2.5 and 1.0) are
link-adaptation spectral efficiencies on the search set.

```text
You are maintaining a running knowledge state for an iterative optimisation experiment. Update the state below to incorporate findings from the latest generation.

## Current knowledge state
{knowledge_state}

## Results from generation {generation}
{generation_results}

## Instructions
Produce an updated knowledge state using EXACTLY this structure. Apply the per-category limits strictly — drop lower-scoring or less informative entries to stay within them.

### Best approaches (metric >= 2.5) — keep top {k_best} by score
List each: [name] - [1-sentence mechanism] - best score: X.XXX

### Moderate approaches (metric 1.0-2.5) — keep top {k_moderate} by score
List each: [name] - [1-sentence mechanism] - best score: X.XXX

### Implementation failures (score N/A or <1.0, but algorithmically plausible) — keep top {k_failures} most informative
List each: [name] - [why it likely failed to implement, not why the algorithm is wrong]
These may be worth retrying with a simpler implementation.

### Algorithmic dead ends (fundamentally unsuitable for this task) — keep top {k_dead_ends}
List each: [name] - [1-sentence reason it cannot work for this task]

### Unexplored territory
List 2-4 specific algorithmic directions not yet attempted.

Rules:
- Enforce the per-category limits above; drop the lowest-scoring entries when a category is full.
- Distinguish implementation failure (agent timed out or BLER violated on first attempt) from algorithmic failure (approach cannot satisfy constraints by design).
- Keep mechanism descriptions, not just names and scores.
- Reply with ONLY the structured knowledge state (no preamble, no JSON):
```
