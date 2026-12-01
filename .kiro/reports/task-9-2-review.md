# Task 9.2: Gate M0 review (Requirements 8, 9, 10)

Reviewer: read only. No source, doc, config, tick or ledger was changed. Reports in `.kiro/reports/` were read as data only.

Overall: Gate M0 is NOT ready to pass. One criterion fails outright (8.1, `.kiro/settings/mcp.json` missing). Two others cannot be closed (10.9 Haiku not confirmed, 10.10 not yet written). The code checks are green.

## Command I ran myself

`bun run verify` in the repo root, exit code 0 (about 3 minutes):

```
step          result  seconds
wire-freeze   skip       0.00
format        pass       3.46
lint          pass      42.31
types         pass      96.17
unit tests    pass       3.47
build:visits  pass       9.65
build:tally   pass       9.19
e2e           skip       0.00
```

Also read myself: `git status --short` (16 untracked entries, none under `plan/`), `ls .kiro/unfreeze` (absent), `diff` of the two SKILL.md copies (same), a byte diff of each `docs/*.md` against `plan/*.md` (only the front matter and two "Back to README" lines removed). I did not re-run `bun install` (not in my allowed commands).

## Table

### Requirement 8

| Req | Evidence | Verdict |
| --- | --- | --- |
| 8.1 | steering has 6 files; agents has `sync-engineer`, `ui-builder`, `reviewer`; `.kiro/specs` has 7 folders; `skills/offline-first-sync/SKILL.md`, `progress.md` (starts `# Progress`), `evidence.md` (starts `# Evidence`) exist. `.kiro/settings/` does NOT exist (`ls` error). | FAIL (settings/mcp.json missing, so "garage disabled" cannot be shown) |
| 8.2 | `.kiro/hooks/ossuary.json`, `scripts/freeze-wire.sh`, `scripts/green-before-stop.sh`; `ls -l` shows `-rwxrwxr-x` on both | PASS |
| 8.3 | `ossuary.json` has 4 hooks: `properties-on-save` (PostFileSave, `FC_NUM_RUNS=50 bun test packages/core packages/transport`, matcher on `packages/(core\|transport)/src/*.ts`), `freeze-wire-constants`, `green-before-stop`, `resume-from-progress` | PASS on file content. Never seen firing in a live Kiro (evidence lines 100, 755, 887, 922: count 0) |
| 8.4 | `green-before-stop.sh` returns `decision:block` with the output on tries 1 and 2; `scripts/hooks.test.ts` (3 examples) passed in my verify | PASS by script test. No live Stop event seen |
| 8.5 | Same script, try 3 appends "verify still failing at stop after 3 tries" and exits 0; same test | PASS by script test. Counter lives in `/tmp/ossuary-stop-count` and is not reset per session (Finding 5) |
| 8.6 | `powers/ossuary-garage/{plugin.json,mcp.json,skills/offline-first-sync/SKILL.md}`; `diff` against `.kiro/skills/...` prints no difference | PASS |
| 8.7 | `AGENTS.md` and `.gitignore` exist; evidence says byte match with the Plan (task 6.5). `.gitignore` line 16 is a comment that names `.kiro` | PASS with an open Owner question (Finding 4) |
| 8.8 | 4 docs differ from `plan/*.md` only by front matter and the two "Back to README" lines. `docs/threat-model.md` exists with a one-paragraph intro, but it is longer than "section 8 plus one paragraph" | PARTIAL (Finding 7) |
| 8.9 | `LICENSE` line 1 `MIT License`, line 3 `Copyright (c) 2026 Michael Obubelebra Amachree` | PASS |
| 8.10 | Evidence lines 100-101 say no hook was seen and name the by-hand command. Evidence says the spec names `bun run verify` while the script runs `verify.ts --fast`; Owner has not ruled | PASS (rule followed), open question |

### Requirement 9

| Req | Evidence | Verdict |
| --- | --- | --- |
| 9.1 | Root `package.json`: name `ossuary`, private, type module, workspaces `packages/*`, `apps/*`, `tools/*`; scripts `dev:visits dev:tally test lint check verify soak e2e` all present; no `bun run a && b` | PASS. `soak` points to `scripts/soak.ts`, which does not exist yet (M6) |
| 9.2 | `eslint.config.js`, `prettier.config.js`, `.prettierignore`, `tsconfig.json` at root. tsconfig has strict, ESNext, bundler, ES2023, libs ES2023/DOM/DOM.Iterable, types bun, noEmit; includes packages, tools, scripts, e2e | PASS |
| 9.3 | `scripts/verify.ts` STEPS order: wire-freeze, format, lint, types, unit tests, build:visits, build:tally, e2e. My run printed them in that order. `wire-freeze` is an extra first step | PASS |
| 9.4 | Table printed with step, result, seconds. `wire-freeze` and `e2e` shown as `skip` | PASS |
| 9.5 | Code: `exitCodeFor` returns 1 on any fail; `scripts/verify.test.ts` ran in my unit tests. Earlier failing run (task-9-1.verify.txt) ended exit 1 | PASS |
| 9.6 | `--fast` skips steps with `slow: true` (builds, e2e). Covered by `verify.test.ts` | PASS (I did not run `--fast` myself) |
| 9.7 | `TEST_DIRS = packages, tools, scripts, apps`; `e2e` not in the list; e2e step only globs `e2e/**/*.spec.ts` | PASS. There are no app tests yet (they come in M4/M5) |
| 9.8 | Root dev deps: `fast-check`, `jsqr`, `@playwright/test`, `sharp`. core `valibot`; transport `uqr`; kit `svelte-idb`, `barcode-detector`, `valibot`; garage `tmcp`, `@tmcp/adapter-valibot`, `@tmcp/transport-stdio`, `valibot`; each app has the three `@ossuary/*` as `workspace:*`, `@faker-js/faker`, `valibot`, `@vite-pwa/sveltekit` | PASS. Apps also add `cn@^0.5.2`, not listed in the spec (Finding 8) |
| 9.9 | 4 `package.json` files: name, version 0.1.0, type module, private, exports to `./src/index.ts` (kit adds `svelte` condition), `check` script, `src/index.ts` present in all 4 | PASS |
| 9.10 | `task-9-1.md` says `bun install` exit 0, "no changes". Not re-run by me. My verify and builds ran on the installed tree | PASS on report evidence only |

### Requirement 10

| Req | Evidence | Verdict |
| --- | --- | --- |
| 10.1 | Evidence lines 275-277 quote `bunx sv@1.7.0 create ... --template minimal --types ts --no-add-ons --no-install` and the `add` call. Package names are `visits` and `tally` | PASS |
| 10.2 | `apps/visits/vite.config.ts`: `server` and `preview` `{ port: 5181, strictPort: true }` | PASS |
| 10.3 | `apps/tally/vite.config.ts`: port 5182, `strictPort: true`, both | PASS |
| 10.4 | No `svelte.config.js` in either app; adapter-static inside `sveltekit({...})` in `vite.config.ts`; `tsconfig.json` extends `$app/tsconfig`; no `$lib` import found in app source outside generated `ui/` (grep printed nothing); `package.json` `imports` has `#lib` | PASS |
| 10.5 | `components.json` by hand; 13 component folders in both apps; `src/lib/utils.ts` exports `cn` (re-export from the `cn` package) and the four helper types. Evidence.md has no entry for the `bunx shadcn-svelte@1.8.1 add ... -y -o --no-deps-install` call; only `.kiro/reports/task-8-1-8-2.md` says it ran | PARTIAL (Finding 3) |
| 10.6 | Both `layout.css` have `@source '../../../../packages/kit/src'`, `@theme inline` with `--color-*` mapping for every token in `:root` (including `--warning` in visits), and the token blocks. I did not compare numbers against `docs/ux.md` section 4 | PASS on structure. Token values not re-checked |
| 10.7 | Both `netlify.toml`: `command = "bun run --filter <app> build"`, `publish = "apps/<app>/build"`, `BUN_VERSION = "1.4.5"`; `bun --version` was 1.4.5 per `task-9-1.md` | PASS |
| 10.8 | My `bun run verify`: exit 0, no failed step, both builds `pass` (they run `bun run --filter visits build` and `tally`). `bun install` from `task-9-1.md` only | PASS (bun install not re-run by me) |
| 10.9 | 7 spec folders: yes. `.kiro/hooks` holds `ossuary.json` and the two scripts: yes. `git status` shows nothing under `plan/`: yes, but `plan/` is in `.gitignore` line 14, so this cannot show a change. Model_Smoke_Test records: present for all 3 agents (evidence lines 129, 157, 187), but each says no Haiku was confirmed | PARTIAL (Finding 2) |
| 10.10 | `.kiro/progress.md` has "Last Gate's suggested commit message: none yet". `chore: bootstrap monorepo and Kiro setup` is not written. That is correct until the Gate passes | NOT YET (not a defect) |

## Findings

| # | Severity | Finding | Where |
| --- | --- | --- | --- |
| 1 | BLOCKER | `.kiro/settings/mcp.json` and its folder do not exist. Req 8.1 fails and "garage disabled" cannot be proven. Needs the Owner: `mkdir -p .kiro/settings` then `cp plan/kiro/settings/mcp.json .kiro/settings/mcp.json`. Also `.prettierignore` already lists `.kiro/settings/`. | `.kiro/settings/` (absent); `.kiro/progress.md` HUMAN NEEDED line |
| 2 | HIGH | Haiku never confirmed for `sync-engineer`, `ui-builder` or `reviewer`. No `model:` field in any agent file. All M1 work that needs those agents waits for the Owner's Haiku ID, or approval to use the current model. Req 10.9 asks for a record per agent. The record exists, but it records a non-confirmation. This review itself ran in a worker session, not as the pinned `reviewer` agent. | `.kiro/agents/*.md`; `.kiro/evidence.md` lines 118, 129, 157, 187 |
| 3 | MEDIUM | Evidence file has no entries for tasks 6.2-6.7, 8.1-8.3 or 9.1 (grep for "Task 8", "task 8" finds nothing). Their proof sits only in `.kiro/reports/*.md`. The shadcn `add ... @1.8.1` command, the layout.css token work and the netlify values have no `.kiro/evidence.md` line. Gate closing needs a milestone summary there. | `.kiro/evidence.md` (ends at line 1038, task 7 final checks); `.kiro/reports/task-8-1-8-2.md`, `task-8-3.md`, `task-9-1.md` |
| 4 | MEDIUM | `.gitignore` line 16 names `.kiro` in a comment, so Req 1.6's literal "grep prints nothing" fails. The file matches the Plan (Req 8.7). `scripts/check-repo.ts` kiro-not-ignored passes. Owner has to choose. | `.gitignore:16` |
| 5 | MEDIUM | Hooks were never seen to fire live. Save, Session, Stop and Freeze are proven by file content and script tests only. `freeze-wire.sh` blocks any tool call whose JSON merely mentions `packages/core/src/wire.ts` (Req 5.1 says "targets"), and `.` in the grep matches any character. `green-before-stop.sh` keeps its count in `/tmp/ossuary-stop-count` and nothing resets it at session start, so a stale count can end retries early. Both are open Owner decisions. | `.kiro/hooks/scripts/freeze-wire.sh:7`; `.kiro/hooks/scripts/green-before-stop.sh:4`; `.kiro/progress.md` |
| 6 | MEDIUM | Req 8.10 names `bun run verify`, but the Stop hook runs `bun scripts/verify.ts --fast`. Evidence line 101 flags it. The Owner has not ruled. | `.kiro/evidence.md:101` |
| 7 | LOW | `docs/threat-model.md` is more than "section 8 plus a one-paragraph introduction". It adds a row ("Keys cannot be rotated"), rewrites two rows and adds a "four remaining limits" section. It differs from `plan/protocol.md` section 8. No decision is logged for it. | `docs/threat-model.md:12-21` |
| 8 | LOW | Both apps depend on `cn@^0.5.2` (the shadcn-ui package), which Req 9.8 does not list. It is on the shadcn-ui repo and MIT. `task-8-1-8-2.md` says it was added because the install did not bring it. Not recorded in `.kiro/evidence.md`. `tw-animate-css` is not installed, so dialog animation classes do nothing. | `apps/*/package.json`; `apps/*/src/lib/utils.ts:1` |
| 9 | LOW | e2e is `skip`: `e2e/` is empty and there is no `playwright.config.ts`, so `bun run e2e` would fail today. Req 9.4 allows the skip. | `e2e/`; root `package.json` script `e2e` |
| 10 | LOW | `powers/ossuary-garage/mcp.json` runs `tools/garage/src/server.ts`, which does not exist (only `index.ts`). `soak` points to a missing `scripts/soak.ts`. Both are M6 work. | `powers/ossuary-garage/mcp.json`; `package.json` |
| 11 | LOW | The docs link to `./decisions.md` and `./research.md`, which are not in `docs/`. Dead links. | `docs/protocol.md:4`; `docs/architecture.md:4` |
| 12 | INFO | There is no root `README.md`. Requirement 8 does not ask for one, and the review of README claims therefore has nothing to check. | repo root |
| 13 | INFO | `verify` shows `wire-freeze` and `e2e` as `skip`, which is not a pass. The unit tests do not yet cover `apps/`. | `scripts/verify.ts` |

## Docs claims with no entry in `.kiro/evidence.md`

No README exists. These claims in `docs/` have no evidence entry (none is expected until their milestone, but none exists now):

1. `docs/protocol.md:82`: `qr` profile "At most QR version 20" at ECC M, and the 600-byte sealed budget. Needs the M2 QR-version record (Req 12.4).
2. `docs/protocol.md:80-90`: the `qr-small`, `qr-large`, `file` and `sms` budgets and the SMS GSM-7 claim. No test result recorded.
3. `docs/protocol.md:29`: `MAX_OP_BYTES` 300 and `Replica.write` throws `OpTooLarge`. No test yet (the core package is empty).
4. `docs/protocol.md:63-68`: envelope layout, 36 bytes overhead, AES-GCM with associated data bytes 0 to 7. No test yet.
5. `docs/protocol.md:97`: file container magic `4F 53 53 46` and version `01`. No test yet.
6. `docs/protocol.md:112`: pairing link layout (8 + 32 + 4 + name, name at most 24 bytes). No test yet.
7. `docs/ux.md:38,68`: 200 ms skeleton delay and 150-200 ms motion. No measurement.
8. `docs/ux.md:85-88`: first-load JS at most 200 KB gzip, and under 3 s cold start on the Redmi Note 10S. No size or timing recorded (the Gate M4/M5 bundle-size records are not due yet).
9. `docs/data-model.md:83`: the 400 KB faker chunk limit. No size recorded.
10. `docs/data-model.md:24-57`: UTF-8 byte limits for each field. No schema or test yet.
11. `docs/threat-model.md:3-21`: every "Yes" row (AES-GCM, GCM tag fail, replay harmless, circle tag, clock-drift 24 hours). No test yet, since core is not built. The "No" rows are stated limits and need no proof.
12. M0 work with no entry: shadcn add result (13 components, both apps), layout.css token work, netlify files and `BUN_VERSION`, LICENSE, AGENTS.md and `.gitignore` byte checks, the 9.1 gate run (see Finding 3).

## Not checked

I did not run `bun install`, `verify --fast`, `bun test` alone, or the dev servers. I did not compare token values with `docs/ux.md` section 4, nor `AGENTS.md` and `.gitignore` byte for byte against the Plan (I relied on evidence for those two). I did not open the 88 shadcn files.
