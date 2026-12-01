# Gate M6 final report

Item: it_e2375d6c. Run date: 2026-11-27, started 12:18 WAT.

## 1. Scratch files moved

Moved with `mv` to `/tmp/ossuary-p2/`. Nothing deleted.

- `/home/node/Documents/GitHub/ossuary/.kiro/reports/p2-diagnose.ts` to `/tmp/ossuary-p2/p2-diagnose.ts`
- `/home/node/Documents/GitHub/ossuary/.kiro/reports/p2-replay.ts` to `/tmp/ossuary-p2/p2-replay.ts`
- `/home/node/Documents/GitHub/ossuary/.kiro/reports/p2-seed-sweep.ts` to `/tmp/ossuary-p2/p2-seed-sweep.ts`

Checked: each file is gone from `.kiro/reports` and present in `/tmp/ossuary-p2/`. The mv exited 0.

## 2. `bun scripts/verify.ts --fast`

Exit code: 0. Full log: `/home/node/Documents/GitHub/ossuary/.kiro/reports/m6-gate-final-verify.log`

| step | result | seconds |
| --- | --- | --- |
| wire-freeze | pass | 0.02 |
| format | pass | 6.76 |
| lint | pass | 75.75 |
| types | pass | 34.16 |
| unit tests | pass | 10.18 |
| build:visits | skip | 0.00 |
| build:tally | skip | 0.00 |
| e2e | skip | 0.00 |

The script skips app builds and e2e in `--fast` mode.

## 3. `bun test packages tools scripts`

Exit code: 0. Result: 265 pass, 0 fail, 42381 expect() calls, 55 files, 9.51 s. Log: `/home/node/Documents/GitHub/ossuary/.kiro/reports/m6-gate-final-test.log`

## 4. `bun scripts/check-wire-frozen.ts`

Exit code: 0. Output: `wire-freeze pass: packages/core/src/wire.ts matches ef1b1afdea6ccf390c99c1e21980f7d9540ff638a1947a56f4616ee58a4b4753`

`/home/node/Documents/GitHub/ossuary/.kiro/unfreeze` is absent.

## 5. Not checked here

Task 21.11 lists more checks than the four steps above. None of these ran in this session:

- `bunx svelte-check` in both apps
- both app builds (`bun run --filter visits build`, `bun run --filter tally build`)
- `bun scripts/check-list.ts` (three tools within 2 seconds)
- the standard scenario through MCP, or the handler-level test
- the `/lab` browser check at 40 percent drop, in both apps, on ports 5181 and 5182
- soak and CLI soak results in the Evidence_File

## Gate M6 verdict

Does Gate M6 pass, not counting 21.10? Not yet. The four requested checks pass, but task 21.11 also needs the unrun checks in section 5, so the gate cannot be marked passed on these results.

Nothing was committed or pushed. `tasks.md`, `evidence.md`, `progress.md` and source files were not edited.
