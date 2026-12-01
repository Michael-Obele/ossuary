# M6 task 21.12: read-only review of Gate M6 against garage-and-lab

Date: 2026-11-27, started 11:44 WAT, budget 40 minutes. Reviewer: kirocrew-worker, reviewer role from `.kiro/agents/reviewer.md`.
Scope: the requirements in `.kiro/specs/garage-and-lab/requirements.md`, checked against the code, tests and the M6 reports in `.kiro/reports/`.
Only this file was written. No edit to tasks.md, evidence.md, progress.md, source or config. No commit, no push.

## Verdicts

Pass means the code and a test or report prove the requirement. Fail means the requirement is not met as written. Not yet proven means the proof is missing or waits on the owner.

| Req | Requirement (short) | Verdict | Proof or gap (file and line, or report) |
| --- | --- | --- | --- |
| 1.1 | SimCluster holds 2 to 8 replicas on MemoryStore, own device id, injectable clock, one circle key | Pass | `packages/core/src/sim.ts` 161 to 186: range check at 163, MemoryStore at 178, shared clock at 171 |
| 1.2 | write, remove, digest, converged | Pass | `packages/core/src/sim.ts` 198, 203, 213, 218 |
| 1.3 | Requests and responses are real sealed chunks through SimNetwork | Pass | `packages/core/src/sim.ts` 227 to 252 use `makeRequest`, `makeResponse`, `readPacket` |
| 1.4 | Seedable, exact replay | Pass | `sim.ts` 11 (mulberry32), 166 (seed), 185; `packages/core/test/sim-property-01-replay.test.ts` |
| 2.1 | drop, duplicate, reorder as 0 to 100, applied to every chunk | Pass | `sim.ts` 53 to 58 (RangeError outside 0 to 100), 80 to 91 (drop, duplicate on every send), 107 (reorder). Property 2 caps drop at 70 (`packages/core/test/sim-property-02-convergence.test.ts`), so 71 to 99 is not tested |
| 2.2 | partition blocks groups, heal removes all | Pass, with a note | `sim.ts` 72 to 78, 115 to 117. A cut holds chunks until heal and does not drop them (deviation in `.kiro/reports/m6-21-1.md`). Property 3 proves no cross-group delivery |
| 2.3 | Counters for sent, dropped, duplicated, delivered | Pass | `sim.ts` 46, 60 to 62, 81 to 99; exposed by `tools/garage/src/tools/chaos.ts` 75 to 81; `sim-property-04-counters.test.ts` |
| 2.4 | Fixed seed gives identical drops, duplicates, reorders | Pass | `sim.ts` 11 to 20, 48 to 49; `sim-property-01-replay.test.ts` |
| 3.1 | `tools/garage/src/server.ts` with tmcp, Valibot adapter, stdio transport, instructions | Pass | `tools/garage/src/server.ts` 1 to 3 (imports), 9 to 17 (instructions), 25 to 33 (server), 61 to 62 (stdio) |
| 3.2 | Exactly three tools with action enums: cluster, chaos, sync | Pass | `server.ts` 34 to 57 (three `server.tool` calls); enums in `tools/garage/src/tools/cluster.ts` 18 to 22, `chaos.ts` 17 to 20, `sync.ts` 16 to 19 |
| 3.3 | sync exchange runs one request and response through the chaos settings and returns the apply report | Pass | `tools/garage/src/tools/sync.ts` 64 to 74 return `applied` and `duplicate` from `SimCluster.exchange` |
| 3.4 | sync settle runs all pairs until no change or round limit (default 50), returns round count | Pass | `sync.ts` 16 to 25 (maxRounds 1 to 50), 47 to 56; `sim.ts` 258 to 269 |
| 3.5 | assert_converged returns `{ converged, digests, differences }`, differences lists up to 10 field entries that differ | Fail | `tools/garage/src/tools/sync.ts` 85 to 97 list replicas whose digest differs from replica 0, not field entries. The code comment at 88 to 89 says so. `tools/garage/test/scenario.test.ts` 66 to 80 checks the replica shape. See blocker 1 |
| 3.6 | Valibot validation on every input; plain error text, never a stack trace | Pass, with a gap | Schemas in `cluster.ts` 18 to 31, `chaos.ts` 17 to 27, `sync.ts` 16 to 25; handler try and catch at `cluster.ts` 53 to 61, `chaos.ts` 30 to 38, `sync.ts` 31 to 39. Handler-level plain text: `scenario.test.ts` 47. Gap: a bad action value is rejected by tmcp before the handler, which returns tmcp's own schema list (`.kiro/reports/m6-21-2.md`, deviation 2). See blocker 6 |
| 3.7 | tools/list answers over stdio within 2 seconds | Pass | `scripts/check-list.ts` 3 to 6 (2000 ms limit). Run this session: `check-list ok: tools: cluster, chaos, sync (3) in 69 ms`, exit 0. Earlier runs: 76, 93, 85, 101, 117 ms in `.kiro/reports/m6-21-2.md`, `m6-21-3-4.md`, `m6-21-11-gate.md` |
| 4.1 | Two devices side by side with host collections and demo generator, and a packet strip between them | Fail (layout) | `packages/kit/src/components/NetworkWeather.svelte`: device panels in a two column grid (around line 160), each listing up to 8 host records (171). The packet strip sits under both panels (around 181), not between them. See blocker 3 |
| 4.2 | Sliders for drop, duplicate, reorder; Cut the link toggle; two add buttons; seed field; Run; Reset | Pass | `NetworkWeather.svelte` sliders around 207, 218, 227; Reset 263; Cut the link 247; Add a record on A and B 250 and 253; seed 256 to 259; Run 267 to 270 |
| 4.3 | Packet tiles: fade when dropped, double when duplicated, swap when reordered | Fail | Tile kinds at `NetworkWeather.svelte` 153 to 156: moving, lost (faded, dashed), copied (one ringed tile, not two). Reorder is not drawn at all. The strip counts only lost and repeated chunks (`.kiro/reports/m6-21-5.md`, deviations). See blocker 2 |
| 4.4 | Each device digest (first 6 hex) and a "Both devices agree" or "Devices differ" status with words and an icon | Pass | `packages/kit/src/network-weather.ts` 39 (`shortCheck`), 48 to 52 (`agreement`, words and icon); `NetworkWeather.svelte` 167 (check code), 199 to 200 (icon and text). The label reads "Check code", not "digest" (plain words choice, `.kiro/reports/m6-21-5.md`) |
| 4.5 | After the link is restored and the run ends, devices agree | Pass | Browser proofs: `.kiro/reports/m6-21-5.md` (drop 40, codes eef601 and eef601); `.kiro/reports/m6-21-6.md` (Visits 6a9f19 and 6a9f19, Tally 4aaab9 and 4aaab9); `.kiro/reports/m6-21-11-gate.md` and `m6-21-11-lab-check.json` (both apps at drop 40 and after restore). The 4.2 cut effect is not visible in those runs: the cut round also showed "Both devices agree" (`m6-21-11-gate.md`) |
| 4.6 | prefers-reduced-motion shows counts instead of moving tiles | Pass | `NetworkWeather.svelte` 144 to 145 (matchMedia), 187 (tiles hidden when reduced), 193 to 195 (counts line). Browser check: 4 tiles at normal motion, 0 at reduced (`m6-21-5.md`) |
| 4.7 | /lab in both apps: near-black theme, monospace labels, link to the repo | Pass | `apps/visits/src/routes/lab/+page.svelte` 29 to 49 (font-mono, repo link at 35), 51 to 74 (oklch 0.13 background). `apps/tally/src/routes/lab/+page.svelte` differs only in its demo import and copy. Browser check of both: `.kiro/reports/m6-21-11-gate.md` |
| 5.1 | Power in `powers/ossuary-garage/` with plugin.json, mcp.json, SKILL.md; valid for the Agent Plugins format | Not yet proven | Files exist: `powers/ossuary-garage/plugin.json` (required fields checked in `.kiro/reports/m6-21-3-4.md`), `mcp.json` (one stdio server `garage`, no `disabled` key), `skills/offline-first-sync/SKILL.md`. Not validated against the remote schema (`m6-21-3-4.md`, "Not checked") |
| 5.2 | Same skill at `.kiro/skills/offline-first-sync/SKILL.md` | Pass | `cmp .kiro/skills/offline-first-sync/SKILL.md powers/ossuary-garage/skills/offline-first-sync/SKILL.md` exit 0 this session |
| 5.3 | `.kiro/settings/mcp.json` entry for garage enabled once tools/list passes | Not yet proven (waiting on owner) | tools/list check passes (3.7). `.kiro/settings/` and `mcp.json` do not exist (`ls` this session). The owner must create the folder, copy `plan/kiro/settings/mcp.json`, and set `"disabled": false` for garage. This is the 21.10 live MCP check. It is waiting on the owner, not failing. Line in `.kiro/progress.md` and `.kiro/reports/m6-21-3-4.md` |
| 6.1 | `scripts/soak.ts`: core properties, FC_NUM_RUNS default 5000, random partitions, summary, exit 1 with shrunk counterexample | Pass | `scripts/soak.ts` 4 (default 5000), 8 to 12 (18 property files), 22 to 34 (child bun test, output inherited so counterexamples print), 36 to 44 (summary, exit 1 on failure). Runs: 5000 each, PASS, 225.1 s (`.kiro/reports/m6-21-8-soak-script.md`) and PASS, 144.7 s (`m6-21-9-soak-verify.log`). Run 1 failed on the 5 s default timeout, not on a property (`m6-21-8-soak.md`) |
| 6.2 | Headless kiro-cli soak; result SHALL be recorded in `.kiro/evidence.md` | Fail (record missing) | The run passed: exit 0 (`.kiro/reports/m6-21-9-cli-soak.md`, log `.kiro/reports/m6-21-9-cli-soak.log`). `.kiro/evidence.md` (1258 lines) has no M6 entry: a search for m6, garage, soak and check-list found none. The CLI also edited two test files outside its scope (blocker 4) |

## Blockers

1. Req 3.5. `assert_converged` returns replicas, not field entries. Fix needs a field-level accessor in `packages/core` (the code comment names it), or a ruling that the spec wording changes. Conductor decides.
2. Req 4.3. Reorder is not drawn, and duplicate is one ringed tile, not a doubled tile. Fix the component or amend the spec wording. Conductor decides.
3. Req 4.1. The packet strip sits below the device panels, not between them. Small layout fix in `NetworkWeather.svelte`, or a ruling that "between" means the strip sits between the panels' content.
4. Req 6.2. The CLI soak result is not in `.kiro/evidence.md`. The CLI also changed `scripts/transports-converge.test.ts` (`fill` parameter type) and `packages/transport/test/property-06-file.test.ts` (`expect<unknown>`). Both edits are type-only and their tests pass (`m6-21-9-cli-soak.md`). Keep or restore by hand: conductor decides. No original copy exists because the repo has no commits.
5. Req 5.3 and the live MCP check (21.10). Waiting on the owner: create `.kiro/settings/`, copy `plan/kiro/settings/mcp.json`, set garage to enabled, reload MCP. Not a failure.
6. Req 3.6 gap, minor. The tool boundary returns tmcp's schema list for a bad action, not the plain handler text. Not a stack trace. Decide whether this counts as plain text.
7. Req 5.1, minor. `plugin.json` has not been checked against the Agent Plugins schema at agent-plugins.org.

## Other notes

- tasks.md (not edited here): boxes 2.4, 3.2, 6.2 and 7.1 are open, and parent boxes 1 to 6 are open while their subtasks are ticked. The conductor owns those ticks.
- Gate M6 (`.kiro/reports/m6-21-11-gate.md`) failed `verify --fast` at the time. `.kiro/reports/m6-gate-blockers-fix.md` reports a pass after three fixes: a stray script deleted, one `!` removed in `packages/kit/test/ossuary.test.ts`, and `skipLibCheck` added to the root `tsconfig.json`. I did not rerun `verify --fast`.
- Property 2 tests drop only up to 70. This is a coverage gap, not a failure of Req 2.1.

## Commands run this session

| Command | Exit | Result |
| --- | --- | --- |
| `git log origin/main` | 128 | Repo has no commits on main, so no base to diff against |
| `ls .kiro/specs/garage-and-lab/ .kiro/reports/` | 0 | Spec files and M6 reports present |
| `ls .kiro/settings/` | 2 | Folder missing |
| `cmp` of the two SKILL.md copies | 0 | Identical |
| `bun test tools packages/core/test/sim` | 0 | 13 pass, 0 fail |
| `bun scripts/check-list.ts` | 0 | tools/list ok, 69 ms |
| Reads of source, reports, `evidence.md`, `progress.md` | 0 | Used for every verdict above |

Not checked: a fresh soak run (the recorded logs were used), `bun run verify`, the browser checks (recorded results were used), and the Agent Plugins schema.

Risk: nothing committed or pushed. The review found no security issue. Its only write is this file.
