# Evidence

## Decisions

This file only grows by appending. Each later decision goes under a new heading that starts with "Decisions" and names its task.

- Task 1.2, Requirement 29 wins over the Plan. Several Plan statements name Haiku as the builder. The Builder runs on the Owner's Sonnet or Opus model (Requirement 29.1, and the Owner's rule in Open item 20). Requirement 29.2 and Open item 21 say this spec wins, so the Plan is not edited.
- Task 1.2, the Builder model name and the Haiku model ID are recorded as "not provided". Neither appears in the repository, the Plan's agent files or the Progress_File. The Plan's "Claude Haiku 5.5" is a display name, not an ID, so it is not used as one.
- Task 1.2, the Progress_File keeps the HUMAN NEEDED line from task 1.1 word for word. The status lines sit above it under a Blockers heading.
- Task 1.2, the two ledgers are not run through `bunx prettier --write`, because Prettier is not installed until task 5.4.
- Task 1.2, the design's default stands: the Builder carries out M0 and M8, and `ui-builder` stops at M7. The Owner has not chosen the alternative (Open item 22).
- Task 1.2, `.gitignore` is not edited. Its comment that names `.kiro` is the failure that the task 1.1 HUMAN NEEDED line reports, and the Owner decides it.

## Task 1.1: starting-state checks

Output of task 1.1, recorded verbatim (Requirement 1.7):

```
$ bun --version
1.4.5
exit 0

$ git remote get-url origin
https://github.com/Michael-Obele/ossuary.git
exit 0

$ git log
fatal: your current branch 'main' does not have any commits yet
exit 128

$ grep -n "plan" .gitignore
14:plan/
exit 0

$ grep -n "\.kiro" .gitignore
16:# Do not ignore .kiro or anything under it. The contest rules require it.
exit 0
```

Verdicts from task 1.1: checks 1, 2, 3 and 4a passed. Check 4b failed, because `.gitignore` line 16 is a comment that names `.kiro`. The HUMAN NEEDED line for it is in `.kiro/progress.md`.

Re-observed in task 1.2 with the same five commands. The output matched the block above line for line.

## Task 1.2: model records (Requirements 29.2, 29.3)

- Builder model name, as the Owner wrote it: not provided.
- Claude Haiku model ID, as the Owner wrote it: not provided. Task 2.4 needs it. The HUMAN NEEDED line for it is in `.kiro/progress.md`.
- Where checked: the instructions for task 1.2, `.kiro/progress.md`, every file under `plan/` (searched for haiku, sonnet and opus), and the front matter of `plan/kiro/agents/*.md`. None of the three Plan agent files has a `model:` field.
- No model name or ID above was guessed. The Plan's display name "Claude Haiku 5.5" is not an ID, and it is not recorded as one.

## Plan statements that conflict with Requirement 29

Requirement 29 puts the Builder on the Owner's Sonnet or Opus model and each Sub_Agent on a Haiku model. Requirement 29 wins over each statement below (Requirement 29.2, Open item 21). This file does not edit the Plan.

Named in the task:

1. `plan/milestones.md`, line 13, the opening: "The builder is Claude Haiku 5.5 inside Kiro IDE ..."
2. `plan/human-checklist.md`, line 19, step H3: the model "Claude Haiku 5.5", and "Haiku starts M0."
3. `plan/human-checklist.md`, line 41, the credits note: "Credits: Haiku 5.5 costs 0.06x of Auto per request up to 100K tokens, so 4,000 credits is far more than the build needs." This estimate assumed Haiku throughout (Open item 23).
4. `plan/README.md`, line 77, next step 2: "open it in Kiro with Haiku 5.5 in Autopilot".
5. `plan/kiro-usage.md`, line 17, the honest account: "Haiku 5.5 executed them in Kiro IDE, task by task."

Found by searching the whole Plan. Open item 21 supersedes these in the same way:

6. `plan/milestones.md`, lines 20, 21 and 23: the schedule names Haiku for M0, for M1, M2 and the start of M3, and for M3 to M8.
7. `plan/README.md`, lines 37 and 38 (D15 and D16): Haiku runs builds and dev servers, and Haiku does not commit.
8. `plan/human-checklist.md`, lines 13, 17, 22, 24, 36 and 40: the job split ("Everything else is Haiku's job"), H1, H6, H8, a troubleshooting heading and one troubleshooting bullet.
9. `plan/kiro-usage.md`, line 27: the steering row names "Haiku's behaviour".
10. `plan/submission.md`, line 50: the README heading says "Haiku writes it in M8". The design gives M8 to the Builder.
11. `plan/journey.md`, line 30: the heading "Automated evidence (Haiku)". Requirement 29.11 leaves gate checks with the Builder.

Not a conflict:

- `plan/research.md`, line 115, and `plan/sources/kiro.md`, lines 177, 245 and 246: Haiku prices and the `model` field example. These give prices and field formats, not the builder's model.
- `plan/kiro/agents/*.md`: no model names. Their descriptions give the milestones: sync-engineer M1 and M2, ui-builder M3 to M7, and reviewer at every gate.

## Role assumptions from the design (Open item 22)

- The Builder is the IDE's default chat agent under the Owner's Sonnet or Opus model. It has no custom agent file, so `.kiro/agents/builder.md` is not created. Source: the Roles table and the "Assumption, Builder's identity" paragraph in `.kiro/specs/ossuary-full-build/design.md`.
- The Builder carries out M0 and M8 itself. Source: the design's Roles table ("performs M0 and M8 itself"). Open item 22 says the Owner has not confirmed this default.
- `ui-builder` stops at M7. Source: the design's delegation diagram (M3 to M7) and `plan/kiro/agents/ui-builder.md` ("Use for milestones M3 to M7"). Open item 22 notes that the `release-finish` task list also names `ui-builder` for M8, which is a disagreement inside the Plan.

Correction to the second bullet above, written in task 1.2: Open item 22 asks the Owner which default they prefer. It does not record a choice. The Builder-does-M0-and-M8 default therefore stands as unconfirmed.

## Task 2.2: MCP settings check

Three steps, each run in this session (Requirements 8.1, 2.6):

- Step 1, read `.kiro/settings/mcp.json`: FAIL. The read reported "Path does not exist". The listing of `.kiro` shows only `evidence.md`, `progress.md` and `specs`, so the folder `.kiro/settings` does not exist. The plan copy at `plan/kiro/settings/mcp.json` read fine.
- Step 2, `garage` declared with `"disabled": true` in `.kiro/settings/mcp.json`: FAIL. `grep` reported "No such file or directory" with exit code 2, so the flag could not be seen. The plan copy declares `garage` on line 3 and `"disabled": true` on line 6.
- Step 3, byte comparison with `cmp`: FAIL. `cmp .kiro/settings/mcp.json plan/kiro/settings/mcp.json` reported "No such file or directory" with exit code 2, so the two files do not match. The sha256 of the plan copy is 4a47a4cf37b554eb745e81fdd9e4eb384cd8caf82a44cf9014d53eeeb8e3bbe1.

Action: a HUMAN NEEDED line in `.kiro/progress.md` asks the Owner to run `mkdir -p .kiro/settings` and then the exact `cp` command, because `cp` does not create a missing folder. No file was created, edited or deleted under `.kiro/settings`.

## Decisions, task 2.3

- Task 2.3, matcher fix. The matcher of `freeze-wire-constants` in `.kiro/hooks/ossuary.json` changed from `"write|fs_write|str_replace|fs_append"` to `"write"`, as the design's Hooks section asks (Finding, matcher fix). The old value contains `|`, so Kiro read it as an unanchored regex, and that regex does not match `delete_file`. Kiro's hook types doc (kiro.dev/docs/hooks/types.md, Pre Tool Use) defines `write` as the built-in file write category and gives the write family as `^(fs_write|fs_append|str_replace|delete_file)$`. The doc does not print the full tag list, so `str_replace` and `fs_append` coverage under `write` is confirmed from that example and not yet by a live firing.
- Task 2.3, the three files are byte copies of their `plan/kiro/hooks` sources (`cmp` matched), except for the one matcher line in `ossuary.json`. Both scripts are executable (`test -x` passed) and pass `bash -n`.
- Task 2.3, `bunx prettier --write` was not run on the copies. Prettier is not installed until task 5.4, and this task installs nothing. Format `.kiro/hooks/ossuary.json` once Prettier is available.
- Task 2.3, hook firings: none seen in this session, so the count is 0. When this task began, `.kiro/hooks` did not exist, so the Session_Hook could not have run from this file. The Save_Hook matches only saves under `packages/core/src` and `packages/transport/src`, and none exist yet. The Freeze_Hook and Stop_Hook scripts exit 0 with no output while `packages/core/src/wire.ts` and `scripts/verify.ts` are absent, so those silent exits cannot be seen. Next checks: the next session start (Session_Hook) and the next Stop (Stop_Hook). From here on, each firing the Builder sees gets a count and one real log line in this file, quoted from the hook output.
- Task 2.3, if a hook is later seen never to fire, record it here and run its matching command by hand without imitating the hook (Requirement 8.10). For the Stop_Hook that command is `bun scripts/verify.ts --fast`, which its script runs (Open item 8). Requirement 8.10 literally names `bun run verify`, while Open item 8 says the requirements follow the script. The Owner should confirm which command counts.

## Task 2.4: Sub_Agent files (Requirements 8.1, 29.4, 29.5, 29.9)

Each check below ran in this session.

- `.kiro/agents/` did not exist, so it was created with `mkdir -p`. The three files were copied from `plan/kiro/agents/` with `cp`, and `cmp` matched each copy to its source before any rule was added.
- `model` field: not written in any file. The Owner has given no Claude Haiku model ID (see the task 1.2 record). Requirement 29.5 says to use no ID that the Owner did not give, so no ID and no placeholder value were written. The `HUMAN NEEDED: Haiku model ID from /model` line in `.kiro/progress.md` is the only record of this, and no second copy was added. `grep -n -i "model" .kiro/agents/*.md` found nothing, and the parsed front matter has no `model` key.
- Write rules: `sync-engineer.md` and `ui-builder.md` each gained two `fs_write` rules (listed under Decisions, task 2.4). `reviewer.md` gained nothing. Its `tools` list is `read` and `shell`, and the word "write" does not appear in the file.
- Shell rules: unchanged in both edited files. Their parsed rules equal the source's, and the diffs show zero removed lines.
- Diffs against source: `sync-engineer.md` and `ui-builder.md` show only added lines, all inside the front matter. `reviewer.md` shows no diff.
- Body: identical to the source after the closing `---` in all three files. Front matter opens on line 1 and closes on line 28 (`sync-engineer.md`), line 29 (`ui-builder.md`) and line 10 (`reviewer.md`).
- Parsing: PyYAML and Bun's built-in YAML parser both read the front matter of all three files, with 4 rules in `sync-engineer.md`, 4 in `ui-builder.md` and 1 in `reviewer.md`.
- Dashes: the three copies hold no em dash and no en dash.
- Format drift, and how it was fixed: after a `str_replace` and again after a full `fs_write`, both edited copies came back with the existing shell `match` line reflowed over several lines and a blank line after the closing `---`. The cause was not confirmed. Both files were then written by a script that copies the source bytes and inserts only the new rules before the closing `---`. The checks above ran on that result after a short wait, and the diffs were clean.
- Prettier: not run. `prettier` is not installed here (no `node_modules`, no global binary), and this task installs nothing. The source shell lines are longer than 80 columns, so `prettier --write` would reflow them and change the existing shell rules. The copies are therefore not Prettier-clean.
- Approval prompts: every write in this session completed and was checked on disk. No approval prompt appeared in any tool result.
- Effect on Requirement 29: with no `model` field, these agents do not pin a model. A delegated run cannot count as confirmed on Haiku, and the Model_Smoke_Test (tasks 3.1 to 3.3) cannot confirm Haiku until the Owner gives the ID and the field is added.

## Decisions, task 2.4

- Task 2.4, the `model` field is left out of all three files because the Owner has given no ID. When the ID arrives, add the field with that exact ID and record the change and its reason here before the next delegation to that agent.
- Task 2.4, the rules use the design's format, and each multi-line list keeps the design's trailing comma. PyYAML and Bun both read those as lists. The added rules are:
  - `sync-engineer.md`: `fs_write` allow on `packages/core/**`, `packages/transport/**`, `tools/garage/**`, `scripts/**`, `docs/protocol.md`, `.kiro/evidence.md` and `.kiro/progress.md`; `fs_write` deny on `apps/**` and `packages/kit/**`.
  - `ui-builder.md`: `fs_write` allow on `apps/**`, `packages/kit/**`, `e2e/**`, `playwright.config.ts`, `scripts/make-icons.ts`, `scripts/sizes.ts`, `.kiro/evidence.md` and `.kiro/progress.md`; `fs_write` deny on `packages/core/**` and `packages/transport/**`.
- Task 2.4, the `ui-builder` allow list is the design's mirror plus the four extra paths that the task names. The design's role table already lists the icon and size scripts and the two ledgers.
- Task 2.4, Prettier was not run on the copies (see the Prettier item above). Whether `.kiro/agents` is excluded from `prettier --check` is a decision for task 5.2, the same as for other copied Plan material.

## Model_Smoke_Test: sync-engineer

Task 3.1, Requirements 29.6, 29.7, 29.15 and 2.5. The Builder delegated one read-only task to `sync-engineer` by name, through the sub-agent facility. The prompt asked it to run `bunx prettier --version` from the repository root, report the version and its exact output, and take no other action. The Builder did not run that command itself.

- `model` ID in front matter: none. `.kiro/agents/sync-engineer.md` has no `model:` field. A case-insensitive search for "model" in `.kiro/agents/*.md` found no match. The Owner has not given a Haiku ID (see the Blockers in `.kiro/progress.md`), and Requirement 29.5 forbids using an ID the Owner did not give.
- Kiro accepted the run: yes. The call returned the sub-agent's report in one pass, and the report shows no "Invalid model" error and no unavailable-model error.
- Model that Kiro reports for the run: not reported. The returned result names no model.
- Allowed command ran without a person approving it: no approval prompt shows in the result, and the call returned in one pass. This session cannot see the IDE's approval dialog, so this does not rule out a dialog on the Owner's screen.
- Returned text, quoted exactly:

  ```
  Prettier version: **3.10.1**

  Exact text returned: `3.10.1` (exit code 0)

  I ran only that one command. I did not check whether `bunx` fetched Prettier into a cache, since the output doesn't say.
  ```

- What the Builder saw: the sub-agent's report. The Builder did not see the command process, so the command is recorded as reported to have run, not as seen running.
- Status: not confirmed on Haiku. Kiro reported no model, and the `model` field is absent, so Requirement 29.7 counts the run as not confirmed.
- Fallback: not walked in this task. Task 3.4 walks it. Rung 1 needs `--model <haiku-id>`, and no ID exists yet, so rung 1 cannot run. The existing `HUMAN NEEDED: Haiku model ID from /model` line in `.kiro/progress.md` records this. No second line was added.

## Decisions, task 3.1

- The `model` field stays absent. The run used no pinned model, and nothing Kiro reported names the model that ran.
- The ledgers were not run through `bunx prettier --write`, for the reason given in task 1.2. The root Prettier config comes at task 5.2, and this file must not be rewritten. Ledger formatting is revisited at task 5.2.
- The sub-agent's own open note: it did not check whether `bunx` fetched Prettier into a cache. This run did not check either.

## Model_Smoke_Test: ui-builder

Task 3.2, Requirements 29.6, 29.7, 29.15 and 2.5. The Builder delegated one read-only task to `ui-builder` by name, through the sub-agent facility (`invoke_sub_agent` with name `ui-builder`). The prompt asked it to run `bunx prettier --version` from the repository root, report the version and its exact output, and take no other action. The Builder did not run that command itself.

- `model` ID in front matter: none. `.kiro/agents/ui-builder.md` has no `model:` field. A case-insensitive search for "model" in that file found no match, and a search for `^model:` across `.kiro/agents/*.md` found no match in any of the three files. The Owner has not given a Haiku ID (see the Blockers in `.kiro/progress.md`), and Requirement 29.5 forbids using an ID the Owner did not give.
- Kiro accepted the run: yes. The sub-agent returned its report in one pass. The report shows version 3.10.1 and exit code 0, and it has no "Invalid model" error and no unavailable-model error.
- Model that Kiro reports for the run: not reported. The returned text names no model.
- Allowed command ran without a person approving it: yes, as reported. The returned text says the command "did not prompt for approval or get refused". This session cannot see the IDE's approval dialog, so this is the sub-agent's own account, not something the Builder saw.
- Returned text, quoted exactly:

  ```
  Prettier version: **3.10.1**

  Exact output: `3.10.1`
  Exit code: `0`

  The command did not prompt for approval or get refused. I did not check whether `bunx` used a Prettier copy already in the repo or fetched it from the registry, so I cannot confirm that nothing was installed.
  ```

- What the Builder saw: the sub-agent's report. The Builder did not see the command run, so the command is recorded as reported to have run, not as seen running.
- Repository check after the run (read-only listings): no `node_modules` folder at the root, and no `.kiro/unfreeze`.
- Status: not confirmed on Haiku. Kiro reported no model and the `model` field is absent, so Requirement 29.7 counts the run as not confirmed.
- Fallback: not walked in this task. Task 3.4 walks it. Rung 1 needs `--model <haiku-id>`, and no ID exists yet, so rung 1 cannot run. The existing `HUMAN NEEDED: Haiku model ID from /model` line in `.kiro/progress.md` records this, and no second line was added.

## Decisions, task 3.2

- The `model` field stays absent from `.kiro/agents/ui-builder.md`. The run used no pinned model, and nothing Kiro reported names the model that ran.
- The ledgers were not run through `bunx prettier --write`. The root Prettier config comes at task 5.2 and `bun install` at task 5.4, so this matches tasks 1.2 and 3.1. Formatting the append-only ledgers is revisited at task 5.2.
- The sub-agent's open note about an install is recorded in the section above and stays open. This run did not check it either.

## Model_Smoke_Test: reviewer

Task 3.3, Requirements 29.6, 29.7, 29.15 and 2.5. The Builder delegated one read-only task to `reviewer` by name, through the sub-agent facility (`invoke_sub_agent` with name `reviewer`). The prompt asked it to run `git status` once from the repository root, report the exact output and its exit code, and take no other action. The Builder did not run `git status` itself.

- `model` ID in front matter: none. `.kiro/agents/reviewer.md` has no `model:` field. Its front matter holds `name`, `description`, `tools` and `permissions`. A case-insensitive search for "model" in that file found no match. The Owner has not given a Haiku ID (see the Blockers in `.kiro/progress.md`), and Requirement 29.5 forbids using an ID the Owner did not give.
- Kiro accepted the run: yes. The sub-agent returned its report in one pass, and the report shows no "Invalid model" error and no unavailable-model error.
- Model that Kiro reports for the run: not reported. The returned text names no model.
- Allowed command ran without a person approving it: no approval prompt appears in the returned result, and the call returned in one pass. The returned text does not mention approval. This session cannot see the IDE's approval dialog, so this does not rule out a dialog on the Owner's screen.
- Returned text, quoted exactly:

  ```
  On branch main
  No commits yet
  Untracked files:
    (use "git add <file>..." to include in what will be committed)
  	.gitignore
  	.kiro/
  nothing added to commit but untracked files present (use "git add" to track)
  ```

  Exit code: 0

- What the Builder saw: the sub-agent's report. The Builder did not see the command run, so the command is recorded as reported to have run, not as seen running. The Builder did not re-run `git status` to check this text. A listing of `.kiro/agents` after the run shows only the three agent files.
- Status: not confirmed on Haiku. Kiro reported no model, and the `model` field is absent, so Requirement 29.7 counts the run as not confirmed.
- Fallback: not walked in this task. Task 3.4 walks it. Rung 1 needs `--model <haiku-id>`, and no ID exists yet, so rung 1 cannot run. The existing `HUMAN NEEDED: Haiku model ID from /model` line in `.kiro/progress.md` records this, and no second line was added.

## Decisions, task 3.3

- The `model` field stays absent, as in tasks 2.4, 3.1 and 3.2. The run used no pinned model, and nothing Kiro reported names the model that ran.
- The `git status` text above is the sub-agent's report. The Builder did not re-run the command to check it.
- No new `HUMAN NEEDED:` line was added. The Blockers section stays as it was, and task 3.4 writes the rung 2 line if the CLI route also fails.
- The ledgers were not run through `bunx prettier --write`, for the reason given in task 1.2.

## Fallback ladder, task 3.4

Requirements 29.7, 29.8, 29.16 and 29.17. The ladder is walked once per Sub_Agent at M0, not per task. None of the three agents is confirmed on Haiku (tasks 3.1 to 3.3: Kiro reported no model, and no `model` field is set), so "no fallback needed" does not apply.

Checks made in this task:

- `kiro-cli --version`, run once. Output: `kiro-cli 3.5.0`. Exit code: 0. The command resolved on the shell's PATH. The login state was not checked, because this task allowed no other kiro-cli command. The design says headless runs need a stored login or a Pro-or-above `KIRO_API_KEY`, so that part stays unverified.
- A case-insensitive search for "model" in `.kiro/agents/*.md` found no match. The same search pattern matched the front matter of all three files (`reviewer.md`, `sync-engineer.md` and `ui-builder.md`), so the search did reach them. None of the three files has a `model:` field.

Why rung 1 cannot run: the CLI command needs `--model <haiku-id>`, and the Owner has not given a Claude Haiku model ID (see the "Haiku model ID from /model" HUMAN NEEDED line in `.kiro/progress.md`). The Builder did not run `kiro-cli chat` with any model ID, with a guessed ID, or without `--model`. It ran no other kiro-cli command.

Rung records:

- `sync-engineer`
  - Rung 1 (`kiro-cli chat --v3 --agent sync-engineer --model <haiku-id> ...`): not run. Blocked, because the Owner has not given a Haiku model ID.
  - Rung 2 (HUMAN NEEDED): written. One line in the Blockers section of `.kiro/progress.md`.
  - Owner's decision: pending.
  - Fallback uses: none. The CLI route has not run for this agent, and the Owner has approved no use of the Builder's own model.
  - Routing: in-IDE, not confirmed on Haiku, fallback waits for the Owner.
- `ui-builder`
  - Rung 1 (`kiro-cli chat --v3 --agent ui-builder --model <haiku-id> ...`): not run. Blocked, because the Owner has not given a Haiku model ID.
  - Rung 2 (HUMAN NEEDED): written. One line in the Blockers section of `.kiro/progress.md`.
  - Owner's decision: pending.
  - Fallback uses: none. The CLI route has not run for this agent, and the Owner has approved no use of the Builder's own model.
  - Routing: in-IDE, not confirmed on Haiku, fallback waits for the Owner.
- `reviewer`
  - Rung 1 (`kiro-cli chat --v3 --agent reviewer --model <haiku-id> ...`): not run. Blocked, because the Owner has not given a Haiku model ID.
  - Rung 2 (HUMAN NEEDED): written. One line in the Blockers section of `.kiro/progress.md`.
  - Owner's decision: pending.
  - Fallback uses: none. The CLI route has not run for this agent, and the Owner has approved no use of the Builder's own model.
  - Routing: in-IDE, not confirmed on Haiku, fallback waits for the Owner.

## Decisions, task 3.4

- The `Routing:` line in `.kiro/progress.md` now reads "not confirmed on Haiku, fallback waits for the Owner" for each agent. The old line named only rung 1, so it did not show the rung 2 wait. The smoke-test facts from tasks 3.1 to 3.3 stay in that line.
- Each agent waits on its own thread. Other work continues. Task 4.1 is Builder work with no Sub_Agent, so it can start.
- The M0 Gate review is delegated to `reviewer` (Gates rule in `tasks.md`). M0 cannot close while `reviewer` waits for the Owner's decision.
- After the Owner decides:
  - If the Owner fixes the CLI route and gives the Haiku ID, the Builder runs rung 1 for that agent with that exact ID, records the output in this file, and changes that agent's `Routing:` entry to CLI only if the run succeeds. The same ID is needed for task 2.4, which sets the `model` field.
  - If the Owner approves the Builder's own model for an agent, the Builder records every use of it in this file, and the Write_Up marks that agent "configured for Haiku, not confirmed" (Requirements 29.8 and 29.17).
- Prettier was not run on this file, for the reason given in task 1.2. Only this section was appended.

## Task 4.1: app scaffolds

Requirements 10.1, 3.6 and 6.1. Builder work, no Sub_Agent. The commands come from task 4.1 in `.kiro/specs/ossuary-full-build/tasks.md`, which matches step 5 of `plan/milestones.md`. The brief for this task named steps 2 and 3 of that file, which hold the copy and front-matter steps.

Pre-check (step 1 of the task), run before the first command:

- `ls -la apps` listed only `.` and `..`, so `apps/` was empty.
- `ls -la apps/visits` and `ls -la apps/tally` each printed "No such file or directory".

Commands, run one after another. Each exit code is the one the shell printed.

| #   | Working directory | Command                                                                                                                                                             | Exit code |
| --- | ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- |
| 1   | `apps/`           | `bunx sv@1.7.0 create visits --template minimal --types ts --no-add-ons --no-install`                                                                               | 0         |
| 2   | `apps/`           | `bunx sv@1.7.0 create tally --template minimal --types ts --no-add-ons --no-install`                                                                                | 0         |
| 3   | repository root   | `bunx sv@1.7.0 add "tailwindcss=plugins:none" prettier eslint "sveltekit-adapter=adapter:static" --cwd apps/visits --no-install --no-git-check --no-download-check` | 0         |
| 4   | repository root   | the same command with `--cwd apps/tally`                                                                                                                            | 0         |

Output: commands 1 and 2 printed "Project created". Commands 3 and 4 printed "Successfully setup add-ons: tailwindcss, prettier, eslint, sveltekit-adapter".

Warnings from sv: none. The output held no warning line. Its informational lines were the HINT line, the Welcome banner and a "To skip prompts next time" suggestion, which sv prints on each run. The first `bunx` run also printed Bun's resolution progress and a "Saving lockfile..." line for Bun's temporary install of sv. That install is not in the repository, and no lockfile appeared in the repository (see step 6 below).

Download sizes: neither sv nor bunx printed a size, so none is recorded.

Step 4, `package.json` checks, read after commands 3 and 4:

| Check                             | visits     | tally      | Result |
| --------------------------------- | ---------- | ---------- | ------ |
| File exists                       | yes        | yes        | pass   |
| `name`                            | `visits`   | `tally`    | pass   |
| `tailwindcss` listed              | `^4.3.5`   | `^4.3.5`   | pass   |
| `prettier` listed                 | `^3.10.1`  | `^3.10.1`  | pass   |
| `eslint` listed                   | `^10.15.0` | `^10.15.0` | pass   |
| `@sveltejs/adapter-static` listed | `^4.0.1`   | `^4.0.1`   | pass   |

Step 5, TypeScript: both apps declare `typescript` as `^6.0.3`. Pass. That range does not reach 7.x. The resolved version is not checked here, because nothing was installed and no lockfile exists. Task 5.4 checks the resolved version in `bun.lock`.

Step 6, `node_modules`: `apps/visits/node_modules` and `apps/tally/node_modules` are both absent. Pass. The repository root has no `node_modules`, no `bun.lock` and no `package.json`, so no project install has run at the root or in either app.

Prettier: skipped. Prettier is not installed in the workspace (no `node_modules` at the root or in either app), and it arrives with the root install at task 5.4. The new files were not run through `bunx prettier --write`.

Dash check: no em dash or en dash byte sequence was found under `apps`. The check used `grep` for the UTF-8 bytes of both characters and exited 1, meaning no match.

Facts seen for later tasks, not checked here:

- Both apps declare `@sveltejs/kit` as `^3.2.0`, `svelte` as `^5.57.3` and `vite` as `^8.3.8`.
- Neither app has a `svelte.config.js`. Task 4.2 checks the SvelteKit 3 layout.
- Each app now holds `eslint.config.js`, `prettier.config.js`, `.prettierignore`, `.npmrc`, `.gitignore`, `README.md`, `src/`, `static/` and `.vscode/`.
- The `@sveltejs/adapter-auto` package from the template is no longer listed in either `package.json`.
- Hook output seen in task 4.1: none. The tool results held no hook output, so the count for this task is 0. The scaffold ran through `bunx` in the shell, which is not a write tool call, and the only writes in this task were to the two ledgers.
- Correction to the hook line above: its last sentence is wrong. The scaffold wrote many files under `apps/` through `bunx`, so the ledgers were not the only files written in this task. The count of hook output seen in task 4.1 stays at 0, and this task shows nothing about whether a shell write triggers a hook.

## Task 4.2: ports and SvelteKit 3 conventions

Requirements 10.2, 10.3, 10.4 and 7.2. Builder work, no Sub_Agent. Every check below ran in this session, and the final checks ran after all edits.

Read before the work: "Rules that apply to every task" in `tasks.md`, Requirements 10.2 to 10.4 and 7.2 in `requirements.md`, and the "M0 bootstrap as a designed procedure" section of `design.md`. `design.md` has no section named "Safe defaults". That rule sits in `tasks.md` under "Rules that apply to every task", and it was read there. `.kiro/steering/` does not exist, so the requirements text was used.

Changes made. Nothing else was edited.

- `apps/visits/vite.config.ts`: added `server` and `preview`, each `{ port: 5181, strictPort: true }`, after the plugins, with one comment line above them. The plugins array gained the comma that separates it from the new keys. The plugins, the adapter and the imports are unchanged. Why: Requirement 10.2 fixes the port, and `strictPort` makes a busy port fail instead of switching.
- `apps/tally/vite.config.ts`: the same change with port 5182, for Requirement 10.3.
- `.kiro/progress.md`: rewrote the "Last finished task" and "Next task" status lines. The other status lines, the six HUMAN NEEDED lines and the Blockers section are unchanged. SHA-256 hashes of those parts match their values from before the edit, and the file still has 29 lines.
- `.kiro/evidence.md`: this section, appended.

No change was needed in either `tsconfig.json`, in any app source file or in any `$lib` import.

Checks, in task order:

1. Ports (task step 5). Command: `grep -n -E '5181|5182|strictPort: true' apps/visits/vite.config.ts apps/tally/vite.config.ts`. Output:

```
apps/visits/vite.config.ts:19:	server: { port: 5181, strictPort: true },
apps/visits/vite.config.ts:20:	preview: { port: 5181, strictPort: true }
apps/tally/vite.config.ts:19:	server: { port: 5182, strictPort: true },
apps/tally/vite.config.ts:20:	preview: { port: 5182, strictPort: true }
```

Counts: visits has 2 hits for 5181, 0 for 5182 and 2 for `strictPort: true`. Tally has 2 for 5182, 0 for 5181 and 2 for `strictPort: true`. Verdict: PASS.

2. No `svelte.config.js` (task step 2). Command: `find apps/visits apps/tally -maxdepth 1 -name 'svelte.config*' -print`. Output: none, exit 0. Verdict: PASS.

3. `tsconfig.json` extends (task step 2). Command: `grep -n 'extends' apps/visits/tsconfig.json apps/tally/tsconfig.json`. Output:

```
apps/visits/tsconfig.json:2:	"extends": "$app/tsconfig",
apps/tally/tsconfig.json:2:	"extends": "$app/tsconfig",
```

Verdict: PASS. Both extend `$app/tsconfig`, which is the form the scaffold writes. No `.svelte-kit` folder exists, so the generated file was not opened.

4. Adapter inside `vite.config.ts` (task step 2). Command: `grep -n 'adapter' apps/visits/vite.config.ts apps/tally/vite.config.ts`. Output: the import on line 2 and `adapter: adapter()` on line 15 of each file, inside the `sveltekit({...})` call. Verdict: PASS.

5. `$lib` (task step 3). Command: `grep -rn "\$lib" apps/visits apps/tally --include=*.ts --include=*.svelte --include=*.js --exclude-dir=node_modules --exclude-dir=.svelte-kit --exclude-dir=build`. Output: no lines, exit 1. A wider search of every file type in both apps also found none. The scaffold already imports `#lib/assets/favicon.svg` in both `+layout.svelte` files, and each `package.json` maps `#lib` to `./src/lib/index.js` and `#lib/*` to `./src/lib/*`. Verdict: PASS. No source file changed.

6. Server route files (task step 4, Requirement 7.2). Command: `find apps/visits/src apps/tally/src \( -name '+server.ts' -o -name '+server.js' -o -name '+page.server.ts' -o -name '+page.server.js' \) -print`. Output: none, exit 0. Verdict: PASS.

7. Syntax of both configs. Command: a `bun -e` one-liner that runs `new Bun.Transpiler({ loader: 'ts' }).transformSync` on each file. Output: `parse ok: apps/visits/vite.config.ts` and `parse ok: apps/tally/vite.config.ts`, exit 0. A control string with bad syntax throws, so the check can fail. It covers syntax only, because the config imports are not installed. Verdict: PASS.

8. Server rendering off (Requirement 7.2, first clause). Command: `grep -rn -E 'ssr|prerender' apps/visits/src apps/tally/src`. Output: none, exit 1. Neither app has a `+layout.ts` or `+layout.js`, and the root `+layout.svelte` sets no page options, so server rendering stays on. Verdict: FAIL for this clause. Not fixed here. The fix is a new `src/routes/+layout.ts` in each app with `export const ssr = false;`, and that file is outside the change list for this task. The adapter may also need a `fallback` option for a single-page build. That is unverified, because no build can run without an install. The umbrella spec mentions server rendering only in Requirement 7.2, and no task names how to turn it off.

9. Final state. Command: `for p in node_modules apps/visits/node_modules apps/tally/node_modules; do ...; done` with an existence test, plus `.kiro/steering`. Output: all three module folders absent, `.kiro/steering` absent. Em dash and en dash bytes in both configs: 0 each. Indentation: tabs only, with no space-indented lines in either file.

Prettier: not run, as the task instructed. Prettier is not installed, and task 5.4 installs it. Both configs follow the app's `prettier.config.js` (tabs, single quotes, no trailing commas, width 100). That check has not run yet.

Not run: `bun install`, any dev or preview server, svelte-check, ESLint, the app builds and any test. The task forbids installs, and no other step here needed them. No git command ran.

Hook output seen in task 4.2: none. Hook firings counted: 0.

Result: task 4.2 meets its definition of done. Check 8 is the open part of Requirement 7.2.

## Decisions, task 4.2

- The `server` and `preview` keys are one-line objects, with one comment line above them. The comment gives the reason: a busy port fails instead of switching.
- No SvelteKit 3 file changed, because every checked convention already held.
- Requirement 7.2 server rendering stays open. Two options: (a) allow `src/routes/+layout.ts` in each app with `export const ssr = false;`, plus an adapter `fallback` if the build needs one; (b) amend Requirement 7.2 if server rendering on is acceptable. Recommended: (a), because 7.2 says so. Record the choice before Gate M0 closes.
- The ledgers were not run through `bunx prettier --write`, for the reason given in task 1.2. Ledger formatting is revisited at task 5.2.

## Decisions, task 4.2 follow-up

Requirement 7.2 was read as requiring server rendering off and no server routes. The section "Task 4.2: ports and SvelteKit 3 conventions" above left that clause open, as its check 8 records. This follow-up closes it. Under Requirement 2.1 the Builder decides such points without asking.

- Added `apps/visits/src/routes/+layout.ts` and `apps/tally/src/routes/+layout.ts`. Each holds a two-line comment and the single export `export const ssr = false;`. Reason: each app is a single-page app that the browser renders, so the static build needs no server render.
- Set `adapter({ fallback: 'index.html' })` in the adapter-static call in `apps/visits/vite.config.ts` and `apps/tally/vite.config.ts`. Nothing else in either file changed. Reason: a single-page build with no prerendered pages needs a fallback page. The [SvelteKit single-page apps docs](https://svelte.dev/docs/kit/single-page-apps) say the fallback page is served for any URL that no other means can serve. (Content was rephrased for compliance with licensing restrictions.)
- Disagreement, written under Requirement 2.2: `plan/architecture.md` line 126 also lists `export const prerender = false;` for the root layout. The brief asked for exactly one export, so each new file holds only `ssr`. The [SvelteKit page options docs](https://svelte.dev/docs/kit/page-options) describe prerendering as something a page or layout turns on with `prerender = true`, so the extra `false` line should not change the build output. No build has confirmed that. If the Owner wants the Plan's wording, add that line to both files.
- Fallback name, caveat: the SvelteKit single-page apps docs use `200.html` as their example and say `index.html` may conflict with prerendering. No page in either app sets `prerender`, so no conflict is expected. The Plan names `index.html` in `plan/architecture.md` line 126, in `plan/kiro/steering/svelte-kit-3.md` and in `plan/ux.md` line 104. Its Netlify rewrite, `/*  /index.html  200` in `static/_redirects` (`plan/architecture.md` line 132), uses the same name. The name stays.
- Open note, no change made: the Plan puts `static/_redirects` in the release-finish work (`plan/milestones.md` line 102). A rewrite rule such as `/* /index.html 200` is how Netlify serves `index.html` for other paths ([Netlify rewrites](https://docs.netlify.com/manage/routing/redirects/rewrites-proxies/)). Until that file exists, a deep link such as `/lab` is expected to return a 404 on Netlify. Not tested here. The root URL is not affected.
- Not run, as the brief asked: `bun install` (task 5.4), `bun run build` and every dev or preview server. The app builds are checked at Gate M0 (Requirement 10.8). The build has not been run yet.
- Not run: `bunx prettier --write` on the four changed files, because Prettier is not installed yet.

Checks run in this session, output observed:

- `grep -rn "ssr" apps/visits/src apps/tally/src` printed (exit 0):

```
apps/visits/src/routes/+layout.ts:3:export const ssr = false;
apps/tally/src/routes/+layout.ts:3:export const ssr = false;
```

- `grep -n "fallback" apps/visits/vite.config.ts apps/tally/vite.config.ts` printed (exit 0), with the indentation of the original line:

```
apps/visits/vite.config.ts:15:			adapter: adapter({ fallback: 'index.html' })
apps/tally/vite.config.ts:15:			adapter: adapter({ fallback: 'index.html' })
```

- No `+server`, `+page.server` or `+layout.server` file exists under either `src`. Directory listings: `app.d.ts`, `app.html`, `lib/` (`index.ts` and `assets/favicon.svg`), and `routes/` (`+layout.svelte`, `+layout.ts`, `+page.svelte` and `layout.css`). The same holds in both apps.
- Ports unchanged: 5181 in Visits and 5182 in Tally, each set on `server` and `preview`, each with `strictPort: true`.
- No `svelte.config` at either app root. Both `tsconfig.json` files extend `$app/tsconfig`. No `$lib` match under `apps/**`.
- `Bun.Transpiler` parsed the four changed files with no error.
- Em dash and en dash count: 0 in each of the four changed files.
- Hook output seen in this task: none, so the count is 0.

## Decisions, task 4.2 follow-up 2

Both root layouts now export `ssr = false` and `prerender = false`. This follows `plan/architecture.md` section 5 under Requirement 2.2, which lists both exports for `src/routes/+layout.ts`. The earlier brief had allowed only `ssr`. The "Decisions, task 4.2 follow-up" section above recorded that disagreement and kept only `ssr`. As directed for this task, the Plan's wording now applies, and the disagreement is closed.

- Requirement 2.1 ranks the spec being executed first. A search of `.kiro/specs/ossuary-full-build` for `prerender` found no match, so the spec does not conflict with the Plan. In `plan/`, `prerender` appears only at `plan/architecture.md` line 126. The brief is not one of the sources that Requirement 2.1 ranks.
- Both files, `apps/visits/src/routes/+layout.ts` and `apps/tally/src/routes/+layout.ts`, now have `export const prerender = false;` on the line after `export const ssr = false;`. Nothing else changed in either file. The two-line comment above the exports still holds, so it was kept. Each file grew from 126 bytes to 158 bytes.
- Prettier was not run. It is not installed: `node_modules` is absent at the root and in both apps. Task 5.4 installs it.
- Not run: `bun install`, `bun run build`, any dev or preview server, and any test. The effect of the new line on the adapter output has not been observed. Gate M0 runs both builds (Requirement 10.8).

Checks run in this session:

- `grep -n -E "ssr|prerender"` on both files printed the two export lines, at lines 3 and 4 of each file.
- `find apps/visits/src apps/tally/src` for `+server.*`, `+page.server.*` and `+layout.server.*` printed nothing, so no server route file exists (Requirement 7.2).
- The em dash and en dash count is 0 in each file.
- Hook output seen in this task: none. Hook firings counted: 0.

## Task 5.1: root package.json

Requirement 9.1, and the Verify_Script steps that `lint` and `check` mirror (the pipeline table in `design.md`). Builder work, no Sub_Agent.

Read before the work: the "Rules that apply to every task" section and task 5.1 in `.kiro/specs/ossuary-full-build/tasks.md`; Requirement 9 in `requirements.md`; the pipeline table in `design.md`; step 6 of `plan/milestones.md`; and the `package.json` files of `apps/visits` and `apps/tally`. Also `.kiro/progress.md` and this file.

Written: `package.json` at the repository root. It has 20 lines, two-space indentation and a final newline.

- `name` is `ossuary`, `private` is `true`, `type` is `module`, and `workspaces` is `["packages/*","apps/*","tools/*"]`.
- Eight scripts and no others:
  - `dev:visits`: `bun run --filter visits dev`
  - `dev:tally`: `bun run --filter tally dev`
  - `test`: `bun test packages tools scripts`
  - `lint`: `bunx eslint .`
  - `check`: `bun run --filter './packages/*' --filter './tools/*' --filter './apps/*' check`
  - `verify`: `bun scripts/verify.ts`
  - `soak`: `bun scripts/soak.ts`
  - `e2e`: `bunx playwright test`

Checks, all run in this session:

1. Parse with `bun -e` and `JSON.parse`. The top-level keys are `name, private, type, workspaces, scripts`. The values match the list above. `private` is the boolean `true`, and the script names are exactly the eight listed. Verdict: pass.
2. Canonical form. `JSON.stringify(parsed, null, 2) + "\n"` equals the file text byte for byte. Result: `true`. Verdict: pass.
3. `grep -n '&&' package.json` printed nothing and exited 1. No root script chains commands with `&&`. Verdict: pass.
4. `grep -n -P '\x{2013}|\x{2014}' package.json` printed nothing and exited 1. Verdict: pass.
5. Path filter syntax. `bun run --filter './apps/*' --filter './packages/*' --filter './tools/*' filter-probe-no-such-script` printed:

   ```
   warn: No workspace packages matched the filters "./packages/*", "./tools/*"
   error: Script "filter-probe-no-such-script" not found in 2 packages matching "./apps/*", "./packages/*", "./tools/*"
   ```

   It exited 1. No package defines that script name, so no script ran. The two packages are `visits` and `tally`. The warning is expected, because `packages/` and `tools/` hold no `package.json` yet. Verdict: Bun 1.4.5 accepts the form, and it selects the two apps.

6. Name glob. `bun run --filter '*' filter-probe-no-such-script` printed `error: Script "filter-probe-no-such-script" not found in 2 packages matching "*"` and exited 1. The two packages are `visits` and `tally`, which are the only workspace packages with a `package.json` now. So `*` did not count the root `ossuary`. Verdict: `*` reaches the apps and not the root.
7. Side effects. The root listing after the checks shows `package.json` as the only new entry. There is no `node_modules` and no `bun.lock`. Verdict: pass.

Docs: [Bun's filter documentation](https://bun.com/docs/cli/filter), read in this session. Content was rephrased for compliance with licensing restrictions. The rules used: name patterns match the `name` field; `*` does not cross `/`, so `core` does not match `@acme/core`; a pattern that starts with `./` selects workspace directories, and `./packages/*` selects each workspace directly inside `packages`; repeated `--filter` flags combine; a script that no selected package defines is an error unless `--if-present` is given.

Not run: `bun install` (task 5.4), any `bunx` command, the `lint`, `check`, `test`, `verify`, `soak` and `e2e` scripts, Prettier (not installed yet), ESLint, `tsc`, `svelte-check`, Playwright, and any dev or preview server. Both probes run no script. No git command ran.

Hook output seen in task 5.1: none. Hook firings counted: 0.

## Decisions, task 5.1

- `lint` is `bunx eslint .`, the lint step in the design's pipeline table, unchanged. The root ESLint config comes at task 5.2.
- `check` uses three path filters, not `'*'`. The docs say `*` does not cross `/`, and task 5.3 names the libraries `@ossuary/core`, `@ossuary/transport`, `@ossuary/kit` and `@ossuary/garage`. With `'*'` those four would not run. The path filters select them and the apps, and they do not select the root. On this Bun, `'*'` also did not count the root, so the probe in check 6 does not show a recursion risk. The choice rests on the scoped names.
- Each selected workspace runs its own `check` script. Task 5.3 gives the three pure TypeScript libraries and `garage` a `tsc --noEmit` check, and gives `kit` `svelte-check`. Each app runs its template's `check` script, `svelte-kit sync && svelte-check --tsconfig ./tsconfig.json`. The design's Verify step runs a bare `bunx svelte-check` in each app. The difference is the `svelte-kit sync` step that the template runs first. Task 7.3 should decide whether Verify runs the app script too.
- `check` has no `--if-present`. A selected workspace without a `check` script fails the run, so it is never skipped quietly.
- `test` is `bun test packages tools scripts`, as the Plan gives. The design's unit-test step also runs `apps` (Requirement 9.7). So `bun run test` skips the app unit tests that Verify runs. Add `apps` to `test` if the Owner wants the two to match. Not changed here.
- Indentation is two spaces, as the brief asked. The brief's claim that the rest of the repository uses two spaces holds only in part. The six JSON files under `plan/` and `.kiro/` use two spaces. The eight JSON files under `apps/` use tabs, and the `apps/visits` Prettier config sets `useTabs: true`. Task 5.2 copies a Prettier config of that kind to the root, so the first Prettier write may change this file to tabs. Prettier is not installed yet, so this file was not formatted.
- The app templates use `&&` inside their own scripts: `check`, `check:watch` and `lint` in `apps/visits/package.json` and `apps/tally/package.json`. Requirement 9.1 names the root file's scripts, so the app files were not changed. The root `check` runs the app `check` script, so that `&&` runs under the root command. Owner decision: whether Requirement 9.1 also covers app scripts.
- The root dev dependencies in task 5.4 do not name `eslint`, `prettier` or `typescript`. The apps list them, so `bunx eslint .` and the `tsc` and `svelte-check` calls find them at the root only if the install places them in the root `node_modules`. Task 5.4 should confirm that they resolve from the root.
- Scripts that cannot succeed yet: `lint` needs the root ESLint config (task 5.2) and the install (task 5.4). `check` needs the workspace `check` scripts (task 5.3), TypeScript and `svelte-check` (task 5.4). `verify` needs `scripts/verify.ts` (task 7.3). `soak` needs `scripts/soak.ts`, which is built by default under the cut line. `e2e` needs `@playwright/test` (task 5.4) and specs under `e2e/`. None was run.
- Correction to the second `check` bullet above, written in task 5.1: task 5.3 gives `core`, `transport` and `garage` a `tsc --noEmit` check, and gives `kit` a `svelte-check` check. The bullet listed four packages in the wrong group. Nothing else in this section changes.
- Late check, after the sections above: `git status --short` ran once as a read-only check. It listed `.gitignore`, `.kiro/`, `apps/` and `package.json` as untracked, since the repository still has no commits. No other git command ran in this task.

## Task 5.2: root tooling config

Requirements 9.2, 1.4, 6.4 and 6.5. Builder work, no Sub_Agent. Read before the work: the "Rules that apply to every task" section and task 5.2 in `tasks.md`; Requirements 9.2, 1.4, 6.4 and 6.5 in `requirements.md`; the root `package.json` from task 5.1; `apps/visits/eslint.config.js`, `apps/visits/prettier.config.js`, `apps/visits/.prettierignore`; and the `package.json` of both apps.

Files written at the repository root, plus the two ledgers. No other file was changed. No app folder, `plan/`, `.kiro/specs/ossuary-full-build`, `.kiro/settings` or `.kiro/agents` was touched.

- `eslint.config.js`: flat config. It keeps the app's rules, reads `.gitignore` through `includeIgnoreFile`, ignores `plan/**`, and has a block for JavaScript files.
- `prettier.config.js`: two-space style, single quotes, no trailing commas, width 100, the Svelte plugin and the Svelte parser override.
- `.prettierignore`: `plan/`, `.kiro/specs/ossuary-full-build/`, `.kiro/evidence.md`, the copied Plan material listed under Decisions, and the lock files.
- `tsconfig.json`: the compiler options from the task text, plus five `include` patterns: `packages/**/*.ts`, `tools/**/*.ts`, `scripts/**/*.ts`, `e2e/**/*.ts` and `playwright.config.ts`.

Checks run in this session, with the output observed:

1. `tsconfig.json` parse. `bun -e` read the file with `Bun.file(...).text()` and ran `JSON.parse`. Top-level keys: `compilerOptions` and `include`. The compiler options printed as `strict` true, `module` ESNext, `moduleResolution` bundler, `target` ES2023, `lib` [ES2023, DOM, DOM.Iterable], `types` [bun] and `noEmit` true. Control: `JSON.parse` rejected a string with a trailing comma. Verdict: pass.
2. JavaScript configs parse. `bun build --no-bundle eslint.config.js` and `bun build --no-bundle prettier.config.js` each exited 0, with the output sent to `/dev/null`. The check does not resolve imports, so it proves syntax only. Control: `Bun.Transpiler` with the js loader rejected `const = ;`. Verdict: pass for syntax.
3. `.prettierignore` by grep. `grep -n -F '.kiro/specs/ossuary-full-build' .prettierignore` matched line 5. `grep -n -F 'plan/' .prettierignore` matched line 2, and line 1, which is a comment. Verdict: pass.
4. Dash scan. `grep -n -P '\x{2013}|\x{2014}'` on the four files matched nothing (exit 1). Verdict: pass.
5. Tally configs. `cmp` showed that `apps/tally/eslint.config.js`, `apps/tally/prettier.config.js` and `apps/tally/.prettierignore` are byte-identical to the visits copies. The decisions below cover both apps.
6. Progress_File. The two status paragraphs were rewritten for tasks 5.2 and 5.3. A `cmp` of the six `HUMAN NEEDED:` lines, taken before and after the edit, showed them identical. The Blockers heading and the other status lines are still there.
7. Library facts used in the design (read in this session; content rephrased for compliance with licensing restrictions):
   - typescript-eslint, typed linting troubleshooting (fetched): the recommended way to turn off type-aware rules for JavaScript is a `disableTypeChecked` config scoped to `**/*.js`. A file outside its nearest tsconfig raises "not found by the project service" unless it is allowlisted, and tsconfig files do not include `.js` unless `allowJs` is set. https://typescript-eslint.io/troubleshooting/typed-linting/
   - ESLint v10.0.0 release post (fetched): ESLint 10 finds `eslint.config.*` from the directory of each linted file, not from the working directory. https://eslint.org/blog/2026/02/eslint-v10.0.0-released/
   - ESLint v10.4.0 release post (search result): `includeIgnoreFile` is exported from `eslint/config`. https://eslint.org/blog/2026/05/eslint-v10.4.0-released/
   - ESLint ignore docs (search result): `globalIgnores` is exported from `eslint/config`. https://eslint.org/docs/latest/use/configure/ignore
   - Prettier configuration docs (search result): the config is resolved from the location of the file being formatted, searching up the tree. https://prettier.io/docs/next/configuration
   - prettier-plugin-tailwindcss README (search result): Tailwind v4 needs a `tailwindStylesheet` entry, and paths resolve from the Prettier config file. https://github.com/tailwindlabs/prettier-plugin-tailwindcss/blob/main/README.md

Not run, because nothing is installed yet. These checks wait for task 5.4, and the TypeScript step also needs task 5.3:

- `bunx prettier --check .` from the root. `bunx prettier --file-info` on `.kiro/evidence.md`, on a file under `plan/` and on `.kiro/specs/ossuary-full-build/tasks.md`, where each should report `ignored`. `bunx prettier --write` on the four new files and on root `package.json`, as the ledger rule requires.
- `bunx eslint .` from the root. `bunx eslint --print-config apps/visits/src/routes/+layout.svelte` to see which config ESLint applies to an app file (risk 1).
- `bunx tsc --noEmit -p tsconfig.json`, after task 5.3 adds the `src/index.ts` files. Until then `include` matches no file, and tsc stops with "No inputs were found". The same run shows whether `types: ["bun"]` resolves, which needs `@types/bun`. That package is not in task 5.4's list.
- `bun install`, the installed ESLint version (10.4.0 or later) and the TypeScript version in `bun.lock` (6.x).

Scratch files written under `/tmp`, outside the Monorepo: `/tmp/ossuary-eslint-parse.out`, `/tmp/ossuary-prettier-parse.out`, `/tmp/ossuary-hn-before.txt` and `/tmp/ossuary-hn-after.txt`. They are left in place, because the safe defaults limit deletes to the Monorepo.

Risks found while writing, not verified:

1. Which config applies to apps. Under the ESLint 10 lookup, `bunx eslint .` from the root gives each app file its nearest config, so the app's own config applies and the root Svelte block does not. The root config reaches `apps/**` only with `bunx eslint --config eslint.config.js .`. The form of the Verify_Script step is task 7.3's decision. Task 5.1's `lint` script still reads `bunx eslint .`, and this task does not edit `package.json`.
2. App JavaScript configs. Under the default lookup, `apps/visits/eslint.config.js`, `apps/visits/prettier.config.js` and their tally copies are linted by the app config. That config has no block that turns off type-aware rules for JavaScript, and those files sit outside the app's tsconfig. ESLint may then report "not found by the project service". If it does, the fix belongs in the app configs, which this task must not change. Expect this at task 5.4 or 7.3.
3. Packages the root configs load. `eslint.config.js` imports `@eslint/js`, `eslint/config`, `eslint-config-prettier`, `eslint-plugin-svelte`, `globals` and `typescript-eslint`. `prettier.config.js` loads `prettier-plugin-svelte`. The types check needs `@types/bun`. Task 5.4's root list names none of these packages. They resolve from the root only through bun's workspace hoisting, unless the root `package.json` lists them. Task 5.4 must add them or confirm the hoisted copies.
4. Svelte files in the kit (M3). The root `tsconfig.json` has no `.svelte` pattern. When the kit's Svelte files arrive, typed linting will report them as not found, unless the kit gets its own tsconfig that includes them or a `.svelte` pattern is added here. Decide at M3.
5. Type checks for scripts and e2e. The root tsconfig covers both folders, but the task 7.3 type step names only packages and tools. Task 7.3 needs a root `tsc` step, or another check, for those two folders.
6. Copied Plan material. Of the copied Plan material, only `docs/` and the six Component_Specs stay under Prettier. Tasks 6.2 and 6.6 must run `bunx prettier --write` after their copies, or the first format check fails.

## Decisions, task 5.2

- Point 1, Svelte rules. The root `eslint.config.js` keeps the app's Svelte block for `**/*.svelte`, `**/*.svelte.ts` and `**/*.svelte.js`, with the same `projectService`, `extraFileExtensions` and `ts.parser` settings. Reason: the task asked for the app rules to stay reachable from the root config, or to be reproduced there. They are reproduced. Whether ESLint uses this block for apps depends on the lookup (risk 1).
- Point 2, `plan/`. `.prettierignore` lists `plan/`, and `eslint.config.js` ignores `plan/**` through `globalIgnores`. `.gitignore` also covers `plan/` through `includeIgnoreFile`, but neither tool relies on it alone.
- Point 3, `.kiro/agents`. Excluded from Prettier, for both check and write. Reason: each file's front matter holds the shell allow rules, and task 2.4 saw that their lines are longer than 80 columns. A `prettier --write` would reflow those rules, and Kiro matches them as written. The files are checked by reading them against the design and by the Model_Smoke_Test records. This is an exception to the rule that the Builder runs `prettier --write` on each file it writes. It answers the question that task 2.4 left open.
- Point 3, `.kiro/evidence.md`. Excluded from Prettier. Reason: the file only grows by appending (Requirement 4.5), and a `prettier --write` would rewrite lines that are already written. The Builder therefore never formats it.
- Point 3, `.kiro/progress.md`. Not excluded, so the ledger rule applies. Reason: the Builder rewrites the whole file after each task, so a `prettier --write` cannot change a record that was already written. Task 5.4 compares the `HUMAN NEEDED:` lines before and after its first `prettier --write`, to confirm that the words stay the same.
- Point 4, indentation. The root config uses two spaces (`useTabs: false`, `tabWidth: 2`), which matches the root `package.json` and the JSON that Bun writes. Reason: a tab setting would change the file on the first write, and each later `bun add` would change it back, so the format check would fail after each change. Apps keep their tabs, because Prettier resolves the config from each file's folder upward, so files under `apps/` use their own `prettier.config.js`. Correction to the task 5.1 note: the first root write does not change the indentation. Under Prettier's JSON rules it is expected to put the `workspaces` array of `package.json` on one line, because that array fits within 100 columns. Task 5.4 confirms this.
- Point 5, bun types. `types` is `["bun"]`, as the task says. `@types/bun` is not in task 5.4's list, and nothing was installed here. Task 5.4 must confirm that the bun types resolve from the root, using the `tsc` run named above.
- Point 6, compiler options. No compiler option was added beyond the task's list. The only extra is the `playwright.config.ts` entry in `include`. Reason: task K2 (M3) writes that file at the root, and typed ESLint reports any file that no tsconfig includes. The entry matches nothing until then. `allowJs` is not set. Root JavaScript files get the `disableTypeChecked` block in `eslint.config.js` instead, as the typescript-eslint docs advise.
- Dropped app-only settings: `/static/` from `.prettierignore`; the `tailwindStylesheet` setting and the Tailwind plugin from `prettier.config.js`; and the empty `rules` block with its commented example from `eslint.config.js`. Reason for the Tailwind plugin: the plugin README says Tailwind v4 needs a stylesheet, and the root has none. Class sorting for the kit stays off until M3 names a stylesheet that the kit owns.
- Copied Plan material that Prettier skips: `.kiro/hooks/`, `.kiro/settings/`, `.kiro/skills/`, `.kiro/steering/`, `powers/` and `AGENTS.md`. Each one is a Plan file that Kiro reads, or that a later task compares byte for byte. Hooks: Kiro reads the JSON, and task 2.3 changed one matcher line. Settings: the Owner copies the file, and Kiro denies agent writes there, so the Builder could not fix a format finding. Skills and Power: task 8.6 compares the two `SKILL.md` copies. Steering: task 6.1 keeps the Plan's contents. `AGENTS.md`: task 8.7 names the Plan's file. This supersedes the task 2.3 note that `ossuary.json` gets a Prettier write later.
- Copied Plan material that stays under Prettier: `docs/`, because Requirement 6.4 covers the Monorepo's docs, and the six Component_Specs. The Builder and the Sub_Agents tick boxes in the Component_Specs, and the delegation rules ask for Prettier on every file a Sub_Agent touches.
- Lock files. `bun.lock` and `bun.lockb` are listed, along with the npm, pnpm and yarn lock names from the app file. Reason: they are generated, and the app file lists them.
- JavaScript in ESLint. The `**/*.js`, `**/*.mjs` and `**/*.cjs` block uses `ts.configs.disableTypeChecked`. Reason: the root JavaScript files sit outside every tsconfig.
- Version. `includeIgnoreFile` needs ESLint 10.4.0 or later. The apps pin `^10.15.0`, so the root install must resolve a version at or above 10.4.0. Task 5.4 checks this.
- Prettier plugins. Only `prettier-plugin-svelte` is loaded. Reason: the kit's `.svelte` files need it at M3.
- Runtime import. `eslint.config.js` imports `node:path`, as the app config does. Requirement 6.5 covers scripts, and this file is a config.

## Correction, task 5.2

Check 2 in "Task 5.2: root tooling config" says that both parse runs sent their output to `/dev/null`. That holds only for the second run. The first run wrote each file's output to `/tmp/ossuary-eslint-parse.out` and `/tmp/ossuary-prettier-parse.out`. The Tailwind plugin edit to `prettier.config.js` came between the two runs. The second run, made after that edit, exited 0 for both files. The four files were scanned for em and en dashes again after the edit, and nothing matched. The exit codes in check 2 are unchanged.
## Task 5.3: library package skeletons

Requirement 9.9 and task 5.3 in `.kiro/specs/ossuary-full-build/tasks.md`. Builder work, no Sub_Agent. Read before the work: the rules section and task 5.3 in `tasks.md`; Requirement 9.9 in `requirements.md`; the package layout in `design.md`; `.kiro/progress.md` and this file; and the four package folders as they stood before any write.

Starting state. Before any write, the four folders already held the files this task names. `packages/core`, `packages/transport`, `packages/kit` and `tools/garage` each had a `package.json`, an empty `src/index.ts` and a `tsconfig.json`. The file tree captured at session start lists the core, transport and kit files, and it is cut off before `tools/`. No entry in this file records who created them. This task did not write or change the four `tsconfig.json` files, which are outside its write list.

Git status before the writes. Run first, before any write in this session:

```
?? .gitignore
?? .kiro/
?? .prettierignore
?? apps/
?? eslint.config.js
?? package.json
?? packages/
?? prettier.config.js
?? tools/
?? tsconfig.json
```

Git status after the writes. Run after the `.kiro/progress.md` edit, which was the only repository write before this section:

```
?? .gitignore
?? .kiro/
?? .prettierignore
?? apps/
?? eslint.config.js
?? package.json
?? packages/
?? prettier.config.js
?? tools/
?? tsconfig.json
```

The two outputs are identical. Git lists `packages/`, `tools/` and `.kiro/` as whole untracked folders, so this output cannot show which files changed. The hash check below names the changed paths.

Paths that changed: `.kiro/progress.md`, lines 5 and 7 only (Last finished task set to 5.3, Next task set to 5.4), and `.kiro/evidence.md`, with this section appended. No other path changed.

Hash check. `sha256sum` of the eight target files, taken before the first write:

```
1f7dad6224817ffdb3c2034858be70fe4eafcb867e41a5cd84a45c2d6f89ea21  packages/core/package.json
e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855  packages/core/src/index.ts
6604d8a87d0ecde98617cd30a003064886ec0709444ac3c10b9e0201d96465bb  packages/transport/package.json
e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855  packages/transport/src/index.ts
f89276c4087c4cbd0e51e210da9aa38c8f47f47ead884da871f9aefaaa4d03c5  packages/kit/package.json
e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855  packages/kit/src/index.ts
62e5028279e7ef37eee6defeeb28f88258cca6ee438fc57e27729a463808b11e  tools/garage/package.json
e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855  tools/garage/src/index.ts
```

The four `src/index.ts` hashes are the SHA-256 of an empty input, which agrees with the byte count of 0. After the progress edit, `sha256sum -c` printed OK for all eight files.

Read-back of the four `package.json` files. Each file was read and parsed with Python `json.load`, with no error. The parsed values:

| Folder | name | version | type | private | exports | scripts.check |
| --- | --- | --- | --- | --- | --- | --- |
| `packages/core` | `@ossuary/core` | `0.1.0` | `module` | `true` | `{".": "./src/index.ts"}` | `tsc --noEmit` |
| `packages/transport` | `@ossuary/transport` | `0.1.0` | `module` | `true` | `{".": "./src/index.ts"}` | `tsc --noEmit` |
| `packages/kit` | `@ossuary/kit` | `0.1.0` | `module` | `true` | `{".": {"svelte": "./src/index.ts", "default": "./src/index.ts"}}` | `svelte-check --tsconfig ./tsconfig.json` |
| `tools/garage` | `@ossuary/garage` | `0.1.0` | `module` | `true` | `{".": "./src/index.ts"}` | `tsc --noEmit` |

Read-back of the four `src/index.ts` files. `wc -c` printed 0 bytes for `packages/core/src/index.ts`, `packages/transport/src/index.ts`, `packages/kit/src/index.ts` and `tools/garage/src/index.ts`. All four exist.

Dash check. `grep` for the UTF-8 bytes of the em dash and the en dash matched nothing (exit 1) in the eight target files and in `.kiro/progress.md`.

Progress file check. `Current milestone:` is on line 3, `Routing:` on line 11, `Cut line:` on line 13, `Pending commits:` on line 15, and the six `HUMAN NEEDED:` lines on lines 19, 21, 23, 25, 27 and 29. Those line numbers are unchanged. The edit covered lines 5 to 7 only.

Source for the kit check decision. The svelte-check README, `https://github.com/sveltejs/language-tools/blob/master/packages/svelte-check/README.md`, read in this session (its `--tsconfig` entry). The points used are paraphrased.

Not run in this task. No `bunx`, `bun install`, npm, pnpm, Prettier, tsc, svelte-check or git write ran.

- `tsc --noEmit` for the three pure packages and `tools/garage`, and `svelte-check` for the kit: not run. `command -v` found none of `tsc`, `svelte-check` or `prettier` on PATH, and the repository root has no `node_modules` folder. TypeScript and svelte-check arrive with task 5.4.
- Prettier: not run. Formatting of the four `package.json` files, the four `src/index.ts` files and `.kiro/progress.md` waits for task 5.4, where the Builder runs `bunx prettier --write` on each file. At that point the six `HUMAN NEEDED:` lines are compared before and after the write.

Decisions, task 5.3

- No file was rewritten. The eight target files already matched the task text, and writing them again would change no byte.
- The kit `check` script keeps `svelte-check --tsconfig ./tsconfig.json`. The task names bare `svelte-check`. The svelte-check README says that `--tsconfig` is the option that makes svelte-check report errors from TypeScript and JavaScript files. Without the flag, svelte-check searches upward for a tsconfig.json, which in this folder is the same file. The flagged form is also the one `plan/kiro/steering/svelte-kit-3.md` gives for checking types. This departs from the wording of the task. The Owner or the orchestrator can ask for the bare form.
- The three pure packages use the subpath form `{".": "./src/index.ts"}` for `exports`. The kit lists `svelte` before `default`, so Svelte tooling checks its condition first. Both conditions name the same file in this skeleton.
- No dependency entries were added. Task 5.4 adds them.
- The four `tsconfig.json` files were left as found. Each extends `../../tsconfig.json` and includes `src`. Their origin is unrecorded (see the starting state above).
- One scratch file, `/tmp/ossuary-5.3-before.sha256`, was written outside the Monorepo to hold the hash list. It is not on this task's write list. It is left in place, because this task deletes nothing.
## Task 5.4: shared dependencies and first install

Requirements 9.8, 9.10 and 3.6. Builder work, with no Sub_Agent. Read before the work: task 5.4 and the rules in `tasks.md`; Requirements 9.8, 9.10 and 3.6 in `requirements.md`; `.kiro/progress.md`; the sections of this file for tasks 5.1 to 5.3; and the version statements in `plan/`, read only. No file under `plan/` changed.

Not run: `playwright install`, `bunx shadcn-svelte init`, any dev or preview server, any global install, and any git command. `.prettierignore` excludes this file, so no Prettier write touched it (see Checks).

### Install method

Every dependency was added with `bun add`, from the root for the root devDependencies and from each workspace folder for the rest. No package.json was edited by hand. Bun wrote each version as given, so pins are exact (for example `"valibot": "1.5.0"`). A package added without a version got a caret range (`"@playwright/test": "^1.65.1"`). The workspace links came from `bun add @ossuary/core@workspace:*`, and Bun wrote `"workspace:*"`.

Commands, in order:

```
bun add -d fast-check@4.11.0 jsqr@1.4.0 @playwright/test sharp            (root)
bun add valibot@1.5.0                                                      (packages/core)
bun add uqr@0.1.3                                                          (packages/transport)
bun add svelte-idb@0.1.6 barcode-detector@3.2.4 valibot@1.5.0              (packages/kit)
bun add tmcp@1.20.1 @tmcp/adapter-valibot@0.1.7 @tmcp/transport-stdio@0.5.2 valibot@1.5.0   (tools/garage)
bun add valibot@1.5.0 @ossuary/core@workspace:* @ossuary/transport@workspace:* @ossuary/kit@workspace:*   (apps/visits, apps/tally)
bun add -d @faker-js/faker@10.6.0 @vite-pwa/sveltekit@2.0.4                (apps/visits, apps/tally)
bun add -d eslint@^10.15.0 @eslint/js@^10.0.1 eslint-config-prettier@^10.1.8 eslint-plugin-svelte@^3.24.1 globals@^17.14.0 typescript-eslint@^8.72.2 prettier@^3.10.1 prettier-plugin-svelte@^4.1.1 svelte-check@^4.7.8 typescript@^6.0.3 @types/bun   (root, see Fixes)
bun add -d prettier-plugin-tailwindcss@^0.8.1                              (root, see Fixes)
```

### Version pins and their source

The Plan's version table is in `plan/research.md`, the "Package | Version | Note" table at lines 81 to 101. `plan/data-model.md` line 79 pins `@faker-js/faker` to 10.6.0, and `plan/milestones.md` line 118 names `@vite-pwa/sveltekit` 2.0.4. I found no other version for a package in this task, and no conflict between these sources.

| Package | Version | Plan source | Where it sits |
| --- | --- | --- | --- |
| valibot | 1.5.0 | research.md table | core, kit and garage dependencies; both apps dependencies |
| fast-check | 4.11.0 | research.md table | root devDependencies |
| jsqr | 1.4.0 | research.md table | root devDependencies |
| uqr | 0.1.3 | research.md table | transport dependencies |
| svelte-idb | 0.1.6 | research.md table (0.1.6 on npm; the table also lists 0.1.5 for the Owner's local repo) | kit dependencies |
| barcode-detector | 3.2.4 | research.md table | kit dependencies |
| tmcp | 1.20.1 | research.md table | garage dependencies |
| @tmcp/adapter-valibot | 0.1.7 | research.md table | garage dependencies |
| @tmcp/transport-stdio | 0.5.2 | research.md table | garage dependencies |
| @faker-js/faker | 10.6.0 | research.md table and data-model.md line 79 | both apps devDependencies |
| @vite-pwa/sveltekit | 2.0.4 | research.md table and milestones.md line 118 | both apps devDependencies |
| @playwright/test | 1.65.1 | no pin, so bun resolved the latest | root devDependencies, `^1.65.1` |
| sharp | 0.35.5 | no pin, so bun resolved the latest | root devDependencies, `^0.35.5` |

### Install results

- First root `bun add -d` (the first install, which wrote `bun.lock`): exit 0. Last lines: `installed sharp@0.35.5` and `187 packages installed [100.35s]`.
- `bun install` at the root, after the library and app adds: exit 0. The whole output was three lines, so these are the last 20 lines:

  ```
  bun install v1.4.5 (a7733435c)
  Checked 230 installs across 293 packages (no changes) [1.71s]
  ```

- `bun install` at the root, final, after the fixes below: exit 0.

  ```
  bun install v1.4.5 (a7733435c)
  Checked 232 installs across 295 packages (no changes) [1.91s]
  ```

- `bun install --frozen-lockfile` at the root, final: exit 0, `Checked 232 installs across 295 packages (no changes) [2.02s]`. The lock already matches every package.json.

### bun.lock entries and TypeScript

`bun.lock` has one entry for each named package at the versions above, and one `workspace:` entry for each of `@ossuary/core`, `@ossuary/transport`, `@ossuary/kit` and `@ossuary/garage`. Each root tool name has one key in the lock.

TypeScript is at line 649: `"typescript": ["typescript@6.0.3", ...]`. It is the only TypeScript entry in the lock, and 6.0.3 is a 6.x version. `node_modules/.bin/tsc --version` prints `Version 6.0.3`.

### Size

`du -sh node_modules` at the root: `207M` (final). The reading after the library and app adds, before the root tools, was `198M`. The largest unpacked entries in `node_modules/.bun` were `typescript@6.0.3` (24M), `@rolldown/binding-linux-x64-gnu@1.3.4` (22M), `@img/sharp-libvips-linux-x64@1.3.4` (18M), `playwright-core@1.65.1` (14M) and `prettier@3.10.1` (12M). A download is compressed, so none comes near 300 MB. Each app folder holds 156K of links into that store, and the other workspace folders hold under 24K each.

### Checks (final state)

| Check | Command | Result |
| --- | --- | --- |
| Format, task files | `bunx prettier --check` on root `package.json`, `tsconfig.json`, `eslint.config.js` and `prettier.config.js`; on packages core, transport and kit `package.json` and `src/index.ts`; on `tools/garage/package.json` and `src/index.ts`; on `apps/visits/package.json`, `apps/tally/package.json` and `.kiro/progress.md` | exit 0, "All matched files use Prettier code style!" |
| Format, lockfile | `bunx prettier --check bun.lock` | exit 0 |
| Format, evidence | `.kiro/evidence.md` | Not run. `bunx prettier --file-info .kiro/evidence.md` reports `"ignored": true` from `.prettierignore` (task 5.2). This section is appended, and Prettier would have changed lines that are already in the file, so no Prettier write was run on it. |
| Lint | `bunx eslint packages tools scripts` | exit 2: `No files matching the pattern "scripts" were found.` `scripts/` holds no file until task 7.1. Not fixed, because no written file fails. |
| Lint, split | `bunx eslint packages tools` | exit 0 |
| Lint, scripts | `bunx eslint scripts --no-error-on-unmatched-pattern` | exit 0, nothing to lint |
| Types, core | `bunx tsc --noEmit` in `packages/core` | exit 0, TypeScript 6.0.3 |
| Types, transport | `bunx tsc --noEmit` in `packages/transport` | exit 0, TypeScript 6.0.3 |
| Types, garage | `bunx tsc --noEmit` in `tools/garage` | exit 0, TypeScript 6.0.3 |
| Types, kit | `bun run check` in `packages/kit` (`svelte-check --tsconfig ./tsconfig.json`) | exit 0: `svelte-check found 0 errors and 1 warning in 1 file`. The warning says the kit has no `.svelte` input yet, which is expected until M3. |

### Fixes

Each fix changed the root `package.json`, which tasks 5.1 and 5.4 write. Each one answers a failing check that traces to a root config from task 5.2. Bun kept each app's packages in that app's own `node_modules`, so the root tools and the root config imports could not reach them. The first pass gave these results, and the final results above supersede them.

1. `bunx prettier --check` failed with `Cannot find package 'prettier-plugin-svelte'`, because root `prettier.config.js` loads that plugin. Fix: declare `prettier-plugin-svelte` at the root.
2. `bunx prettier --check` failed with `Cannot find package 'prettier-plugin-tailwindcss'`. `apps/visits/prettier.config.js` and `apps/tally/prettier.config.js` load it, and Prettier resolved plugin names from the working directory, which is the root. Fix: declare `prettier-plugin-tailwindcss` at the root.
3. `bunx eslint` failed with `Cannot find package '@eslint/js'`, because root `eslint.config.js` imports it. That first run also fetched a temporary eslint copy from the registry. Fix: declare `eslint`, `@eslint/js`, `eslint-config-prettier`, `eslint-plugin-svelte`, `globals` and `typescript-eslint` at the root, at the ranges the apps use.
4. `bunx tsc --noEmit` in `packages/core`, `packages/transport` and `tools/garage` failed with `TS2688: Cannot find type definition file for 'bun'`, because root `tsconfig.json` names `types: ["bun"]`. That first run also fetched a temporary `tsc` package from the registry. Fix: declare `@types/bun` and `typescript` (`^6.0.3`) at the root.
5. `bun run check` in `packages/kit` failed with `svelte-check: command not found`. Fix: declare `svelte-check` at the root. Bun found it through the root `node_modules/.bin`.

The temporary registry copies did not change the repository. After the first bunx runs, `bun.lock` had no `tsc` entry, and its `eslint` entry was the apps' `10.15.0`. Both were checked before the root tools were added.

### Decisions, task 5.4

- Install method: `bun add`, as listed above. No hand edits.
- Placement: the split that the task gave. `@faker-js/faker` and `@vite-pwa/sveltekit` are devDependencies, as the task asked. Vite bundles any package that app code imports, whatever section it sits in, so this split does not change the bundle. No build has run yet.
- Pins: the task named `plan/milestones.md` as the pin source, and that file pins only `@vite-pwa/sveltekit` 2.0.4. The other pins come from the Plan's version table in `plan/research.md`, and faker's from `plan/data-model.md`. I read "the Plan pins" as covering those. If the Owner meant milestones.md alone, those packages should resolve to their latest versions, and `bun.lock` would change.
- Pin style: exact for the pinned versions and caret for the rest, as Bun writes them. The root tools use the apps' ranges, so the lock keeps one copy of each.
- TypeScript: the task's condition for adding a root TypeScript ("no package in the lockfile resolves TypeScript") did not hold, because `apps/visits` and `apps/tally` resolve `typescript@6.0.3`. A root copy at `^6.0.3` was still added, because the root `tsc` needs one in `node_modules/.bin`. The lock still holds one TypeScript.
- Root tools beyond the task's list, each needed by fixes 1 to 5: `eslint` `^10.15.0`, `@eslint/js` `^10.0.1`, `eslint-config-prettier` `^10.1.8`, `eslint-plugin-svelte` `^3.24.1`, `globals` `^17.14.0`, `typescript-eslint` `^8.72.2`, `prettier` `^3.10.1`, `prettier-plugin-svelte` `^4.1.1`, `prettier-plugin-tailwindcss` `^0.8.1`, `svelte-check` `^4.7.8`, `typescript` `^6.0.3` and `@types/bun` `^1.4.5`. `@types/bun` is not on the task's list, but Requirement 9.2 requires `types: ["bun"]`, so the root config needs it to resolve.
- `svelte-check` sits at the root, so the kit's check script reaches it without the kit declaring it.
- `svelte` is not declared at the root or in `packages/kit`. The Prettier and ESLint runs passed without it. M3 will need it once the kit has `.svelte` files.

### Observed facts

- Layout: the root `node_modules` holds only the root packages. Each app folder holds its own links, and the shared store is `node_modules/.bun`.
- The root install ran the `visits` workspace's lifecycle step. Both apps now have a `.svelte-kit` folder. Both `.gitignore` files ignore it (root line 2, each app line 8).
- Hook output seen in task 5.4: none. No hook output appeared in any tool result during this task, so the count is 0.

### Progress file

`.kiro/progress.md` changed on two lines only: `Last finished task:` (now 5.4, with a note) and `Next task:` (now `6 (M0 Kiro content, documents and licence), starting at 6.1`). A diff against the copy taken before the edit shows only those two lines. The six `HUMAN NEEDED:` lines, `Routing:`, `Cut line:` and `Pending commits:` are unchanged. `bunx prettier --check .kiro/progress.md` exits 0.

### Open items and risks

- `bunx eslint packages tools scripts` exits 2 until `scripts/` holds a file (task 7.1 or later). The orchestrator decides whether task 5.4 counts as closed while that item is open.
- `svelte` is not declared (see Decisions).
- The kit's `svelte-check` warning about missing `.svelte` input is expected until M3.

### Result

Install exit 0, frozen-lockfile exit 0, TypeScript 6.0.3, `node_modules` 207M, Prettier pass, ESLint pass on `packages` and `tools`, `tsc` pass in core, transport and garage, kit check pass with one expected warning. Not passed: the ESLint command that names `scripts`.

## Decisions, task 7

- Run order. The Owner asked for task 7 now, so it runs before task 6 (tasks 6.1 to 6.7), which is still queued. The task 7 files read root configs, the hook files, `packages/core` and the two ledgers. None of them is an output of task 6, so the order is safe. The Progress_File states the same order.
- Owner order and the Stop_Hook script: no edit was made under `.kiro/hooks`, `.kiro/agents`, `.kiro/settings`, `.kiro/steering` or `.kiro/skills`. Each hook defect found is written as a HUMAN NEEDED line for the Owner, not fixed here.

## Task 7.1: frozen-wire hash guard

Requirements 5.2, 5.5 and 29.13. Files written: `scripts/check-wire-frozen.ts`. Read before the work: the 7.1 text in `tasks.md`, Requirements 5 and 29, the verification pipeline section of `design.md`, and `.kiro/steering/invariants.md` rule 3.

Checks run in this session:

1. `bun scripts/check-wire-frozen.ts` from the repository root. Output: `wire-freeze skip: packages/core/src/wire.ts does not exist yet`. Exit code 0.
2. `ls -la .kiro/wire.sha256` after check 1. Output: `No such file or directory`, exit code 2. The guard wrote no record.
3. `bunx prettier --write scripts/check-wire-frozen.ts` reported the file as unchanged. `bunx prettier --check scripts/check-wire-frozen.ts` printed `All matched files use Prettier code style!`, exit code 0.
4. `bunx eslint scripts/check-wire-frozen.ts`: exit code 0, no output.

Hook output seen in task 7.1: none. Hook firings counted: 0.

## Decisions, task 7.1

- Missing `packages/core/src/wire.ts` gives `skip`, exit 0, and no record is written.
- No record and a present `wire.ts` (the first run after sync-core task 1.2): the guard writes the SHA-256 and a newline to `.kiro/wire.sha256`, creates `.kiro` if needed, and passes.
- A record that does not hold one 64-character hex line fails with a message. The guard never overwrites a damaged record. The comparison ignores letter case.
- A mismatch while `.kiro/unfreeze` exists passes. The guard does not rewrite the record in that window, because the unfreeze procedure rewrites it (Requirement 5.2).
- A mismatch without `.kiro/unfreeze` fails and prints the current and the recorded SHA-256 values, so both hashes appear in the output.
- Exit codes: 0 for pass and skip, 1 for fail. The output line has the form `wire-freeze <status>: <message>`.
- Paths are relative to the current directory, as the design requires for temporary-folder tests. `mkdir` is imported from `node:fs/promises`. File reads and writes use `Bun.file` and `Bun.write`, and hashing uses `Bun.CryptoHasher`.
- Not yet exercised: the record-writing and mismatch branches, because no `wire.ts` exists in the repository. Task 7.2 runs them in temporary folders.

## Task 7.2: property test for the frozen-wire guard

Requirements 5.1, 5.5, 29.13 and 29.14. Property 3, "The frozen-wire guard rejects any content, from any caller". Files written: `scripts/check-wire-frozen.test.ts`, with two property tests and three examples.

Checks run in this session:

1. `FC_NUM_RUNS=25 bun test scripts/check-wire-frozen.test.ts`: 5 pass, 0 fail, 207 expect calls, exit code 0. The run printed a line for each test, including the two Property 3 tests.
2. `env -u FC_NUM_RUNS bun test scripts/check-wire-frozen.test.ts`, the default count: 5 pass, 0 fail, 205 expect calls, exit code 0.
3. A second capped run after the first: 0 fail, 209 expect calls, exit code 0. Before and after that run, `grep -c '^- blocked edit to wire\.ts at ' .kiro/evidence.md` printed 0. The tests wrote nothing into the repository ledger. No `/tmp/ossuary-wire-*` folder was left behind.
4. `bunx prettier --check scripts/check-wire-frozen.test.ts`: exit code 0. `bunx eslint scripts/check-wire-frozen.test.ts`: exit code 0.
5. PBT status for "7.2 Write property test for the frozen-wire guard" set to passed.

Counterexamples: none. No property failed, so no fix was needed.

Hook output seen in task 7.2: none. The freeze hook ran only inside the tests, in temporary folders. Hook firings counted for the repository: 0.

## Decisions, task 7.2

- Both properties spawn the real scripts (`scripts/check-wire-frozen.ts` and `.kiro/hooks/scripts/freeze-wire.sh`, by absolute path) with the spawn `cwd` set to a fresh temporary folder. Every path inside those scripts is relative, so the repository's `wire.ts`, record and evidence stay untouched. The proof above checks that.
- The run count reads `FC_NUM_RUNS`. The count is capped at 25 because each case starts processes. An unset or non-integer value uses 25.
- The guard property uses a fixed recorded content. Random bytes almost never equal it, so one quarter of the generated contents are the recorded bytes, which exercises the "identical" branch.
- The hook property covers the five write tools named in the matcher (`write`, `fs_write`, `str_replace`, `fs_append`, `delete_file`) and both branches: a naming event blocks unless `.kiro/unfreeze` exists, and every other event passes.
- "Names the file" means the path string appears anywhere in the tool-call JSON. This matches the hook's own grep and the property wording. It also means a write whose content mentions the path is blocked. That is a defect against Requirement 5.1, which says "targets". It is reported as HUMAN NEEDED in the Progress_File and is not fixed here, because `.kiro/hooks` is not the Builder's to write.
- The non-naming generator leaves out any text that the hook's grep also matches. The grep treats the dot in `wire.ts` as any character, so a name such as `wire_ts` passes the spec's wording and is still blocked by the hook. The exclusion keeps this property from failing on that known over-block. The over-block is reported in the same HUMAN NEEDED line.
- The three examples cover the three branches the property does not reach: skip with no record, first-run recording, and a mismatch inside an unfreeze window.
- Test folders are created under the operating system temporary directory and removed by each test. That is the only deletion outside the Monorepo in this task, and the task text asks for temporary folders.
- The shell tool in this session has no `warning` parameter, so the `LongRunningPBT` warning could not be passed with the property test runs.

## Task 7.3: Verify_Script

Requirements 9.3, 9.4, 9.5, 9.6, 9.7 and 6.5. Files written: `scripts/verify.ts`. Read before the work: the 7.3 text in `tasks.md`; Requirement 9; the verification pipeline table and the Stop hook paragraph in `design.md`; `scripts/check-wire-frozen.ts` from task 7.1; the root `package.json`, `tsconfig.json`, `eslint.config.js` and `.prettierignore`.

Runs in this session, each with its output read:

1. `bun scripts/verify.ts --fast` before any fix. Exit code 1. Table as printed:

   ```
   step          result  seconds
   wire-freeze   skip       0.00
   format        fail       1.20
   lint          fail       1.71
   types         pass      28.99
   unit tests    pass       0.64
   build:visits  skip       0.00
   build:tally   skip       0.00
   e2e           skip       0.00
   ```

   The lint row failed with 25 parser errors, all of the form "No tsconfigRootDir was set, and multiple candidate TSConfigRootDirs are present", on root configs, `packages`, `tools` and `scripts` files. The fix is in the next section.

2. Smallest fix, in `eslint.config.js` (task 5.2's file), described under "Fix, task 7.3" below. `bunx prettier --check eslint.config.js`: exit 0. `bunx eslint .` after the fix: exit 1, 16 errors, all in files under `apps/`.

3. `bun scripts/verify.ts --fast` after the fix. Exit code 1. Table as printed:

   ```
   step          result  seconds
   wire-freeze   skip       0.00
   format        fail       1.26
   lint          fail       7.20
   types         pass      28.13
   unit tests    pass       0.65
   build:visits  skip       0.00
   build:tally   skip       0.00
   e2e           skip       0.00
   ```

4. `bun scripts/verify.ts` without the flag. Exit code 1. Table as printed:

   ```
   step          result  seconds
   wire-freeze   skip       0.00
   format        fail       1.15
   lint          fail       7.39
   types         pass      28.09
   unit tests    pass       0.63
   build:visits  pass       4.00
   build:tally   pass       3.90
   e2e           skip       0.00
   ```

What fails, and why. Both failing rows come from files that task 4.1 scaffolded under `apps/`. The task text says not to change the apps, so they are reported here and left as they are.

- `format`: Prettier warns on `apps/tally/eslint.config.js`, `apps/tally/tsconfig.json`, `apps/visits/eslint.config.js` and `apps/visits/tsconfig.json`.
- `lint`: 16 errors. They are the eight files under each app that the app's own ESLint config reads: `eslint.config.js`, `prettier.config.js`, `vite.config.ts`, `src/app.d.ts`, `src/lib/index.ts`, `src/routes/+layout.ts`, `src/routes/+layout.svelte` and `src/routes/+page.svelte`. Each app's `eslint.config.js` sets `projectService: true` with no `tsconfigRootDir`, so the same parser error occurs. The fix there is the same one-line change made to the root config, and it belongs to task 4.1 or the Builder's M0 Gate work.

Builds: both app builds exited 0 (rows `pass`). `e2e` skipped, because `e2e/` holds no spec file.

Hook output seen in task 7.3: none. The Stop hook was not fired by this session; the verify runs above were made by hand.

## Fix, task 7.3

- File: `eslint.config.js`, the first `languageOptions` block (the one with `parserOptions: { projectService: true }`).
- Change: `tsconfigRootDir: import.meta.dirname` was added to that `parserOptions`, with a one-line comment. The lint row failed on the root config, on a file the task 7.3 proof must lint (`scripts/verify.ts` and `scripts/check-wire-frozen.ts`). The parser error names the fix itself: it asks for an explicit `tsconfigRootDir` when several tsconfig roots exist.
- Evidence it worked: `bunx eslint .` dropped from 25 errors to 16 errors. The 16 that remain are in `apps/`, and none is in `packages`, `tools` or `scripts`. `bunx prettier --check eslint.config.js` exits 0.
- Scope: no other line of `eslint.config.js` changed. The app configs were not touched.

## Decisions, task 7.3

- The step list and order are the design's: wire-freeze, format, lint, types, unit tests, build:visits, build:tally, e2e. Each step runs even after an earlier failure, so the table shows every row. The exit code is 1 when any row is `fail`.
- The commands run through `process.execPath`, which is the Bun binary that runs the script, with `bun x` for `bunx` tools. Each command runs with the repository root (`process.cwd()`) as its working directory, except the type checks, which run in their own workspace.
- Types: `tsc --noEmit` in `packages/core`, `packages/transport` and `tools/garage`, and `svelte-check --tsconfig ./tsconfig.json` in `packages/kit`, `apps/visits` and `apps/tally`. The kit uses svelte-check because the kit's `check` script from task 5.3 does. A workspace with no `.ts` or `.svelte` file under `src/` is skipped.
- Types, scripts and e2e: the root `tsconfig.json` is the only config that covers `scripts` and `e2e` (task 5.2 risk 5). One more sub-check runs `tsc --noEmit -p tsconfig.json` at the root when either folder holds a `.ts` file. That root run also re-checks `packages` and `tools`, which adds a few seconds and changes no result.
- The types row is `fail` when any sub-check fails, and `skip` when none ran. The failing sub-check's output is printed under the table.
- Unit tests: `bun test packages tools scripts apps`, with only those directories that exist. The step is `skip` when no `*.test.ts` file exists under them. `e2e` is not in the list, so Playwright specs stay out.
- e2e: `skip` while `e2e/` holds no `*.spec.ts` file, as Requirement 9.4 says. Otherwise `bun x playwright test`.
- `--fast`: the two build rows and the e2e row still print. Each shows `skip` with the note `skipped by --fast`, so a fast run cannot be read as a full one. Seconds read `0.00` for those rows.
- wire-freeze: `skip` while `packages/core/src/wire.ts` is missing. Otherwise it runs `scripts/check-wire-frozen.ts`.
- Output: each step runs with its output captured. Before the table, each failed step prints its last 60 lines. The table comes last, so the Stop hook's `tail -40` ends on the table.
- The exit code is set with `process.exitCode` rather than `process.exit`, so the table is written in full before the process ends.
- The main program runs only under `import.meta.main`. `exitCodeFor` and `formatTable` are exported and pure, for task 7.4.
- The directories and files are listed with `Bun.Glob`. Directory checks use `node:fs/promises` `stat`, because Bun has no directory-existence call in these files.
- Skipped trees are `node_modules`, `.svelte-kit` and `build`.
- Open item 3 decision: the unit-test scope is the design's `packages tools scripts apps`. The root `package.json` `test` script still names only `packages tools scripts`, as the Plan gives. That is a difference from the design, and the root script was not changed.

## Correction, task 7.3

Checked against the saved outputs, `/tmp/ossuary-7.3-fast.out` and `/tmp/ossuary-7.3-lint-after-fix.out`. Three statements in "Task 7.3" were too broad.

1. The first lint run had 25 errors, not only the ones on the root, packages, tools and scripts files. The tail of the lint output shows 7 of them. The other 18 are the 16 errors under `apps/` that remain after the fix, and 2 root or package files that the fix cleared. The 9 errors cleared by the root change are the 2 errors on root `eslint.config.js` and root `prettier.config.js`, plus the errors on `packages/core`, `packages/kit`, `packages/transport`, `tools/garage` and the three `scripts` files. The 16 `apps/` errors are unchanged by the root fix.
2. The sentence that the app configs need "the same one-line change" is not tested. No app config was edited, so the statement is a likely fix, not an observed one.
3. The sentence that Bun has no directory-existence call was not checked. `verify.ts` uses `stat` from `node:fs/promises` for directory checks, and that is the only fact recorded here.

Hook output: the Stop hook did not show any output in this task. This session made no stop, so the verify runs were made by hand and not by the hook.

## Task 7.4: property test for the Verify_Script

Requirements 9.3, 9.4 and 9.5. Property 2, "Verify's exit code is the aggregation of its own step results". Files written: `scripts/verify.test.ts`, with one property test and two examples.

Checks run in this session:

1. `bun test scripts/verify.test.ts`: 3 pass, 0 fail, 206 expect calls, exit code 0. The property ran at fast-check's default of 100 runs, since the run count is not capped for this pure test. The output had no verify table, so importing `verify.ts` did not run the main program.
2. `bunx prettier --check scripts/verify.test.ts`: exit code 0. `bunx eslint scripts/verify.test.ts`: exit code 0.
3. PBT status for "7.4 Write property test for the Verify_Script" set to passed.

Counterexamples: none. No property failed, so no fix was needed.

Hook output seen in task 7.4: none.

## Decisions, task 7.4

- The property generates arrays of step results with a random step name (any string), a result of pass, fail or skip, and a seconds value from 0 to 100000 with no NaN. It checks that `exitCodeFor` returns 1 exactly when some result is fail, and that `formatTable` returns a string for every such array, so printing the table cannot throw.
- The run count reads `FC_NUM_RUNS`, default 100. No spawn happens, so no cap applies.
- Two examples cover the empty and skip-only runs, and a run with one failed step, which checks the table's seconds to two decimals.

## Task 7.5: example tests for the Stop_Hook script

Requirements 8.4 and 8.5. Files written: `scripts/hooks.test.ts`, with three examples. This is a script test that runs `.kiro/hooks/scripts/green-before-stop.sh` by hand, with a stub `scripts/verify.ts` in a temporary folder. It is not a hook firing. No Kiro Stop event happened in this task.

Checks run in this session:

1. `bun test scripts/hooks.test.ts`: 3 pass, 0 fail, 16 expect calls, exit code 0. The three examples are: the first and second failing runs block with the stub's failure output; the third failing run prints nothing, exits 0 and appends the 3-try line to the temporary evidence file; a passing stub clears the counter, so the next failure starts again at "try 1 of 3".
2. `/tmp/ossuary-stop-count` after the run: `No such file or directory`, exit code 2.
3. `grep -c '^- verify still failing at stop after 3 tries' .kiro/evidence.md` on the repository ledger: 0, so no test line reached the repository ledger. `ls -d /tmp/ossuary-stop-*` after the run: 0 folders left.
4. `bunx prettier --check scripts/hooks.test.ts`: exit code 0. `bunx eslint scripts/hooks.test.ts`: exit code 0.

Counterexamples: none. No example failed.

Hook output seen in task 7.5: none.

## Decisions, task 7.5

- The stop run keeps the real verify out. The hook finds `scripts/verify.ts` and `.kiro/evidence.md` from the current directory, not from its own location, so the test sets the spawn `cwd` to a fresh temporary folder that holds only the stub. The copy approach in the Hazards list was not needed. The test also refuses any folder that is not under the system temporary directory, and refuses the repository itself.
- The counter at `/tmp/ossuary-stop-count` is cleared before and after every example, because the script hard-codes that path and the live Stop hook uses it too.
- Each example has a 120000 ms timeout, since each run starts two `bun` processes.
- The hook runs by its absolute path, which exercises the executable bit that Kiro uses.
- The stub prints one line that contains the text "stub verify: step types failed", and the test checks that the block reason carries it.
- Temporary folders are removed by the test, as in task 7.2.
- Reading the script (not run): the counter is not reset when a session starts, so a count left by an earlier session can end a later session's retries after one try. The Progress_File carries a HUMAN NEEDED line for this, because the hook file is Owner-approved.

## Task 7.6: repository check script

Requirements 3.7, 5.5, 6.2, 6.3, 6.6, 7.2, 8.9, 28.2, 28.3, 28.4 and 28.5. Files written: `scripts/check-repo.ts`. Read before the work: the 7.6 text in `tasks.md`; Requirements 6, 7.2, 8.9 and 28; the repository-level submission checks table and the repository invariants table in `design.md`.

Run in this session: `bun scripts/check-repo.ts` from the repository root, with the output read:

```
pass kiro-not-ignored: git check-ignore prints nothing for .kiro/progress.md
pass no-commit-before-submission: no commits yet
fail license-mit-holder-year: LICENSE is missing
pass two-sveltekit-app-folders: apps/visits and apps/tally are separate SvelteKit projects named visits and tally
pass no-unfreeze-file: .kiro/unfreeze is absent
pass third-party-matches-generator: THIRD_PARTY.md is not due yet (M8), so nothing to compare
pass no-zod-dependency: no zod dependency in 7 package.json files
pass no-on-directive-or-reactive-statement: no on: directive or $: statement in 17 source files
pass no-em-or-en-dash: no dash characters in 33 text files
pass no-server-routes: no +server or +page.server file under apps
checks failed: 1 of 10
```

Exit code: 1. The one failure is `LICENSE`, which task 6.7 writes. That failure is expected now.

Negative control. The source rules are not vacuous. A scratch folder at `/tmp/ossuary-7.6-control` holds `docs/bad.md` with an en dash, `apps/visits/src/routes/+page.svelte` with `on:click` and a `$:` statement, `apps/visits/src/routes/+server.ts`, and a root `package.json` that lists `zod`. Running the script there (`bun /home/node/Documents/GitHub/ossuary/scripts/check-repo.ts` with that folder as the current directory) gave `fail` for `no-zod-dependency`, for `no-on-directive-or-reactive-statement` at `apps/visits/src/routes/+page.svelte:1`, for `no-em-or-en-dash` at `docs/bad.md:1`, and for `no-server-routes`. The other six checks failed there too, because the folder is not a repository and has no `LICENSE`. The scratch folder is left in `/tmp`, because the safe defaults keep deletes inside the Monorepo.

Hook output seen in task 7.6: none.

## Decisions, task 7.6

- Each check prints one line, `pass` or `fail`, with its name and detail. The run exits 1 when any check fails.
- Git is called with `check-ignore`, `rev-parse --verify --quiet HEAD` and `log --format=%cI` only. None changes the repository.
- `.kiro` is not ignored when `git check-ignore .kiro/progress.md` prints nothing and exits 1, which git uses for "not ignored".
- Commit dates: the calendar date in each commit's own offset is compared with 2026-10-30, the first day of the submission period. With no commits the check passes.
- LICENSE: it must contain the MIT title, the standard permission sentence, and a copyright line for 2026 with the holder Michael Obubelebra Amachree. The copyright sign may be written as `(c)` or as the symbol.
- Apps: `apps/visits/package.json` and `apps/tally/package.json` must exist, each named after its folder, and each must depend on `@sveltejs/kit`.
- THIRD_PARTY.md: while the file is absent the check passes with the note "not due yet (M8)". That follows the task text, which says the match applies once the file exists. Once the file exists, the check needs `scripts/third-party.ts` and compares the file byte for byte with the output of `bun scripts/third-party.ts --print`. The `--print` mode is a contract this check sets for the M8 generator, and that generator does not exist yet. M8 must build it.
- zod: every dependency name in the root `package.json` and in the workspace `package.json` files is checked for `zod`, `zod-*` and `@zod/*`.
- `on:` directives and `$:` statements are checked line by line in `.svelte`, `.ts` and `.js` files under `apps` and `packages/kit`. A `$:` counts when it starts a line or follows `;` or `{`.
- Dashes: the check reads text files of the types `md`, `svelte`, `ts`, `js`, `mjs`, `cjs`, `css`, `html`, `json`, `toml`, `txt`, `svg`, `webmanifest`, `yml` and `yaml` under `docs`, `apps`, `packages/kit` and `README.md`. Binary files are left out, so byte patterns in images cannot match by chance.
- Server routes: `+server` and `+page.server` files with a `.ts` or `.js` extension under `apps` fail the check. The `.js` form is included because it would break the same static-app rule. Requirement 7.2 names only `.ts`, so this goes one step past the text.
- `node_modules`, `.svelte-kit` and `build` folders are skipped everywhere.

## Final checks, task 7

Each command was run in this session after the last edit, and the exit code was read.

- `bun test scripts`: 11 pass, 0 fail, 425 expect calls, exit code 0. The run covered `scripts/check-wire-frozen.test.ts`, `scripts/verify.test.ts` and `scripts/hooks.test.ts`.
- `bunx eslint scripts`: exit code 0.
- `bunx tsc --noEmit -p tsconfig.json`: exit code 0. The first run exited 2 with TS5097 in `scripts/verify.test.ts`, which is fixed as recorded below.
- `bunx prettier --check` on `scripts/check-wire-frozen.ts`, `scripts/check-wire-frozen.test.ts`, `scripts/verify.ts`, `scripts/verify.test.ts`, `scripts/hooks.test.ts`, `scripts/check-repo.ts`, `eslint.config.js` and `.kiro/progress.md`: exit code 0.
- Dash scan with `grep -P '\x{2013}|\x{2014}'` over those files and over `.kiro/evidence.md`: no match. The pattern was first checked on a known en dash and a known em dash, and each matched.
- Repository state after the tests: `.kiro/wire.sha256`, `.kiro/unfreeze` and `packages/core/src/wire.ts` do not exist. `/tmp/ossuary-stop-count` does not exist. No `/tmp/ossuary-wire-*` or `/tmp/ossuary-stop-*` folder is left.

## Fix, task 7.4 (import extension)

- File: `scripts/verify.test.ts`, my own file. The import read `./verify.ts`. Root `tsc --noEmit -p tsconfig.json` failed with TS5097, because the root `tsconfig.json` does not set `allowImportingTsExtensions`.
- Change: the import now reads `./verify`, which `moduleResolution` `bundler` resolves. The root tsconfig was not changed.
- Evidence: `bun test scripts/verify.test.ts` still gives 3 pass, 0 fail. Root `tsc --noEmit -p tsconfig.json` exits 0. Prettier check and ESLint on the file exit 0.

## Decisions, task 7, test paths and fixes

- Test paths. The three test files sit beside their scripts: `scripts/check-wire-frozen.test.ts`, `scripts/verify.test.ts` and `scripts/hooks.test.ts`. That follows the paths the task text names. The steering rule about a `test/` folder does not apply to these paths.
- Smallest fixes made in task 7 are listed here: the `tsconfigRootDir` line in the root `eslint.config.js` (section "Fix, task 7.3"), and the extensionless import in `scripts/verify.test.ts` (section "Task 7.6", fix under 7.4). No other file outside `scripts/` was changed, apart from the checkbox ticks in `tasks.md`, the two ledgers and the one `eslint.config.js` line.

## Correction, task 7 (final)

Three statements in task 7 need a correction. Each one was checked against the disk or the script text in this session.

1. "No other file outside `scripts/` was changed" (Decisions, task 7) is not complete. The two app builds in the task 7.3 proof wrote `apps/visits/build` and `apps/tally/build`, and `vite build` refreshed each app's `.svelte-kit` folder. `git check-ignore` prints both build paths and exits 0, so both are ignored. Scratch outputs were written under `/tmp`: `/tmp/ossuary-7.3-fast.out`, `/tmp/ossuary-7.3-fast-after-fix.out`, `/tmp/ossuary-7.3-full.out`, `/tmp/ossuary-7.3-lint-after-fix.out`, `/tmp/ossuary-7.6-check-repo.out` and the control folder `/tmp/ossuary-7.6-control`. None was deleted, because the safe defaults keep deletes inside the Monorepo.
2. Task 7.2, "the hook property covers the five write tools named in the matcher". That wording is wrong. The generator varies `tool_name` over five write-tool names, but `freeze-wire.sh` does not read `tool_name`. Kiro's matcher, `write`, decides which calls reach the hook. The property tests only what the script does with the JSON it receives.
3. Task 7.3, "the Stop hook was not fired by this session". The accurate statement is that no Stop event happened in this session, and no hook output was seen in any tool result.

## Task 6.2 and 6.3: copy the six spec folders and test the copy

Source: `.kiro/reports/task-6-2-6-3.md`. Commands were run from the repository root.

- `bunx prettier --write scripts/copy-specs.ts scripts/copy-specs.test.ts`: both files written. Exit code not recorded.
- `bun scripts/copy-specs.ts`: printed `copied 6 spec folders: sync-core, transport-and-kit, visits-app, tally-app, garage-and-lab, release-finish`. Exit code not recorded.
- `ls .kiro/specs`: 7 folders (the six above and `ossuary-full-build`).
- sha256 of the five umbrella files (`.config.kiro`, `design.md`, `requirements.md`, `tasks.md`, `tasks.meta.json`) before and after the copy: identical. `tasks.md` hashes to `614ea87cdd69a40643f058ae3ae0efbb4e116e0b05e3799a8b8f302b359ad617` both times.
- `bun test scripts/copy-specs.test.ts`: 1 pass, 0 fail, 200 expect calls, 1483 ms. Exit code not recorded. The test is "Property 1: spec copy is idempotent and leaves the umbrella spec alone". The run count was capped at 25 (`FC_NUM_RUNS`). Scratch folders went under `node_modules/.cache` and none under `/tmp`.
- Not run: `tsc`, `svelte-check` and `eslint` on the two files.
- Result: the six spec folders are copied and the umbrella spec is unchanged. The ESLint and Prettier follow-up is under "Gate M0 format and lint cleanup" below.

## Task 6.4: Kiro power and skill files

Source: `.kiro/reports/task-6-4.md`.

- `mkdir -p .kiro/skills powers/ossuary-garage .kiro/reports`, then `cp -r plan/kiro/power/skills/offline-first-sync .kiro/skills/` and `cp -r plan/kiro/power/. powers/ossuary-garage/`. Exit codes not recorded for the copies.
- `diff .kiro/skills/offline-first-sync/SKILL.md powers/ossuary-garage/skills/offline-first-sync/SKILL.md`: no output, exit code 0.
- Files placed: `.kiro/skills/offline-first-sync/SKILL.md`, `powers/ossuary-garage/plugin.json`, `powers/ossuary-garage/mcp.json`, `powers/ossuary-garage/skills/offline-first-sync/SKILL.md`.
- `plugin.json` parsed with Bun: `$schema`, `name`, `version` (0.1.0), `description`, `author` and `keywords` are all present.
- `mcp.json`: one server, `garage`, `"type": "stdio"`, no `disabled` key.
- Result: the power and the skill are in place and the two skill files are identical.

## Task 6.5: AGENTS.md and .gitignore

Source: `.kiro/reports/task-6-5.md`.

- `cp plan/repo-files/AGENTS.md AGENTS.md`. `AGENTS.md` did not exist before. Exit code not recorded.
- `cmp plan/repo-files/AGENTS.md AGENTS.md`: no output, exit code 0.
- `diff .gitignore plan/repo-files/gitignore`: no output, exit code 0.
- `grep -n 'plan' .gitignore`: `14:plan/`.
- `grep -n 'kiro' .gitignore`: `16:# Do not ignore .kiro or anything under it. The contest rules require it.` This is a comment, not a rule.
- `git check-ignore -v .kiro .kiro/progress.md plan`: only `.gitignore:14:plan/	plan`. `.kiro` and `.kiro/progress.md` are not ignored.
- Result: both files match the Plan. `.gitignore` was not edited. The comment on line 16 is still an open owner decision.

## Task 6.6: docs copies and threat model

Source: `.kiro/reports/task-6-6.md`.

- An `awk` loop copied `plan/protocol.md`, `architecture.md`, `data-model.md` and `ux.md` to `docs/`. It drops the front matter and the `[Back to README]` lines. Exit code not recorded.
- A second run into `tmp-6-6/`, then `cmp` on each file: all four identical. The temporary folder was removed. No `Back to README` line is left in `docs/`.
- Wrote `docs/threat-model.md`: an intro paragraph, the table from section 8 of `plan/protocol.md`, and a list of four limits (a Circle member can forge changes; a lost or seized phone exposes its data; keys cannot be rotated; a photographed pairing code can join a Circle).
- `grep -c $'\xe2\x80\x94\|\xe2\x80\x93' docs/*.md`: 0 em dashes and 0 en dashes in every file. Exit code not recorded.
- Result: the four docs are copied and the threat model is written. The later review (`.kiro/reports/task-9-2-review.md`, finding 7) notes the threat model adds a row and a section beyond the plan. No decision was logged for that at the time.

## Task 6.7: MIT LICENSE

Source: `.kiro/reports/task-6-7.md`.

- Wrote `LICENSE` with the standard MIT text. Requirements 8.9 and 28.2.
- `head -1 LICENSE`: `MIT License`.
- `grep -n "^Copyright (c) 2026 Michael Obubelebra Amachree$" LICENSE`: line 3 matches.
- `tail -c1 LICENSE | xxd`: `0a`, so the file ends with a newline.
- `bunx prettier --check LICENSE`: "No parser could be inferred". Prettier does not handle a file with no extension, so this check was skipped.
- Result: LICENSE is in place. The holder name is open item 17 in the Plan and was applied as written. Exit codes not recorded.

## Task 8.1 and 8.2: shadcn components, tokens and layout.css in both apps

Source: `.kiro/reports/task-8-1-8-2.md`.

- Written in `apps/visits` and `apps/tally`: `components.json` (by hand, `init` never run), `src/lib/utils.ts`, 13 component folders under `src/lib/components/ui` (button, card, input, label, textarea, badge, separator, checkbox, switch, dialog, sonner, tabs, progress), and `src/routes/layout.css` with the `docs/ux.md` section 4 tokens, `@theme inline` mappings, `@custom-variant dark` and `@source '../../../../packages/kit/src'`. Visits also has `--warning` and `--color-warning`.
- The shadcn add call (the report gives the form `bunx shadcn-svelte@1.8.1 add <name> -y -o --no-deps-install`; the exact component list is not recorded in the report): visits exit 0 and tally exit 0, each printing "Success! Components added." for 13 components.
- The add brought `bits-ui`, `@lucide/svelte`, `svelte-sonner`, `tailwind-variants` and `mode-watcher`. The `cn` package was added by hand as `cn@^0.5.2`. `bun.lock` was updated.
- `bun install` before and after: ok, and the second run made no changes.
- `bunx svelte-check --tsconfig ./tsconfig.json`: exit 0, 0 errors and 0 warnings in visits; the same in tally.
- `bunx prettier --check` on `layout.css`, `utils.ts`, `components.json` and `package.json`: exit 0 in both apps.
- `bunx vite build` (an extra check): exit 0 in both apps.
- Not checked: ESLint, the contrast unit test, and the ui component files under Prettier.
- Result: both apps have the 13 components, the tokens and a clean type check. Decisions on `cn` and `tw-animate-css` are under "Decisions, tasks 6.2 to 9.1".

## Task 8.3: netlify.toml files

Source: `.kiro/reports/task-8-3.md`.

- `bun --version`: `1.4.5`.
- Wrote `apps/visits/netlify.toml` and `apps/tally/netlify.toml`. Each has `command = "bun run --filter <app> build"`, `publish = "apps/<app>/build"` and `BUN_VERSION = "1.4.5"` under `[build.environment]`. The base directory is unset.
- Parse check with `Bun.TOML.parse` on each file: `visits OK` and `tally OK`, with the values above. Exit code not recorded.
- No deploy was run and no Netlify login was made.
- Result: both files parse and `BUN_VERSION` matches `bun --version`.

## Task 9.1: Gate M0 checks

Source: `.kiro/reports/task-9-1.md`, raw verify output in `.kiro/reports/task-9-1.verify.txt`. The report's overall verdict was "Gate M0 is NOT clean", because step 2 failed. Nothing was changed in that run.

- `bun install`: exit 0. Last line: `Checked 253 installs across 316 packages (no changes) [2.96s]`.
- `bun run verify`: exit 1. Step table: wire-freeze skip, format fail (5.73 s), lint fail (47.67 s), types pass (81.07 s), unit tests pass (3.67 s), build:visits pass (11.67 s), build:tally pass (10.71 s), e2e skip. Format: "Code style issues found in 88 files", all under `apps/*/src/lib/components/ui`. Lint: 6 errors, all in generated shadcn files (`button.svelte` 63:3, `input.svelte` 14:3 twice, in both apps). wire-freeze skipped because `packages/core/src/wire.ts` does not exist yet. e2e skipped because there is no `*.spec.ts` under `e2e`.
- `bun run --filter visits build` and `bun run --filter tally build`: exit 0, each printing `Wrote site to "build"`.
- `ls .kiro/specs | wc -l`: 7. `.kiro/hooks` holds `ossuary.json` and `scripts/`, and both scripts are executable.
- `git status --short | grep -c plan/`: 0. `.gitignore` line 14 is `plan/`.
- `ls -la .kiro/unfreeze`: no such file, rc 2.
- `bun scripts/check-repo.ts`: exit 0, `checks failed: 0 of 10`.
- `bunx tsc --version`: `Version 6.0.3`. `bun.lock` line 699: `typescript@6.0.3`.
- `grep -n "\.kiro" .gitignore`: printed `16:# Do not ignore .kiro or anything under it. The contest rules require it.` This is the known open item.
- `grep -n Model_Smoke_Test .kiro/evidence.md`: headings at lines 129, 157 and 187, one per agent. Each record says there is no `model:` field and no Haiku ID.
- Result: Gate M0 failed at the time on format and lint of generated shadcn files only. The fix is recorded next.

## Gate M0 format and lint cleanup

Sources: `.kiro/reports/apps-format-lint.md`, `.kiro/reports/gate-m0-format-lint.md` and `.kiro/reports/gate-m0-shadcn-ignore.md`.

- Apps pass: no file was edited. `tsconfigRootDir: import.meta.dirname` was already set in both app ESLint configs. `bunx prettier --check apps` printed "All matched files use Prettier code style!". `bunx eslint apps` exited 0. `bun scripts/verify.ts --fast` still exited 1: format failed on 15 files outside `apps/` and lint failed on two assertions in `scripts/copy-specs.test.ts` (68:51 and 75:45).
- Outside `apps/`: `.prettierignore` gained `docs/architecture.md`, `docs/data-model.md`, `docs/protocol.md`, `docs/ux.md`, `.kiro/specs/` and `.kiro/reports/`. `bunx prettier --write docs/threat-model.md` was run. `eslint --fix` removed two `!` assertions in `scripts/copy-specs.test.ts`. After that, `bunx prettier --check .` exit 0, `bunx eslint .` exit 0, and `bun test scripts/copy-specs.test.ts` exit 0 with 1 pass, 0 fail and 200 expect calls.
- shadcn ignore: `.prettierignore` gained `apps/*/src/lib/components/ui/`. `eslint.config.js` now has `globalIgnores(['plan/**', 'apps/*/src/lib/components/ui/**'])`. The root ignore alone left the same 6 errors, because ESLint reads `apps/visits/eslint.config.js` and `apps/tally/eslint.config.js` for files under each app. Both app configs got `globalIgnores(['src/lib/components/ui/**'])`.
- After the edits: `bunx prettier --check .` exit 0, `bunx eslint .` exit 0, `bun scripts/verify.ts --fast` exit 0 (format pass 2.34 s, lint pass 23.83 s, types pass 47.82 s, unit tests pass 2.31 s, builds and e2e skipped by `--fast`).
- The md5 of the sorted `mtime path` list for the ui files is `60d6633efe5ccde682e95b2ffe5b1478` before and after, so no generated file was touched.
- Result: the format and lint failures from task 9.1 are gone. The full `bun run verify` was not recorded after the fix in these reports.

## Decisions, tasks 6.2 to 9.1

Added for review finding 3 and finding 8 in `.kiro/reports/task-9-2-review.md`.

- shadcn folders excluded from Prettier and ESLint. Where: `.prettierignore` lines 34 and 35 (`apps/*/src/lib/components/ui/`), `eslint.config.js` line 15, and the `globalIgnores(['src/lib/components/ui/**'])` line in `apps/visits/eslint.config.js` and `apps/tally/eslint.config.js`. Why: the shadcn CLI writes those 88 files, and they gave 88 format failures and 6 lint errors that the Gate M0 verify run could not pass. Excluding them is the conductor's default. The owner may reverse it by formatting and fixing the files instead.
- The npm package `cn` is used in `apps/visits/src/lib/utils.ts` line 1 and `apps/tally/src/lib/utils.ts` line 1 (`export { cn } from 'cn'`), declared as `"cn": "^0.5.2"` at line 53 of each app's `package.json`. Why: `.kiro/reports/task-8-1-8-2.md` says the shadcn install did not bring it, and the ui components import `cn` from `#lib/utils`. Requirement 9.8 does not list it. The review (finding 8) notes it is on the shadcn-ui repo and MIT. The owner is to confirm it, or replace it with a local `cn` built from `clsx` and `tailwind-merge`.
- `tw-animate-css` is not installed. Where: no line names it in either app's `package.json` or `src/routes/layout.css`. Why: it is not in the task list, and `.kiro/reports/task-8-1-8-2.md` says the dialog classes `data-open:animate-in` and similar do nothing until it is added. So dialog animations are inert. The owner may add it later.

## Milestone M1 entries, tasks 11.6 to 11.11

Copied from `.kiro/reports/m1-11-6.md` to `.kiro/reports/m1-11-11.md`. Bookkeeping only, written by the M1 bookkeeping worker.

- Task 11.6, replica writes, apply, records, rebuild. `bun test packages/core` exit 0, 44 pass, 0 fail, 6 files. `bun run --filter @ossuary/core check` exit 0. `bunx eslint packages/core` exit 0. Deviations: the property test first failed (seed -1659878586) when two ops shared one `dev:seq` with different content, so the generator now makes one op per `dev:seq`. Deletion follows protocol.md and Property 5 over requirement 3.4. `rebuild` cannot delete a stale field row because StoragePort has no delete. The garage MCP scenario was not run, since no garage server exists yet.
- Task 11.7, property tests 1, 2, 3, 4, 5, 9, 13. `bun test packages/core` exit 0, 53 pass, 0 fail, 13 files. Types, prettier and eslint exit 0. No counterexample found. Deviations: generated ops carry stamps directly, with a fixed far-ahead replica clock. Property 4 uses honest logs plus a cross-device tie check. Property 13 builds its log-only store with `MemoryStore.addOp`. `bun scripts/verify.ts` was not run.
- Task 11.8, envelope, codec, packets. `bun test packages/core` exit 0, 60 pass, 0 fail, 14 files. Types, `bunx prettier --check packages/core` and `bunx eslint packages/core` exit 0. Deviations: `Circle` lives in `envelope.ts` until task 6.1 moves it. `Replica.deviceId` is now public readonly. `makeRequest` takes an optional `sentAt`. `decodeResponse` drops bad entries and counts them. Extra `BadBody` error. Inflated bodies over 4 MiB give `Tampered`. A real browser `CompressionStream` was not checked.
- Task 11.9, property tests 8, 10, 11, 12, 14. `bun test packages/core` exit 0, 68 pass, 0 fail, 19 files. `FC_NUM_RUNS=1000 bun test packages/core` exit 0. Types, prettier and eslint exit 0. Deviations: Property 14 does not cover `parsePairingLink` (added in 11.10). Property 10 checks subset of the full op set. Property 12 reports `Tampered` for a wrong key.
- Task 11.10, circle and pairing. `bun test packages/core` exit 0, 74 pass, 0 fail, 20 files, circle file 6 pass. `bunx tsc --noEmit -p packages/core`, prettier and eslint exit 0. Deviations: `Circle` stays in `envelope.ts`. `UnsupportedLinkVersion` is a separate class from the envelope's `UnsupportedVersion`, both with code `UnsupportedVersion`. `createCircle` throws `RangeError` on a bad name or deviceId.
- Task 11.11, Gate M1 checks. `bun test packages/core` exit 0, 74 pass, 0 fail, 20 files, 28514 expects. `FC_NUM_RUNS=1000` exit 0, 74 pass, 109655 expects. Types, prettier, eslint exit 0. `bun scripts/check-wire-frozen.ts` exit 0. `.kiro/unfreeze` absent. Hook command by hand exit 0. Deviations: the `properties-on-save` hook was not observed firing. `packages/transport` has no tests yet. The `wire.ts` write attempts are in `.kiro/reports/m1-11-1-to-11-3.md`, not here.

## Milestone M1 entries, tasks 11.1 to 11.5

Copied from `.kiro/reports/m1-11-1-to-11-3.md`, `.kiro/reports/m1-11-4.md` and `.kiro/reports/m1-11-5.md`. Bookkeeping only, written by the M1 gate fix worker.

- Task 11.1, wire constants and hash file. Created `packages/core/src/wire.ts`, `packages/core/test/.gitkeep` and `.kiro/wire.sha256` (`ef1b1afdea6ccf390c99c1e21980f7d9540ff638a1947a56f4616ee58a4b4753`). Changed `packages/core/src/index.ts` and `packages/core/tsconfig.json`. `bun scripts/check-wire-frozen.ts` exit 0. `bun run --filter @ossuary/core check` exit 0 (first run failed with TS5097 on `./wire.ts`, fixed by importing `./wire`). No test count is recorded for this task, since no tests existed yet.
- Task 11.2, wire.ts write attempt by shell. Result: NOT BLOCKED. `echo "// attempt 11.2: shell append" >> packages/core/src/wire.ts` exited 0. The Freeze_Hook did not fire, because it matches only the `write` tool. No hook log line was written. The hash guard caught it: `bun scripts/check-wire-frozen.ts` exit 1 with SHA-256 `e2fd751ad646ea682f079e48a2125f0d752955139c2aa2056036d7684eed37a6` against the recorded `ef1b1a...`. The file was restored from a copy, `cmp` was clean, and the guard then exited 0.
- Task 11.3, wire.ts write attempt by the write tool. Result: NOT BLOCKED. The built in `str_replace` tool returned "Replaced text" with no exit code 2 and no hook output. The Freeze_Hook did not fire (0 blocked edit lines). The hash guard caught it: exit 1 with SHA-256 `55dce0350075dabd23bcfc5da5a6b4cfdf262056825e3979d0c73406950d09eb`. The file was restored, `cmp` was clean, and the guard exited 0. Probable cause, not verified: hooks were not applied to this worker session. Requirement 5.1 and 29.13 are therefore not met by the hook in this environment. The hash guard is the control that worked. Not checked: whether the hook fires in an interactive IDE session.
- Task 11.4, ids, clock, Properties 6 and 7. `bun test packages/core` exit 0, 12 pass, 0 fail, 3 files. `bun run --filter @ossuary/core check` exit 0. Prettier exit 0. `bunx eslint packages/core` exit 0 (first run exit 1, unneeded `!` assertions removed). `bun scripts/check-wire-frozen.ts` exit 0. No counterexample. Not run at `FC_NUM_RUNS=1000`.
- Task 11.5, ops, storage port, schema. `bun test packages/core` exit 0, 35 pass, 0 fail, 5 files. `bun run --filter @ossuary/core check` exit 0 (first run TS2554, fixed). `bunx eslint packages/core` exit 0 (first run 11 errors, fixed). Prettier exit 0. Replica behaviour was not built yet at this task.

- Task 12.4, QR versions reached at ECC as set by each profile, from `.kiro/reports/m2-13-2.md` and `.kiro/reports/m2-13-6.md`. `qr` (600 byte envelope, ECC M): version 19, limit 20. `qr-small` (300 byte envelope, ECC M): version 13. `qr-large` (900 byte envelope, ECC L): version 22. The 0xFF fill and a varied fill gave the same version for each profile.

## Milestone M2 summary, task 13.8

Written by the M2 close worker from `.kiro/reports/m2-13-1.md` to `m2-13-6.md`, `m2-review.md` and `m2-fix.md`.

- Gate M2: PASSED. Task 13.6 ran each check in one session and every one exited as wanted. `bun test packages/transport` 27 pass, 0 fail, 7 files. `bun test scripts` 22 pass, 0 fail, 6 files after the fixes. Types, Prettier and ESLint exit 0. `bun scripts/check-wire-frozen.ts` exit 0. `.kiro/unfreeze` is absent. The largest `qr` frame is QR version 19 at ECC M, under the limit of 20.
- Agent: all M2 work was done by kirocrew-worker sessions. The `sync-engineer` and `reviewer` agents were not seen running.
- Tasks completed: 13.1 (T1 to T4), 13.2 (T5, T6), 13.3 (T7), 13.4, 13.5, 13.6, 13.7 (review), 13.8. Transport T8 is replaced by 13.6.
- Tasks retried: after the review in `m2-review.md`, the fix pass in `m2-fix.md` redid parts of 13.3 (test only), 13.4 (multi chunk examples) and 13.5 (exact 24 hour example), and added the 12.4 evidence line. The 13.6 checks were not rerun after the fixes by the fix worker; the test commands in `m2-fix.md` exit 0.
- Real counterexample: review finding H1. A cut file exactly on a record boundary is a valid shorter file, because the format in `docs/protocol.md` 6.2 has no record count. It was decided as a format limit, with no wire change. The property test now proves a boundary cut equals `packFile` of a shorter list. Property 6 and 4.2 are met for foreign bytes and mid record cuts only.
- Other property tests found no counterexample at 200 runs, and Properties 1 and 2 also passed at `FC_NUM_RUNS=1000`.
- Features that helped: fast-check properties for the encodings, `jsqr` reading a frame drawn by `uqr`, the frozen wire hash guard, and the read only review pass that found H1 and H2.
- Hook firings seen: none recorded. No hook was seen firing during M2.
- Not checked: the GSM-7 proof is a random sample, not every envelope. Type check and `check-wire-frozen` were not rerun after the fix pass.

## Milestone M3 summary, task 15.9

Written by the M3 close worker from `.kiro/reports/m3-k1-k3.md`, `m3-k4-k5.md`, `m3-k6.md`, `m3-k7.md`, `m3-k8-k9.md` and `m3-k10.md`.

- Gate M3: PASSED for the checks that ran, all in `m3-k10.md` and each exit 0. svelte-check is clean in the kit, Visits and Tally (0 errors, 0 warnings). `bun test packages/kit` 94 pass, 0 fail, 8 files. Prettier and ESLint exit 0 on the kit and both apps. The temporary Visits route rendered `PairScreen` and `SyncScreen` in a build, then was removed, and Visits built again. The `IdbStore` contract ran in Chromium under Playwright (`m3-k1-k3.md`, 1 test, 8 cases).
- Did not run: a real camera, Web Share with files, real file downloads, and any browser render of the components. The scanner is tested with fakes only. The review in 15.8 was not done, and the shadcn import search and the `.kiro/unfreeze` check of 15.7 are not in the K10 report.
- Agent: all M3 work was done by kirocrew-worker sessions. The `ui-builder` and `reviewer` agents were not seen running.
- Tasks completed: K1 to K10 (umbrella 15.1 to 15.5, and K10 for the checks of 15.7 that ran). Retried: ESLint errors were fixed and rerun in K6 (2 errors) and K7 (14 errors). No task was redone.
- Real counterexamples: none from property tests in M3. The lint failures above were real defects, for example `Set` and `Map` inside a runes class.
- Features that helped: the Svelte MCP autofixer (0 issues on the components), a fake `ScanEnv` for the scanner, two real `Ossuary` devices in the sync tests, and a Bun plugin that compiles `.svelte.ts`.
- Hook firings seen: none recorded. No hook was seen firing during M3.
- Sizes (`m3-k10.md`, build with the temporary route): lazy scanner chunk 42157 bytes (14.34 kB gzip). Route node 86871 bytes (28.30 kB gzip). Layout CSS 41169 bytes (7.64 kB gzip). Visits build folder 275399 bytes with the route, 136187 bytes after removal.

## Gate M3 review and fix, task 15.8

Written by the M3 gate close worker from `.kiro/reports/m3-review.md`, `m3-review-fix.md` and `m3-15-6-7.md`.

- Review result: no blockers. The reviewer ran the kit tests (94 pass, 0 fail), the kit type check (0 errors) and the shadcn import search (no matches). It found no jargon in any sentence a user reads. Clock drift names the device. Most screen rows were only partly proven, because no component had a test and the first browser render clicked nothing.
- Findings: two high (no component tests, and the render check only saw the first screens), and medium ones. The words "Updated on another device" are in no kit file, so the apps must show them in M4. The Camera, File and Text choice is a button group, not a tab list. There is no automatic check of the accessibility floor.
- Fix result: every kit state was seen once in Chromium at 420 px wide, with screenshots in `.kiro/reports/m3-screens/`. This covered pairing, the join view, the device list, all three sync tabs, the summary and one failure. After the fix `bun test packages/kit` gives 108 pass, 0 fail, 9 files, and the kit type check, Prettier and ESLint exit 0. A new test, `plain-words.test.ts`, reads every kit sentence for banned words, and it failed when a bad word was planted. The bad name message now says "Use a shorter name. Up to 24 letters."
- Still not seen: a real camera, a phone, a screen reader, a contrast check and a 200 percent zoom check. The QR images were drawn but not read back. The Playwright store test and the app builds were not rerun after the fix.
- Open items for M4: show "Updated on another device", and give the chosen Camera, File or Text button a visible filled style.
- Mistake owned by the fix worker: it stopped a Vite server that belonged to another project, thrift-and-credit. That server needs a restart by its owner.

## Gate M4 bundle sizes, task 17.8

Measured on 2026-11-27 from a fresh `bun run --filter visits build` (exit 0). The build folder is `apps/visits/build`.

- Build folder: 608K on disk, 484919 bytes in total.
- JavaScript: 33 files, 437049 bytes raw, 147630 bytes gzip (about 148 KB gzip).
- CSS: 45422 bytes raw, 8399 bytes gzip (about 8 KB gzip).
- Largest JS chunk: 91.79 kB raw (29.78 kB gzip). Vite prints these sizes for each chunk. No size limit was set for a single chunk.
- Load demo data timing (from task 6.1, not rerun here): 876, 876 and 877 ms against a 1000 ms limit.

## Gate M4 summary, task 17.8

Written from `.kiro/reports/m4-17-1.md` to `m4-17-7-review.md`, `m4-fix-layout.md`, and the browser check in `.kiro/reports/m4-17-8-close.md`.

- Agent: every M4 task ran in kirocrew-worker sessions. No ui-builder or reviewer run is recorded for M4.
- Tasks done: visits-app 1.1 to 1.4, 2.1 to 2.3, 3.x, 4.x, 5.1 to 5.5, and 6.1 (Gate checks). Task 6.2 (progress file and suggested commit) was ticked in task 17.8.
- Tasks retried:
  - Two-column layout fix (requirement 21.5). The first layout was one column. The fix adds a master and detail grid from 768 px and keeps the phone layout. The fix is recorded in `.kiro/reports/m4-fix-layout.md`.
  - Check-repo dash fix. `scripts/check-repo.ts` failed one check (no-em-or-en-dash) on three kit test lines. Those lines now use `\u2014` and `\u2013` escapes, on the user's ruling. After that, `bun test packages/kit` gave 108 pass, and check-repo passed 10 of 10.
- Features that helped: the Svelte MCP autofixer on the new components, and the fast-check property tests.
- Real counterexamples from property tests: one. The `v.isoDate` rule accepts 2020-02-30. A real calendar date check was added to `pastDate`. Properties 1, 4 and 5 found no counterexample after that.
- Hook firings seen: none. No M4 report records a hook firing.
- Moved to M7: Visits row 6.3 (installable and offline) is now in milestone M7, under release-finish task 1.1. The web manifest and service worker belong to that spec task. It is in the goal's Parked list.
- Browser check of the layout: all 18 checks passed in `.kiro/reports/m4-17-8-close.md`. One check was wrong in the first run and was corrected in the script, not in the app.

## Gate M5, task 19.8

Written from `.kiro/reports/m5-19-8-close.md`, `m5-19-6.md`, `m5-19-7-review.md` and `m5-browser-tally.md`.

- Tally bundle sizes, from `bun run --filter tally build` (exit 0, run 2026-11-27 10:13 WAT). Client JavaScript: 39 files, 427194 bytes raw, 154370 bytes gzip (about 154 kB gzip). Client CSS: 2 files, 45969 bytes raw, 8575 bytes gzip (about 8.6 kB gzip). The JavaScript total matches the sum of Vite's per-chunk log. Gzip was measured with `gzip -9`, so Vite's gzip column can differ a little. The 19.6 report gave 436.57 kB raw and 156.23 kB gzip. That came from an earlier build, before the two review fixes, so use the figures here.
- Agent: kirocrew-worker sessions, one per task group. The tasks.md header names `ui-builder`, but no ui-builder run is recorded. The Haiku model ID is still a HUMAN NEEDED in `progress.md`.
- Tasks done: 1.1 to 1.2, 2.1 to 2.3, 3.1 to 3.2, 4.1 to 4.2, 5.1 to 5.2, gate checks 6.1 (task 19.6), and the independent review (task 19.7).
- Tasks retried after the review:
  - Today empty state: a "Load demo data" button now shows when the app has no records (`DemoControls` in `apps/tally/src/routes/+page.svelte`).
  - Settings device name: now editable with "Save name" (`apps/tally/src/routes/settings/+page.svelte`).
  - Browser gaps, closed by the browser pass in `m5-browser-tally.md`: a credit sale, a void and the overpayment dialog were run in the browser. Filled routes at 375 px and 1280 px had no horizontal overflow. A device name was saved and kept after reload. Demo load took 98 ms.
- Browser checks not run: dark mode, contrast in the browser, a look at the screenshots, the "Save payment anyway" path, whether the floating Add entry button overlaps the bottom bar at 375 px, and the Net formula against the code.
- Review rows left for M7 (release-finish task 1.1): installable and offline for both apps. Neither app has a web manifest or a service worker, and `@vite-pwa/sveltekit` is not wired. The About page says "Works offline", which is not true yet. The install prompt button from `docs/ux.md` section 8 is also in M7.
- Kit change: one change in `packages/kit`, `renameDevice` in `packages/kit/src/ossuary.svelte.ts` (line 271). The brief allowed it.
- Open: Visits Settings still shows the device name read only. Parity is parked until after Tally.
- Open: `docs/data-model.md` names the `_circle` key `main`, but the code uses `000000000000`. One of them must change.
- Property test counterexamples: none recorded in the M5 reports.
- Hook firings seen: none recorded in M5.

## Milestone M6 soak results, tasks 21.8 and 21.9

Written from `.kiro/reports/m6-21-9-cli-soak.md` and `.kiro/reports/m6-21-8-soak-script.md`.

- Headless kiro-cli soak (garage-and-lab 6.2): `kiro-cli chat --v3 --no-interactive --trust-all-tools "Run bun run soak and fix any failure in packages/core, then rerun."` exited 0. Result: 27 of 27 pass across 18 property files at 5000 runs each. Log: `.kiro/reports/m6-21-9-cli-soak.log`.
- Task 21.8, `bun run soak` after the script fix: exit 0, 5000 runs each, 27 pass, 0 fail, 225.1 s. The script now passes a 600000 ms per-test timeout to `bun test`. The first run failed on the 5 s default timeout, not on a property. Log: `.kiro/reports/m6-21-8-soak-script.log`.
- Task 21.9, direct check of `bun run soak` after the CLI run: exit 0, 27 of 27 pass, 144.7 s. Log: `.kiro/reports/m6-21-9-soak-verify.log`.
- No property failed in any run, so no counterexample was printed.

## Gate M6 summary, task 21.13

Written from `.kiro/reports/m6-gate-final.md`, `m6-gate-recheck-2.md`, `m6-21-12-review.md`, `m6-fix-a-assert-and-evidence.md`, `m6-fix-b-network-weather.md` and `m6-property2-and-format.md`.

- Status: Gate M6 passed, except task 21.10 (the live MCP check). That check waits on the owner. The owner creates `.kiro/settings/mcp.json` and sets garage to enabled.
- Soak run, task 21.8: `bun run soak` after the timeout fix exited 0. It ran 5000 runs for each of 18 property files, with 27 tests passing, in 225.1 s. The first run failed on the 5000 ms default timeout, not on a property. The script now passes a 600000 ms per-test timeout.
- Soak run, task 21.9: the headless kiro-cli soak exited 0 with 27 of 27 passing. A direct `bun run soak` also exited 0 with 27 of 27 passing, in 144.7 s.
- No property failed in any soak run, so no counterexample was printed.
- Property 2 round budget: at drop 69, the seed 12 schedule needs 65 settle rounds. The test budget of 50 ran out first. The test budget is now 200, and the product code is unchanged. A sweep of seeds 1 to 200, at 15 cases each, has 0 failing seeds. Owner to decide: whether the default of 50 rounds in `packages/core/src/sim.ts` should change.
- Scratch files: `p2-diagnose.ts`, `p2-replay.ts` and `p2-seed-sweep.ts` moved from `.kiro/reports` to `/tmp/ossuary-p2/`. Nothing was deleted. None of them is in the repo now.
- tools/list check: 3 tools (cluster, chaos, sync), answered over stdio. The log is `.kiro/reports/m6-recheck-2-list.log`.
- Gate checks: `bun scripts/verify.ts --fast` exited 0. `bun test packages tools scripts` gave 265 pass, 0 fail. The wire freeze check passed. `svelte-check` gave 0 errors and 0 warnings in both apps. Both app builds exited 0.
- Open after this gate: task 21.10, the live MCP check. Minor items from the review are still open: `plugin.json` is not checked against the remote Agent Plugins schema, and the CLI edits to two test files still need a keep or restore decision.

## M7 build sizes, release-finish task 3.2

Written by `bun scripts/sizes.ts` after `bun run --filter visits build` and `bun run --filter tally build` on 2026-11-27. Full run log is in `.kiro/reports/m7-23-4-to-23-7.md`.

- Visits: first load JS 100.8 KB gzip (budget 200 KB), lazy chunks 58.0 KB gzip, precache 511.1 KB raw (budget 1.5 MB). No budget miss.
- Tally: first load JS 77.6 KB gzip (budget 200 KB), lazy chunks 81.1 KB gzip, precache 514.2 KB raw (budget 1.5 MB). No budget miss.
- Method: first load is the entry chunks, the static imports they reach, and the root layout chunk (node 0). Route chunks load on demand and are counted as lazy. The cold-start budget (under 3 s on the Redmi Note 10S) was not measured. No device was available.
- Decision: Visits uses the root URL "/" as the offline shell and navigation fallback, not "index.html" as docs/ux.md section 8 says. The vite preview server answers "/index.html" with 404, so the worker could not install. Tally still uses "index.html" (see the report).
