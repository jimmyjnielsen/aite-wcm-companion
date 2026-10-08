"""Post-hoc specificity of manager proposals (numerals per idea), per run and tier.

Usage: python idea_specificity.py TASKS_DIR PREFIX RUN [RUN ...]
  e.g. python idea_specificity.py ~/repos/the-ai-telco-engineer/tasks channel_estimation_ \
         armc1 armc2 g4 g5 oss1 oss2
Run names starting with armc/op = Opus, so = Sonnet, m = Mistral, g/a = Gemma4, oss = GPT-OSS.
Each unique assigned idea is read from workspaces/gen*/journal.log (between the
ASSIGNED APPROACH markers), cut at the reference-code listing, with workspace IDs
removed. Metrics are averaged per idea, then per run; tiers are compared on run means
with Mann-Whitney. Exploratory: no multiplicity correction.
"""
import os, re, sys, statistics as st
from scipy.stats import mannwhitneyu

TIERS = (('armc', 'Opus'), ('op', 'Opus'), ('so', 'Sonnet'), ('oss', 'GPT-OSS'),
         ('mg', 'Mistral'), ('m', 'Mistral'), ('g', 'Gemma4'), ('a', 'Gemma4'))
def tier(run): return next(t for p, t in TIERS if run.startswith(p))

def ideas(ws):
    out = {}
    for w in sorted(os.listdir(ws)):
        m0 = re.fullmatch(r'gen(\d+)-\d+', w)
        j = os.path.join(ws, w, 'journal.log')
        if not (m0 and os.path.exists(j)): continue
        m = re.search(r'=== ASSIGNED APPROACH[^\n]*\n(.*?)=== END ASSIGNED APPROACH',
                      open(j, errors='ignore').read(), re.S)
        if m: out.setdefault(int(m0.group(1)), set()).add(m.group(1).strip())
    return out

def clean(t):
    t = re.split(r'\n\s*Reference code from workspace', t)[0].split('```')[0]
    return re.sub(r'\bgen\d+-\d+\b|\bworkspace\b', '', t)

def numerals(t):
    t = re.sub(r'\(\d+\)|^\s*\d+[.)]\s', '', t, flags=re.M)  # drop list markers
    return len(re.findall(r'(?<![\w.])\d+(?:\.\d+)?(?![\w])', t))

def params(t): return len(re.findall(r'\b[A-Za-z_]\w*\s*=\s*[-+]?\d+(?:\.\d+)?', t))

if __name__ == '__main__':
    tasks, prefix, runs = sys.argv[1], sys.argv[2], sys.argv[3:]
    for label, sel in (('gen 0', lambda g: g == 0), ('gens 1-9', lambda g: 1 <= g <= 9)):
        per = {}
        for r in runs:
            xs = [clean(i) for g, v in ideas(os.path.join(tasks, prefix + r, 'workspaces')).items()
                  if sel(g) for i in v]
            if xs: per.setdefault(tier(r), []).append(
                (st.mean(len(x.split()) for x in xs), st.mean(numerals(x) for x in xs),
                 st.mean(params(x) for x in xs)))
        print('==', label)
        for k, name in enumerate(('words', 'numerals', 'param=value')):
            g = {t: [v[k] for v in vs] for t, vs in per.items()}
            print(f'{name:12}', {t: round(st.mean(x), 2) for t, x in g.items()},
                  {f'{a}-{b}': round(float(mannwhitneyu(g[a], g[b]).pvalue), 3)
                   for a in g for b in g if a < b})
