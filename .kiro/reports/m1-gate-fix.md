# M1 gate fix: evidence for 11.1 to 11.5 and sync-core ticks

## Lines added to `.kiro/evidence.md`
Appended after line 1164 (1164 lines before, no earlier line edited): a blank line, the heading `## Milestone M1 entries, tasks 11.1 to 11.5`, an intro line, and one entry each for tasks 11.1, 11.2, 11.3, 11.4 and 11.5. Counts and exit codes are copied from `m1-11-1-to-11-3.md`, `m1-11-4.md` and `m1-11-5.md`:
- 11.1: guard exit 0, check exit 0. No test count in the source report.
- 11.2: shell append to wire.ts NOT BLOCKED, hook did not fire, guard exit 1 then 0 after restore.
- 11.3: write tool edit NOT BLOCKED, hook did not fire, guard exit 1 then 0 after restore.
- 11.4: `bun test packages/core` exit 0, 12 pass, 0 fail, 3 files. Check, prettier, eslint, guard exit 0.
- 11.5: `bun test packages/core` exit 0, 35 pass, 0 fail, 5 files. Check, prettier, eslint exit 0.

## Boxes ticked in `.kiro/specs/sync-core/tasks.md` (27)
1, 1.1, 1.2, 2, 2.1, 2.2, 2.3, 3, 3.1, 3.2, 3.3 (proof: 11.1, 11.4, 11.5 reports).
4, 4.1 to 4.5, 5, 5.1 to 5.4, 6, 6.1, 6.2 (proof: evidence.md entries for 11.6 to 11.10, tests exit 0, 74 pass at 11.10).
7.1, 7.2 (proof: evidence.md entry 11.11: tests, FC_NUM_RUNS=1000, tsc, prettier, eslint exit 0; counts recorded).

## Boxes left open
- 7.3: needs a commit message and the M1 done mark in `progress.md`, which this item may not touch.
- 7 (parent): open because 7.3 is open.

## Exit codes (this session)
- `bun scripts/check-wire-frozen.ts` from repo root: exit 0 (pass, sha256 ef1b1afd...4b4753).
- No tests or builds re-run; all other codes are copied from earlier reports.

## Not touched
packages/, wire.ts, .kiro/settings, hooks, progress.md. No commit or push.
Not checked: the Freeze_Hook still has no real firing log line (Requirements 5.1 and 29.13 stay unmet by the hook here).
