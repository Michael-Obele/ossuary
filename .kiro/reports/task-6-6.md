# Task 6.6 report

## Commands run (repo root)
1. `for f in protocol architecture data-model ux; do awk 'NR==1 && $0=="---"{fm=1;next} fm && $0=="---"{fm=0;next} fm{next} /^\[Back to README\]/{next} {print}' plan/$f.md > docs/$f.md; done`
2. Same loop into `tmp-6-6/$f.md`, then `cmp docs/$f.md tmp-6-6/$f.md`. Temp folder removed after.
3. Wrote `docs/threat-model.md` (intro paragraph, table from section 8 of plan/protocol.md, list of four limits).
4. `grep -c $'\xe2\x80\x94\|\xe2\x80\x93' docs/*.md`

## Second-run comparison
Identical for all four files (protocol, architecture, data-model, ux). `Back to README` lines: none left in docs.

## Four limits listed in docs/threat-model.md
1. A Circle member can forge changes.
2. A lost or seized phone exposes its data.
3. Keys cannot be rotated.
4. A photographed pairing code can join a Circle.

## Dash search
0 em dashes and 0 en dashes in every file under docs/. Nothing to replace.

## Not done by design
No tasks.md box ticked; progress.md and evidence.md untouched; no git write commands.
