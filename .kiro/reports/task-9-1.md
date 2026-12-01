# Task 9.1: Gate M0 checks, run in this session

Overall: Gate M0 is NOT clean. Step 2 fails (format and lint). Nothing was changed.

| # | Check | Verdict |
| - | ----- | ------- |
| 1 | bun install | pass |
| 2 | bun run verify | FAIL |
| 3 | app builds | pass |
| 4 | specs and hooks | pass |
| 5 | git status plan/ | pass |
| 6 | .kiro/unfreeze absent | pass |
| 7 | check-repo | pass |
| 8 | TypeScript 6.x | pass |
| 9 | .gitignore .kiro grep | as expected (see below) |
| 10 | Model_Smoke_Test records | records exist for all three (differs from expectation) |

## 1. bun install
Command: `bun install`. Exit 0.
Last lines: `Checked 253 installs across 316 packages (no changes) [2.96s]`
Verdict: pass.

## 2. bun run verify
Command: `bun run verify`. Exit code 1 (`error: script "verify" exited with code 1`). Full output: `.kiro/reports/task-9-1.verify.txt`.

```
step          result  seconds
wire-freeze   skip       0.00
format        fail       5.73
lint          fail      47.67
types         pass      81.07
unit tests    pass       3.67
build:visits  pass      11.67
build:tally   pass      10.71
e2e           skip       0.00
```

- format: `Code style issues found in 88 files`, all under `apps/*/src/lib/components/ui` (shadcn files).
- lint: 6 errors, all in generated shadcn files in both apps:
  - `ui/button/button.svelte` 63:3 `svelte/no-navigation-without-resolve`
  - `ui/input/input.svelte` 14:3 two `@typescript-eslint/no-unsafe-assignment`
- wire-freeze skip: `packages/core/src/wire.ts` does not exist yet (M1).
- e2e skip: no `*.spec.ts` under `e2e` yet. Not a Playwright browser problem. It was never run.
- Needs an owner decision: how to treat generated shadcn files (prettier-ignore and eslint-ignore them, or format and fix them). Not changed here.
Verdict: fail.

## 3. Builds
- `bun run --filter visits build`: exit 0 (`Wrote site to "build"`).
- `bun run --filter tally build`: exit 0 (`Wrote site to "build"`).
Verdict: pass.

## 4. Specs and hooks
- `ls .kiro/specs | wc -l` = 7: garage-and-lab, ossuary-full-build, release-finish, sync-core, tally-app, transport-and-kit, visits-app.
- `.kiro/hooks`: `ossuary.json` (hooks file), `scripts/`.
- `.kiro/hooks/scripts`: `-rwxrwxr-x freeze-wire.sh`, `-rwxrwxr-x green-before-stop.sh`. Both executable.
Verdict: pass.

## 5. git status
`git status --short | grep -c plan/` = 0. Listed: `.gitignore`, `.kiro/`, `.prettierignore`, `AGENTS.md`, `LICENSE` and others (16 lines, all untracked, none under `plan/`). `.gitignore` line 14 is `plan/`.
Verdict: pass.

## 6. .kiro/unfreeze
`ls -la .kiro/unfreeze`: `No such file or directory` (rc 2). Absent.
Verdict: pass.

## 7. check-repo
Command: `bun scripts/check-repo.ts`. Exit 0. `checks failed: 0 of 10` (kiro-not-ignored, no-commit-before-submission, license, two apps, no-unfreeze-file, third-party, no-zod, no-on-directive, no-em-or-en-dash, no-server-routes all pass).
Verdict: pass.

## 8. TypeScript
`bunx tsc --version` = `Version 6.0.3`. `bun.lock` line 699: `typescript@6.0.3`.
Verdict: pass.

## 9. .gitignore starting-state check (from 1.1)
`grep -n "\.kiro" .gitignore` printed one line, not nothing:
`16:# Do not ignore .kiro or anything under it. The contest rules require it.`
This is the known open item (a comment, not an ignore rule). `.gitignore` not edited. The other 1.1 checks: `bun --version` = 1.4.5, origin = `https://github.com/Michael-Obele/ossuary.git`, `git log` = `fatal: ... 'main' does not have any commits yet`, `plan/` listed on line 14. (`check-repo` kiro-not-ignored also passes.)
Verdict: matches the known open item; the literal "prints nothing" test does not hold.

## 10. Model_Smoke_Test records
`grep -n Model_Smoke_Test .kiro/evidence.md` found headings:
- line 129 `## Model_Smoke_Test: sync-engineer`
- line 157 `## Model_Smoke_Test: ui-builder`
- line 187 `## Model_Smoke_Test: reviewer`
(also a mention on line 118 and line 537). This differs from the expected "none". Each record says there is no `model:` field and no Haiku ID, so Haiku was NOT confirmed for any agent. A record exists for each; Haiku confirmation does not.
Verdict: records present for all three. Haiku unconfirmed (owner must supply the ID).

## Not done
No tick in tasks.md, no edit of progress.md, evidence.md, .gitignore or source. No git write commands. The report's extra file `task-9-1.verify.txt` holds the raw verify output.
