# Gate M6 recheck after fixes A and B

Run at 11:56 to 12:05 WAT on Fri 27 Nov 2026. No source, tasks.md, evidence.md or progress.md edits. No commit, no push. No dev or preview server was started. Ports 5181 and 5182 are closed.

| # | Command | Exit | Key result |
| --- | --- | --- | --- |
| 1 | `bun scripts/verify.ts --fast` (run 2, the one with the exit code captured) | 1 | format fail on `packages/kit/src/network-weather.ts` (Prettier warn). wire-freeze pass. lint pass (72.7 s). types pass (35.7 s). unit tests fail: 331 pass, 1 fail, which is Property 2 (`packages/core/test/sim-property-02-convergence.test.ts`). Build and e2e skipped by `--fast`. Log: `.kiro/reports/m6-recheck-verify-fast.log`. |
| 1b | Same verify, run 1 (exit not captured) | not captured | Format fail on the same file. Unit tests passed in this run. |
| 2 | `bun test packages tools scripts` | 0 | 264 pass, 0 fail, 54 files. A second group: 27 pass, 0 fail, 18 files. Log: `.kiro/reports/m6-recheck-test.log`. |
| 3 | `cd packages/core && bun run check` | 0 | `tsc --noEmit` clean. |
| 4 | `bun scripts/check-wire-frozen.ts` | 0 | `packages/core/src/wire.ts` matches `ef1b1afdea6ccf390c99c1e21980f7d9540ff638a1947a56f4616ee58a4b4753`. `.kiro/unfreeze` is absent. |
| 5 | `bun scripts/check-list.ts` | 0 | `check-list ok: tools: cluster, chaos, sync (3)`. |
| 6 | `bun run soak` | 0 | Rerun. The last soak (11:24 to 11:28) was older than fixes A and B, which changed `packages/core/src/sim.ts` and kit files. `soak PASS: 18 property files, 5000 runs each, 130.7 s`. 27 pass, 0 fail. Log: `.kiro/reports/m6-recheck-soak.log`. |
| 7a | `apps/visits: bunx svelte-check --tsconfig ./tsconfig.json` | 0 | 0 errors, 0 warnings. |
| 7b | `apps/tally: bunx svelte-check --tsconfig ./tsconfig.json` | 0 | 0 errors, 0 warnings. |
| 8a | `bun run --filter visits build` | 0 | Built to `apps/visits/build`. |
| 8b | `bun run --filter tally build` | 0 | Built to `apps/tally/build`. |

## Property 2 flake

Property 2 failed once in 15 runs: once in the full verify run 2, and passed in the full verify run 1, in 3 isolated runs and in 10 more isolated runs. fast-check picks a random seed on each run, and the failing counterexample was not printed. Not fixed, per the brief.

## Gate M6

Gate M6 does not pass.

- Blocker 1: `verify --fast` exits 1 because of Prettier on `packages/kit/src/network-weather.ts`. That file changed in fix B.
- Blocker 2: Property 2 failed once in a full run. The counterexample is not known.

Suggested fixes for the conductor to decide: run `bunx prettier --write packages/kit/src/network-weather.ts`, then rerun verify. For Property 2, print the failing seed or pin it, and find the counterexample.

Gate M6 is not counted on task 21.10 (live MCP check, waiting on the owner's garage flip).
