# M6 soak run (task 21.8)

Result: PASS on run 2 (5000 runs, raised per-test timeout). Run 1 failed with 5000 ms timeouts and is kept below as evidence.

## Run 2 (accepted result)

| Item | Value |
| --- | --- |
| Command | `FC_NUM_RUNS=5000 bun test --timeout 600000 <the 18 core property files>` |
| Files | the same 18 files that `scripts/soak.ts` selects (`packages/core/test/*property*.test.ts`) |
| Per-test timeout | 600000 ms (10 minutes), set on the soak child only |
| Start time | 2026-11-27 11:00:54 WAT (epoch 1795773654) |
| End time | 2026-11-27 11:03:12 WAT (epoch 1795773792, from the log file's last write) |
| Wall time | 138 seconds (bun reported 131.89 s for the test run) |
| Exit code | 0 |
| Tests | 27 pass, 0 fail, 590284 expect() calls |
| Slowest test | Property 8 (chunks): 52.7 s |
| Log | `/home/node/Documents/GitHub/ossuary/.kiro/reports/m6-21-8-soak-run2.log` |

Run 2 ran `bun test` directly with the same files and env as the soak child. It did not go through `bun run soak`, so no `soak PASS` summary line was printed. The pass count comes from bun's own output.

No file was edited. `scripts/soak.ts`, the property tests and product code are unchanged.

## Run 1 (evidence, exit 1)

| Item | Value |
| --- | --- |
| Command | `bun run soak`, `FC_NUM_RUNS` unset (default 5000) |
| Per-test timeout | Bun default, 5000 ms |
| Start time | 2026-11-27 10:49:13 WAT (epoch 1795772953) |
| End time | 2026-11-27 10:50:09 WAT (epoch 1795773009) |
| Wall time | 56 seconds |
| Exit code | 1 |
| Summary printed | `soak FAIL: 18 property files, 5000 runs each, 55.3 s` |
| Tests | 20 pass, 7 fail |
| Log | `/home/node/Documents/GitHub/ossuary/.kiro/reports/m6-21-8-soak.log` |

Failing tests, all with "this test timed out after 5000ms". No counterexample was printed.

- `sim-property-02-convergence`: Property 2, convergence under chaos
- `property-10-chunks`: Property 10, chunks
- `property-08-delta-completeness`: Property 8, applying every response chunk
- `property-14-bad-input`: Property 14, authentic envelopes with junk bodies
- `sim-property-01-replay`: Property 1, a seeded run replays exactly
- `property-01-convergence`: Property 1, every replica ends with the same digest
- `property-11-codec-round-trip`: Property 11, codec round trip

## Reading

Run 1 failed on the 5 second limit, not on a property violation. Run 2 gave the same properties 5000 runs each with a 10 minute limit, and all 27 tests passed. The slowest passing test took 52.7 seconds, so a 10 minute limit leaves room.

## Not done

- No source, test, tasks.md, evidence.md or progress.md edits.
- No change to `scripts/soak.ts`. The longer limit comes from the command line, so `bun run soak` still uses the 5 second default and fails the same way. Making `bun run soak` pass needs a script change, which this task did not allow.
- No commit, push or deploy. No dev server was touched.
