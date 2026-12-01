# M6 soak via `bun run soak` (task 21.8, script fix)

Result: PASS. `bun run soak` exited 0 at the default 5000 runs.

| Item | Value |
| --- | --- |
| Per-test timeout | 600000 ms, passed as `--timeout 600000` to the child `bun test` in `scripts/soak.ts` |
| Command | `env -u FC_NUM_RUNS bun run soak` (run from the repo root) |
| Runs | 5000 each (script default, `FC_NUM_RUNS` unset) |
| Start | epoch 1795773906 (2026-11-27, WAT) |
| End | epoch 1795774132 |
| Wall time | 226 s (bun reported 225.08 s for the test run) |
| Exit code | 0 |
| Pass count | 27 pass, 0 fail, 591541 expect() calls, 18 files |
| Soak summary line | `soak PASS: 18 property files, 5000 runs each, 225.1 s` |
| Full output | `/home/node/Documents/GitHub/ossuary/.kiro/reports/m6-21-8-soak-script.log` |

Change made in `scripts/soak.ts`: the `Bun.spawn` argument list gained `'--timeout', '600000'`, and one comment line above it explains why. Nothing else in that file changed.

No property failed, so no counterexample was printed.

Not done: no property tests, product code, tasks.md or evidence.md edits. No commit or push. The repo has no commits on `main` yet, so no git diff was taken against a base.
