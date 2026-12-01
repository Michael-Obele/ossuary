# Gate M6 second recheck

Run at 2026-11-27, about 12:13 to 12:35 WAT. No source, tasks.md, evidence.md or progress.md was edited. Nothing was committed or pushed. No server was started. Ports 5181 and 5182 refuse connections (curl exit 7).

| # | Command | Exit | Key result |
| --- | --- | --- | --- |
| 1 | `bun scripts/verify.ts --fast` (log: `.kiro/reports/m6-recheck-2-verify-fast.log`) | 1 | wire-freeze pass, format pass (5.8 s), lint FAIL (79.5 s), types pass (38.3 s), unit tests pass (11.5 s). Builds and e2e skipped by `--fast`. Lint fails on 3 errors: `.kiro/reports/p2-diagnose.ts`, `p2-replay.ts`, `p2-seed-sweep.ts` are not in any tsconfig project. |
| 2a | `bun test packages tools scripts` (log: `.kiro/reports/m6-recheck-2-test.log`) | 0 | 265 pass, 0 fail, 55 files, 42586 expect() calls |
| 2b | `bun test packages/core/test/sim-property-02-convergence.test.ts` | 0 | 1 pass, 0 fail (Property 2: convergence under chaos ends with one digest) |
| 3 | `cd packages/core && bun run check` (log: `.kiro/reports/m6-recheck-2-core-check.log`) | 0 | `tsc --noEmit` clean |
| 4 | `bun scripts/check-wire-frozen.ts` (log: `.kiro/reports/m6-recheck-2-wire.log`) | 0 | wire-freeze pass, hash ef1b1afd...4b4753. `.kiro/unfreeze` is absent. |
| 5 | `bun scripts/check-list.ts` (log: `.kiro/reports/m6-recheck-2-list.log`) | 0 | check-list ok: tools cluster, chaos, sync (3) |
| 6a | `bunx svelte-check --tsconfig ./tsconfig.json` in apps/visits (log: `.kiro/reports/m6-recheck-2-visits-check.log`) | 0 | 0 errors, 0 warnings |
| 6b | same in apps/tally (log: `.kiro/reports/m6-recheck-2-tally-check.log`) | 0 | 0 errors, 0 warnings |
| 7a | `bun run --filter visits build` (log: `.kiro/reports/m6-recheck-2-build-visits.log`) | 0 | adapter-static wrote site to build |
| 7b | `bun run --filter tally build` (log: `.kiro/reports/m6-recheck-2-build-tally.log`) | 0 | adapter-static wrote site to build |

## Gate verdict

Gate M6 does not pass in this recheck. Check 1 exits 1 because the lint step fails on three scratch files (`.kiro/reports/p2-diagnose.ts`, `p2-replay.ts`, `p2-seed-sweep.ts`). They are outside the lint tsconfig. Every other check passes.

Suggested fix, for the conductor to choose: move those three scratch files out of the repo, or add `.kiro/reports` to the lint ignore list. Then rerun check 1. I did not change either, because the brief said not to fix anything.

Gate M6 passes if check 1 is re-run clean, not counting 21.10 (the live MCP check waiting on the owner's garage flip).
