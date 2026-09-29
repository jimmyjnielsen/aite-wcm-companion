#!/bin/bash
# Held-out evaluation for the WCM revision link-adaptation runs.
#
# Workspace choice comes from the best-save sweep (sweep_best_save.py): score the
# workspace with the highest AGENT-OBSERVED metric, which equals the recorded
# best for every run except op4, where gen08-0080 (3.0483) beats the recorded
# gen09-0095 (3.0444).
#
# Scores solution.py where present, else draft.py (the framework's own fallback;
# fallback scores are trustworthy - the recorded metric matches a SUCCESS line
# the agent produced in-run).
set -u
cd /home/jjn/repos/the-ai-telco-engineer/tasks/link_adaptation || exit 1
PY=/home/jjn/LLM/venv/bin/python
LOG=/home/jjn/repos/the-ai-telco-engineer/heldout_evals.log
T=/home/jjn/repos/the-ai-telco-engineer/tasks

# run:workspace  (from the sweep)
PAIRS="
so1:gen09-0096
so2:gen09-0095
so3:gen09-0096
so4:gen05-0051
so5:gen09-0090
op1:gen06-0060
op2:gen06-0060
op3:gen09-0096
op4:gen08-0080
op5:gen09-0093
so_think1:gen05-0051
"

echo "=== held-out evals start $(date -Is) ===" >> "$LOG"
for pair in $PAIRS; do
  run="${pair%%:*}"; ws="${pair##*:}"
  d="$T/link_adaptation_$run/workspaces/$ws"
  sol="$d/solution.py"; [ -f "$sol" ] || sol="$d/draft.py"
  if [ ! -f "$sol" ]; then
    echo "[$(date -Is)] $run $ws: NO solution.py OR draft.py - SKIP" >> "$LOG"; continue
  fi
  out="eval/eval_results/heldout_${run}_${ws}"
  if [ -f "$out/results_evaluation.csv" ]; then
    echo "[$(date -Is)] $run $ws: already scored, SKIP" >> "$LOG"; continue
  fi
  echo "[$(date -Is)] $run $ws: START ($(basename $sol))" >> "$LOG"
  "$PY" evaluate_final.py "$sol" --split evaluation --output-dir "$out" \
      --workers 10 --label "$run" >> "$LOG" 2>&1
  echo "[$(date -Is)] $run $ws: DONE rc=$?" >> "$LOG"
done
echo "=== held-out evals finished $(date -Is) ===" >> "$LOG"
