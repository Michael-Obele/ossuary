# M8 final checks (release-finish 5.1 and 5.2)

Date: 2026-11-27, about 14:31 to 14:45 WAT. Nothing committed, pushed or deployed. No source, tasks.md, mcp.json or plan/ files were edited.

## 1. Full verify (task 5.1)

Command: `bun run verify` (runs `bun scripts/verify.ts`, full pipeline). Run twice. The second run is the one recorded here.
Log: `/home/node/Documents/GitHub/ossuary/.kiro/reports/m8-verify.log`
Exit code: 0

| step         | result | seconds |
| ------------ | ------ | ------- |
| wire-freeze  | pass   | 0.02    |
| format       | pass   | 7.59    |
| lint         | pass   | 120.61  |
| types        | pass   | 52.79   |
| unit tests   | pass   | 16.45   |
| build:visits | pass   | 18.45   |
| build:tally  | pass   | 18.31   |
| e2e          | pass   | 56.54   |

The first run (exit 0 by its step table) matched this one. Per-test counts are not printed by verify; the unit test step reports pass only.

## 2. E2E (task 5.1 and item 2 of the brief)

Command: `bun run e2e`
Log: `/home/node/Documents/GitHub/ossuary/.kiro/reports/m8-e2e.log`
Exit code: 0
Result: 8 passed, 0 failed (Playwright, chromium, 37.5 s). Tests: contrast for both apps, offline routes for Visits and Tally, two-device text sync for Visits and Tally.

## 3. Task counts from tasks.md (grep of [x] and [ ])

| spec                    | ticked [x] | open [ ] | partial [~] |
| ----------------------- | ---------- | -------- | ----------- |
| garage-and-lab          | 18         | 4        | 0           |
| ossuary-full-build      | 67         | 78       | 0           |
| release-finish          | 0          | 18       | 0           |
| sync-core               | 27         | 2        | 0           |
| tally-app               | 13         | 6        | 0           |
| transport-and-kit       | 11         | 7        | 0           |
| visits-app              | 24         | 1        | 0           |

Top-level tasks in ossuary-full-build that are ticked: 1 to 5, 7 (M0 parts), 13 (M2). The rest are open in the file. progress.md records gates M3 to M6 as passed, so the boxes lag the progress file. The conductor ticks boxes. release-finish 5.1 and 5.2 stay unticked here.

## 4. Gaps seen while writing this report

- `.gitignore` line 16 is the comment `# Do not ignore .kiro or anything under it. The contest rules require it.` `grep -n "\.kiro" .gitignore` prints it. Owner decision still open.
- `.kiro/settings/` does not exist, so `.kiro/settings/mcp.json` is missing. Task 8.1 copy and the garage flip for 21.10 need the owner.
- No `.kiro/evidence.md` entry in the repo lists the UNKNOWNs (SMS from the installed PWA, scan rates). The grep for UNKNOWN in `.kiro` found none in evidence.md.
- No `HEAD` commit exists yet on main. Everything is untracked.

## 5. Commands for the owner

```
cd /home/node/Documents/GitHub/ossuary
bun install
bun run verify
bun run e2e
git status
git add -A
git commit -m "feat: Ossuary skeleton with Visits and Tally apps"
```

Then complete the open owner steps in `.kiro/progress.md` (mcp.json copy, garage flip, .gitignore comment).

Not checked: browser run of the built apps on a device, the owner checkpoints 26 to 33, and the live MCP check for 21.10.
