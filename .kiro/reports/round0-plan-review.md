# Round 0 plan review (read only)

## 1. Hidden dependencies
- 6.3 tests `scripts/copy-specs.ts` from 6.2 (tasks.md:126-133). Run 6.3 after 6.2.
- 8.2 reads `docs/ux.md` section 4 (tasks.md:185). `docs/` is empty now. 6.6 makes it. 8.2 needs 6.6 first.
- 8.1 `add` writes under apps/*. It can reopen the format/lint failure that the apps fix closes. Run the apps fix after 8.1, or recheck it.
- 9.1 needs 6.7 (LICENSE), 6.5 (AGENTS.md) and 6.2 (seven spec folders). progress.md:15 says check-repo fails until 6.7.

## 2. Shared-file collisions
- tasks.md box ticks: every item ticks its own box in ONE file, `.kiro/specs/ossuary-full-build/tasks.md` (tasks.md:30 rules). Parallel workers will overwrite each other.
- progress.md is rewritten after every task (tasks.md:30). Same clash.
- evidence.md is append only (.prettierignore). Parallel appends can interleave.
- 6.5 only checks .gitignore. Nothing in 6.x edits it. The Owner decision on line 16 is open.
- Apps fix and 8.1/8.3 both write under apps/visits and apps/tally.

## 3. Wrong premises
- "Items by file": 6.2 also runs the real copy into `.kiro/specs`. Hooks and prompts guard `.kiro/`.
- tasks.md already ticks 2.2 and 2.4 as [x] (tasks.md:56-75). progress.md says `.kiro/settings/mcp.json` is missing and the agents have no `model:` field. `ls .kiro/settings` fails. The ticks are not true.
- Sub-agents "wait for an owner decision": true (progress.md:30-34, no Haiku ID). Round 2 task 9.2 needs `reviewer`, so it is blocked too.
- `bun run verify` (tasks.md:194): check package.json has the script. Not checked by me.
- `.kiro/reports/` did not exist. I made it for this file only.

## 4. Can Gate M0 pass?
No, not as things stand:
- progress.md:17 verify fails on format and lint in apps/. The apps fix may cure it.
- progress.md: `.gitignore` line 16 comment. 9.1 re-runs the 1.1 check, which fails. Owner decision. Plan file has the same line, so 6.5 cannot cure it.
- mcp.json missing (Owner copy). 9.1 and 2.2 need it.
- 9.2 needs `reviewer`. It is blocked until the Owner gives a Haiku ID or approves a fallback.
- 9.3 "continue to M1" then hits the same Haiku block.
- Hook issues (freeze-wire grep, /tmp counter) are not Gate blockers but can block stops.

## 5. Rule risks
- "tasks.md unchanged": 6.2 hashes every file in `ossuary-full-build` (tasks.md:128). Ticking boxes in tasks.md changes it. Progress.md:7 says task boxes are left for the orchestrator. Any worker that ticks breaks Property 1 and Req 1.4. Plan: workers must not tick. Rule text says tick, so the rules conflict. The conductor must decide.
- Hash must be taken once, before any tick. Not per worker.
- Never commit: the repo has no commits and everything is untracked. A worker running `git add` or `git stash` is a risk. Say so in each brief.
- 6.2 copy must merge, never `rm -rf .kiro/specs` (milestones.md:92).
- Hook files and `.kiro/settings` writes need Owner approval. Unattended workers will be denied.
