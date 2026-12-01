# M6 close, task 21.13

Date: 2026-11-27. Worker: kirocrew-worker, item it_3f07d9ed. Budget 30 minutes, started about 12:22 WAT.
Nothing committed or pushed. No edit to the umbrella tasks.md, source or tests.

## Proof read first

- `.kiro/reports/m6-gate-final.md`: scratch files moved, `verify --fast` exit 0, `bun test packages tools scripts` 265 pass.
- `.kiro/reports/m6-gate-recheck-2.md`: svelte-check 0 in both apps, both builds exit 0, check-list 3 tools, wire freeze pass. Its one failure (lint on the scratch files) is fixed by the move in `m6-gate-final.md`.
- `.kiro/reports/m6-21-12-review.md`: the review that named the open items.
- `.kiro/reports/m6-fix-a-assert-and-evidence.md`: req 3.5 field entries, and the M6 soak section in evidence.
- `.kiro/reports/m6-fix-b-network-weather.md`: req 4.1 and 4.3 fixed.
- `.kiro/reports/m6-property2-and-format.md`: Property 2 round budget.
- `.kiro/reports/m6-21-8-soak.md`, `m6-21-9-cli-soak.md`: soak proof.

## Files changed

### 1. `.kiro/specs/garage-and-lab/tasks.md`

Ticked (from `[ ]` to `[x]`):

| Line | Text | Proof |
| --- | --- | --- |
| 5 | `- [x] 1. Simulation in core` | 1.1 and 1.2 already ticked |
| 25 | `- [x] 4. Network Weather` | 4.1 to 4.3 already ticked |
| 32 | `- [x] 5. Lab routes` | 5.1 already ticked |
| 35 | `- [x] 6. Soak (cut-line item)` | 6.1 and 6.2 ticked |
| 38 | `  - [x] 6.2 If kiro-cli ...` | `m6-21-9-cli-soak.md`: exit 0, 27 of 27 |
| 40 | `- [x] 7. Gate` | 7.1 ticked |
| 41 | `  - [x] 7.1 bun test, svelte-check, ...` | `m6-gate-final.md` and `m6-gate-recheck-2.md` (checks listed below) |

Left open on purpose:

- Line 19, 2.4 (the live MCP check, task 21.10). It waits on the owner's garage flip.
- Line 24, 3.2 (`HUMAN NEEDED: install power`). No report proves it. Its parent group 3 stays open with it.
- Line 11, group 2. It stays open because 2.4 is open.

No other box was touched. Groups 1, 4, 5, 6 and 7 were ticked because every child is ticked now.

### 2. `.kiro/evidence.md`

Appended at the end, lines 1268 to 1281 (line 1268 blank, the heading on line 1269). No existing line was changed. The block is `## Gate M6 summary, task 21.13` with one bullet each for:

- status (gate passed except 21.10)
- soak run 21.8 (exit 0, 225.1 s, first run failed on the 5000 ms timeout)
- soak run 21.9 (CLI exit 0, direct run exit 0, 144.7 s)
- no counterexample printed
- Property 2 round budget (65 rounds at drop 69, test budget 200, owner to decide the default of 50)
- scratch files moved to `/tmp/ossuary-p2/`
- tools/list check at 3 tools
- gate checks run
- open items

### 3. `.kiro/progress.md`

- Line 3 now reads: `Current milestone: M6 gate passed, except task 21.10 (the live MCP check, which waits on the owner's garage flip). Gate M5 passed (task 19.8). ...`
- Line 5 now starts: `Last finished task: 21.13 (close Gate M6). The proof is in .kiro/reports/m6-21-13-close.md. Earlier: 19.8 ...`
- New line 7: `Gate M6 suggested commit subject: feat(garage): sim cluster, tools and lab (40 characters). Not committed. Michael commits.` followed by a blank line.
- Line 11 now starts: `Next task: 23, M7 (PWA, icons, browser test and budgets, spec release-finish tasks 1 to 3).`

Lines below line 7 moved down by two. The `Routing:`, `Cut line:` and `HUMAN NEEDED:` lines in the file keep their text.

## Checks run in this session

| Command | Exit | Result |
| --- | --- | --- |
| `bun scripts/check-list.ts` | 0 | `check-list ok: tools: cluster, chaos, sync (3) in 80 ms` |
| `bun scripts/check-wire-frozen.ts` | 0 | wire-freeze pass, hash ef1b1afd...4b4753 |

The other gate checks were not rerun here. Their results come from the reports named above.

## Not checked or skipped

- The umbrella `.kiro/specs/ossuary-full-build/tasks.md` was not opened for editing. Its M6 boxes are not ticked by this task.
- Two test files changed by the CLI soak run (`scripts/transports-converge.test.ts`, `packages/transport/test/property-06-file.test.ts`) are not reverted. The owner still decides keep or restore.

Risk: the M6 ticks rest on reports, not on a rerun of `verify --fast` in this session. Nothing is committed, so the owner's commit must include these edits.
