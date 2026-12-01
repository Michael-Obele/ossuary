# Implementation Plan: Ossuary full build (umbrella run book)

## Overview

This is the run book for the whole path from the bare repository to a submitted Kiroween 2026 entry. The Builder (the IDE's chat agent in Autopilot mode, on a Claude Sonnet or Claude Opus model) works through it in order. The Builder performs M0 and M8 itself. It delegates the hands-on work of M1 to M7 to three Claude Haiku Sub_Agents: `sync-engineer` (core, transport, garage, soak), `ui-builder` (kit, apps, Lab, PWA, browser test) and `reviewer` (read-only gate reviews).

The detailed tasks for M1 to M7 stay in the six Component_Specs that M0 copies into `.kiro/specs`. This file points to them by task id and does not restate them. It adds what no Component_Spec covers: the M0 bootstrap, the umbrella scripts and tests, the gate procedure, the Owner hand-off checkpoints and the submission steps.

The only fixed date is the contest deadline, Fri 4 Dec 2026 at 23:00 WAT (14:00 PT). Everything else is ordered by Gate.

## Before the run starts

These are Owner steps that must be done before the Builder can begin. They are not tasks in the checklist below.

1. Check the credits left on the Owner's Kiro plan against the multiplier Kiro lists for the model about to be chosen, then keep that model or choose the other one (Requirement 24.1). The Plan's older credit note assumed Haiku throughout and no longer applies (Open item 23).
2. Open the repository in Kiro IDE, trust the workspace, and choose Autopilot mode and the Claude Sonnet or Claude Opus model from step 1 (Requirements 24.2, 29.1).
3. Copy `plan/kiro/settings/mcp.json` to `.kiro/settings/mcp.json` by hand. Kiro always denies an agent's writes to `.kiro/settings/`, so the Builder cannot place this file (design, M0 finding).
4. Paste the revised start prompt from the design's "Human hand-off protocol" section. Fill in the Builder's model name and the Claude Haiku model ID that `/model` lists, each exactly as Kiro shows it (Requirements 24.2, 29.3). Open item 16: the revised prompt points at this spec first, as the design assumes. Use the Plan's original prompt only if the Owner prefers it.
5. Stay at the keyboard for the first minutes of M0. Kiro asks for approval on each write under `.kiro/agents` and `.kiro/hooks`, and the first time each Sub_Agent runs one of its allowed shell patterns. Choose "Always allow, This workspace" each time.

## Rules that apply to every task

**Ledgers.** After every task the Builder rewrites `.kiro/progress.md` (current milestone, last finished task, next task, the last Gate's suggested commit message, blockers) and ticks the task's box in the `tasks.md` being executed: this file for umbrella tasks, the Component_Spec's own `tasks.md` for delegated tasks. It runs the quick tests for the files it touched and formats each file it writes itself with `bunx prettier --write`, except the umbrella spec files (Requirements 4.3, 6.4). It only appends to `.kiro/evidence.md` and never rewrites it. It records a fact, number or measurement only after seeing it, and says a hook, test or tool ran only when it saw the run (Requirements 2.5, 4.1, 4.3, 4.5). If the "Start task" button is missing for a copied `tasks.md`, run the task from chat with `#spec:<name> implement task <id>` (Requirement 4.4). The Progress_File also carries three lines: `Routing:` (how each Sub_Agent is reached), `Cut line:` (items dropped, none by default) and `Pending commits:` (each Gate's suggested message until the Owner confirms that commit).

**Delegation.** A task that names a Sub_Agent follows the design's delegation protocol:

1. Read the Component_Spec task and resolve its files, requirements and Property numbers.
2. Dispatch to the one named Sub_Agent with the task id and text, the spec path, the exact file globs in scope, the command that proves completion, and a reminder of what it must not touch and of the rules it inherits: no `git commit`, `git push`, `git reset` or `git clean`; dev and preview servers only on ports 5181 and 5182; demo data only; plain words with no em dash or en dash; comments of one to three lines that say why; Prettier on every file it touches; shrunk counterexamples appended to `.kiro/evidence.md` (Requirements 3, 4, 6, 29.12).
3. On return, never tick a box or update the Progress_File from the Sub_Agent's report alone. Re-read the changed files and re-run the proof command yourself, then tick the boxes. For a property-test task, set its property-test status to passed, or to failed with the failing example (Requirements 23.2, 29.10, 29.11).
4. If the report and the repository disagree, or the task is plainly unfinished, re-dispatch once with a narrower scope. If the second attempt still fails your own check, do not finish the work yourself. Write `HUMAN NEEDED:` naming the stuck task and what was tried, and continue only independent work that the Gate order allows.

**Routing.** The Model_Smoke_Test (task 3) decides how each Sub_Agent is reached and the result is kept in the `Routing:` line. In-IDE delegation is the default. A Sub_Agent routed through the CLI is run as `kiro-cli chat --v3 --agent <name> --model <haiku-id> --no-interactive --trust-all-tools "<task text>"`, adding `--require-mcp-startup` when the task needs `garage`. The Builder then reads the output and ticks the boxes itself. A Sub_Agent that is not confirmed on Haiku and has no working route waits for the Owner. Its work is never run on the Builder's own model unless the Owner says so, and each such use is recorded (Requirements 29.7, 29.8).

**Gates.** A Gate passes only when every listed check ran and passed in the current session and the Builder saw the output. A Sub_Agent's report does not count (Requirements 4.7, 4.8, 29.11). `.kiro/unfreeze` must be absent when a Gate is marked passed (Requirement 5.5). The next milestone does not start before the previous Gate passes (Requirement 1.3). Every Gate group ends the same way: run the checks, delegate the review to `reviewer` and append its table to the Evidence_File, then close the Gate. Closing means a milestone summary in the Evidence_File, a suggested commit message in Conventional Commits form with a subject of 50 characters or fewer (count them) and no AI attribution, the Gate marked passed, and the Progress_File updated (Requirements 3.2, 4.6, 4.9).

**Hand-off checkpoints.** The Builder never runs `git commit`, `git push`, `git reset`, `git clean` or any forced git command, and never deploys, acts on Netlify or GitHub, logs in or enters credentials (Requirements 3.1, 3.5). A checkpoint task has the Builder write a `HUMAN NEEDED:` line in the Progress_File with what is needed, why and the exact commands, tell the Owner in chat and ask for confirmation, and check whatever can be checked without the Owner. A checkpoint marked non-blocking does not stop the build. One marked blocking does.

**Cut line.** The soak script, the `qr-large` profile, the Lab sliders and the dark-mode Contrast_Test are built by default. They are dropped only after the Owner states, in the Progress_File or in chat, that the build is behind. They are dropped only in this order, each one only when every earlier one is already dropped: (1) the Soak_Script and soak test, (2) the `qr-large` profile, (3) the Lab sliders, replaced by three fixed presets, (4) the Contrast_Test for dark mode. Drop `qr-large` by hiding it in the picker, the tests and Journey step J6 and keeping its constant in `wire.ts`, so no unfreeze or protocol bump is needed (Open item 4b, the design's position). Record every drop and its reason in the Evidence_File and the `Cut line:` line, and list it in the final report (Requirements 7.3, 7.4, 7.5).

**Safe defaults.** Never touch `plan/`. Delete files only inside the Monorepo and install tools only inside it. Keep TypeScript at `^6.0.3` and each download under 300 MB. Keep `.kiro` out of `.gitignore`. Keep every dev or preview server on port 5181 or 5182, in the background, and stop it afterwards (Requirements 3.3, 3.4, 3.6, 3.7). A change to the wire or a record shape updates the matching file in `docs/` in the same change (Requirement 5.3).

## Tasks

- [x] 1. M0 start: starting-state checks, ledgers and model records (Builder)
  - [x] 1.1 Run the starting-state checks
    - Read-only and safe to repeat. Treat repository creation and clone (H1, H2) as done. Check that `bun --version` prints 1.4.x, `git remote get-url origin` prints `https://github.com/Michael-Obele/ossuary.git`, `git log` reports no commits, and `.gitignore` lists `plan/` and has no line that names `.kiro`.
    - Keep the output for 1.2. If a check fails, create `.kiro/progress.md` first when it is absent, write a `HUMAN NEEDED:` line that names the failed check, and carry on with M0 steps that do not depend on it.
    - Open item 1: `.kiro/specs` already holds this spec, so the Plan's "empty except plan/" precondition is not literal. That is expected.
    - _Requirements: 1.6, 1.8_
  - [x] 1.2 Create the ledgers and record the starting facts
    - Create `.kiro/progress.md` and `.kiro/evidence.md` with one heading each, only when absent, and never truncate an existing one. Add a "Decisions" section to the Evidence_File.
    - Append to the Evidence_File: the output of 1.1; the Builder's model name and the Claude Haiku model ID exactly as the Owner wrote them (note it if the Owner gave no Haiku ID, which task 2.4 handles); each Plan statement that names a different model for the builder, with the note that Requirement 29 wins (the opening of `plan/milestones.md`, H3 and the credits note in `plan/human-checklist.md`, next step 2 in `plan/README.md`, the honest account in `plan/kiro-usage.md`; Open item 21); and the design's role assumptions: the Builder is the IDE's default chat agent with no `builder.md`, the Builder does M0 and M8, and `ui-builder` stops at M7 (Open item 22).
    - In the Progress_File write the current milestone (M0), the next task (2.1) and the three lines `Routing:`, `Cut line: none dropped` and `Pending commits:`.
    - _Requirements: 1.7, 2.1, 4.1, 4.5, 29.2, 29.3_

- [x] 2. M0 files that need the Owner's approval (Builder)
  - [x] 2.1 Create the directory skeleton
    - Run `mkdir -p .kiro docs packages/core packages/transport packages/kit tools/garage powers scripts e2e apps`. It is safe to repeat.
    - _Requirements: 8.1_
  - [x] 2.2 Check the MCP settings file the Owner placed
    - Read-only. Confirm `.kiro/settings/mcp.json` exists, declares `garage` with `"disabled": true` and matches `plan/kiro/settings/mcp.json`. The Builder never tries to create or edit this file.
    - If it is missing or different, write `HUMAN NEEDED:` with the exact command `cp plan/kiro/settings/mcp.json .kiro/settings/mcp.json` and carry on.
    - _Requirements: 8.1, 2.6_
  - [x] 2.3 Place the hooks
    - Copy `plan/kiro/hooks/ossuary.json` to `.kiro/hooks/ossuary.json` and the two scripts `freeze-wire.sh` and `green-before-stop.sh` to `.kiro/hooks/scripts/`, then make both scripts executable. Writes under `.kiro/hooks` always prompt the Owner, so ask for "Always allow, This workspace". If a write is denied or stalls with nobody present, write `HUMAN NEEDED:` naming the exact file and carry on with steps that do not depend on it.
    - Apply the design's matcher fix: change the matcher of `freeze-wire-constants` from `write|fs_write|str_replace|fs_append` to `write`, so `delete_file` is covered too. Log the fix under Decisions.
    - Confirm the file defines four hooks: the Save_Hook (`FC_NUM_RUNS=50`), the Freeze_Hook, the Stop_Hook and the Session_Hook. The Stop_Hook runs `bun scripts/verify.ts --fast` (Open item 8: the Plan text says `bun run verify`, the requirements follow the script).
    - From now on, count each hook firing the Builder sees and keep one real log line for it. If a hook never fires, record that and run the matching command by hand without imitating the hook (Requirement 8.10).
    - _Requirements: 8.2, 8.3, 8.4, 8.5, 8.10_
  - [x] 2.4 Place the three Sub_Agent files with the Haiku model and scoped write rules
    - Copy `plan/kiro/agents/sync-engineer.md`, `ui-builder.md` and `reviewer.md` to `.kiro/agents/`. These writes prompt the Owner like the hooks do.
    - Set the `model:` front matter field of each file to the Haiku model ID the Owner gave, exactly as written, and keep it equal to the ID recorded in the Evidence_File. If the Owner gave none, write `HUMAN NEEDED: Haiku model ID from /model`, use no other ID and carry on. Any later change to the field is logged with its reason before the next delegation to that agent.
    - Add the design's `permissions.rules` for writes, keeping each agent's existing shell rules. `sync-engineer`: allow `fs_write` on `packages/core/**`, `packages/transport/**`, `tools/garage/**`, `scripts/**`, `docs/protocol.md`, `.kiro/evidence.md` and `.kiro/progress.md`; deny `apps/**` and `packages/kit/**`. `ui-builder`: allow `apps/**`, `packages/kit/**`, `e2e/**`, `playwright.config.ts`, `scripts/make-icons.ts`, `scripts/sizes.ts` and the two ledgers; deny `packages/core/**` and `packages/transport/**`. `reviewer` keeps `read` and `shell` only and gets no `write`.
    - _Requirements: 8.1, 29.4, 29.5, 29.9_

- [x] 3. M0 Model_Smoke_Test and fallback ladder (Builder, with each Sub_Agent)
  - [x] 3.1 Smoke-test `sync-engineer`
    - Delegate one small read-only task: run `bunx prettier --version` and report the version. Record in the Evidence_File: the `model` ID from its front matter; whether Kiro accepted the run (no "Invalid model" or unavailable-model error); the model Kiro reports for the run, or the words "not reported", which is the expected result today; and whether the allowed command ran without a person approving it.
    - Record only what was observed. If a prompt appeared and the Owner approved it, say so, ask the Owner to choose "Always allow, This workspace", and repeat the same delegation once to see whether it now runs unattended.
    - The Sub_Agent counts as "not confirmed on Haiku" when Kiro rejects the run, reports a model that is not Haiku, or reports no model. Note the status in the `Routing:` line.
    - _Requirements: 29.6, 29.7, 29.15, 2.5_
  - [x] 3.2 Smoke-test `ui-builder`
    - Same as 3.1 with the same read-only command, `bunx prettier --version`, and the same four records.
    - _Requirements: 29.6, 29.7, 29.15_
  - [x] 3.3 Smoke-test `reviewer`
    - Same as 3.1 but the read-only command is `git status`, which the `reviewer` rules allow.
    - _Requirements: 29.6, 29.7, 29.15_
  - [x] 3.4 Walk the fallback ladder for every Sub_Agent that is not confirmed
    - Rung 1: the Builder runs that agent's same read-only task as a top-level CLI agent with `kiro-cli chat --v3 --agent <name> --model <haiku-id> --no-interactive --trust-all-tools "<task text>"`. The explicit `--model` fixes which model runs. On success, record the result and set that agent's `Routing:` entry to CLI for the rest of the build. CLI runs do not update property-test status or "Start task" history, so the Builder reads the output and ticks the boxes itself.
    - Rung 2, if the CLI route fails (login, model rejected, or an IDE-only feature is needed): write `HUMAN NEEDED:` asking the Owner to fix the CLI route, or to approve explicitly running that agent's work on the Builder's own model. Wait on that agent's thread only. If the Owner approves the second option, record every use and mark it "configured for Haiku, not confirmed" for the write-up.
    - If all three agents were confirmed in the IDE, record "no fallback needed". Walk the ladder once per agent at M0, not per task.
    - _Requirements: 29.7, 29.8, 29.16, 29.17_

- [x] 4. M0 app scaffolds (Builder)
  - [ ] 4.1 Scaffold both apps
    - From `apps/` run `bunx sv@1.7.0 create visits --template minimal --types ts --no-add-ons --no-install`, then the same for `tally`. For each app run `bunx sv@1.7.0 add "tailwindcss=plugins:none" prettier eslint "sveltekit-adapter=adapter:static" --cwd apps/<name> --no-install --no-git-check --no-download-check`. Name the packages `visits` and `tally`.
    - `sv create` refuses a non-empty folder. After a partial failure, remove that one partial app folder (a normal workspace path) and run it again. Never run `shadcn-svelte init`. Never install TypeScript 7.
    - _Requirements: 10.1, 3.6, 6.1_
  - [x] 4.2 Ports and SvelteKit 3 conventions
    - Set `server` and `preview` to `{ port: 5181, strictPort: true }` in `apps/visits/vite.config.ts` and to port 5182 in `apps/tally/vite.config.ts`.
    - Confirm both apps follow SvelteKit 3: no `svelte.config.js`, the adapter set inside `vite.config.ts`, imports through `#lib` and not `$lib`, and a `tsconfig.json` that extends `$app/tsconfig`. Fix any deviation. Make sure no `+server.ts` or `+page.server.ts` file exists.
    - _Requirements: 10.2, 10.3, 10.4, 7.2_

- [x] 5. M0 root workspace, shared packages and dependencies (Builder)
  - [x] 5.1 Write the root `package.json`
    - Set `name` to `ossuary`, `private` to true, `type` to `module` and `workspaces` to `packages/*`, `apps/*` and `tools/*`. Define the scripts `dev:visits` and `dev:tally` (`bun run --filter visits dev`, `bun run --filter tally dev`), `test` (`bun test packages tools scripts`, as the Plan gives), `lint`, `check`, `verify` (`bun scripts/verify.ts`), `soak` (`bun scripts/soak.ts`) and `e2e` (`bunx playwright test`). Make `lint` and `check` run the same ESLint and type-check steps the Verify_Script runs.
    - No script may chain commands with `&&` after a `bun run`.
    - _Requirements: 9.1_
  - [x] 5.2 Write the root tooling config
    - Copy `apps/visits/eslint.config.js`, `prettier.config.js` and `.prettierignore` to the repository root and adjust the paths so they cover `packages`, `tools`, `scripts` and `e2e`. Drop settings that only make sense inside an app. Write the root `tsconfig.json` with strict mode, module `ESNext`, module resolution `bundler`, target `ES2023`, libs `ES2023`, `DOM` and `DOM.Iterable`, types `bun`, and `noEmit`.
    - `.prettierignore` must exclude `.kiro/specs/ossuary-full-build`, because that folder has to stay byte-identical (Requirement 1.4). Add any other copied Plan material that the repository's Prettier config would rewrite and nobody should reformat. Log each choice under Decisions.
    - _Requirements: 9.2, 1.4_
  - [x] 5.3 Create the library package skeletons
    - For `packages/core`, `packages/transport`, `packages/kit` and `tools/garage`, write a `package.json` with the names `@ossuary/core`, `@ossuary/transport`, `@ossuary/kit` and `@ossuary/garage`, `version` `0.1.0`, `type` `module`, `private` true, `exports` pointing to `./src/index.ts` (the kit adds a `svelte` condition) and a `check` script (`tsc --noEmit` for the pure TypeScript packages, `svelte-check` for the kit). Add an empty `src/index.ts` to each.
    - The Component_Specs' own skeleton tasks adjust these files later instead of recreating them.
    - _Requirements: 9.9_
  - [x] 5.4 Declare the shared dependencies and run the first install
    - Root dev dependencies: `fast-check`, `jsqr`, `@playwright/test`, `sharp`. Core: `valibot`. Transport: `uqr`. Kit: `svelte-idb`, `barcode-detector`, `valibot`. Garage: `tmcp`, `@tmcp/adapter-valibot`, `@tmcp/transport-stdio`, `valibot`. Each app: `@ossuary/core`, `@ossuary/transport` and `@ossuary/kit` as `workspace:*`, plus `@faker-js/faker`, `valibot` and `@vite-pwa/sveltekit`.
    - Run `bun install` at the root. It must finish with no error. Keep each download under 300 MB, install nothing globally, and confirm in `bun.lock` that TypeScript resolves to a 6.x version.
    - _Requirements: 9.8, 9.10, 3.6_

- [ ] 6. M0 Kiro content, documents and licence (Builder)
  - [x] 6.1 Copy the steering files
    - Copy the six files in `plan/kiro/steering/` to `.kiro/steering/`: `product.md`, `tech.md`, `structure.md`, `working-rules.md`, `invariants.md` and `svelte-kit-3.md`. Leave their contents and `inclusion` settings as the Plan has them.
    - _Requirements: 8.1_
  - [x] 6.2 Write the spec copy helper and run the real copy
    - Write `scripts/copy-specs.ts` with Bun APIs. It exports a function and has a small command entry guarded by `import.meta.main`. It copies only the six Component_Spec folders (`sync-core`, `transport-and-kit`, `visits-app`, `tally-app`, `garage-and-lab`, `release-finish`) from `plan/kiro/specs/` into `.kiro/specs/`. It merges: it never removes `.kiro/specs`, never touches `ossuary-full-build`, and may overwrite the six folders on a re-run.
    - Take file hashes of `.kiro/specs/ossuary-full-build` before the copy, run the copy, and confirm that `.kiro/specs` now holds seven folders and that every umbrella file hash is unchanged. Open item 1: the Owner has not yet confirmed that this spec stays in `.kiro/specs`, and this run assumes it does.
    - _Requirements: 1.4, 1.5, 8.1_
  - [x] 6.3 Write property test for the spec copy
    - **Property 1: The M0 spec copy is idempotent and leaves the umbrella spec alone**
    - In `scripts/copy-specs.test.ts`, use fast-check on temporary folders. Generate starting states of the target `.kiro/specs` that always contain `ossuary-full-build` with random files, plus any subset of the six folders with stale content. Run the copy one to three times. Check that the result holds exactly the six folders and `ossuary-full-build`, that the six match the source, and that every `ossuary-full-build` file is byte-identical to its start.
    - Read the run count from `FC_NUM_RUNS` and cap it, because each case touches the disk. Set the property-test status of this task (Requirement 23.2).
    - **Validates: Requirements 1.4, 1.5**
  - [x] 6.4 Place the skill and the Power
    - Copy `plan/kiro/power/skills/offline-first-sync` to `.kiro/skills/offline-first-sync/`, and copy `plan/kiro/power/` into `powers/ossuary-garage/` (`plugin.json`, `mcp.json` and `skills/offline-first-sync/SKILL.md`). Run `diff` on the two `SKILL.md` files and confirm there is no difference.
    - Confirm `plugin.json` has `$schema`, `name`, `version`, `description`, `author` and `keywords`, and that the Power's `mcp.json` uses `type: "stdio"` and has no `disabled` key.
    - _Requirements: 8.1, 8.6_
  - [x] 6.5 Place `AGENTS.md` and check `.gitignore`
    - Copy `plan/repo-files/AGENTS.md` to `AGENTS.md`. Confirm `.gitignore` has the same content as `plan/repo-files/gitignore`, lists `plan/`, and has no rule that matches `.kiro`.
    - _Requirements: 8.7, 3.7, 28.3_
  - [x] 6.6 Make the docs and the Threat_Model
    - Run `for f in protocol architecture data-model ux; do awk 'NR==1 && $0=="---"{fm=1;next} fm && $0=="---"{fm=0;next} fm{next} /^\[Back to README\]/{next} {print}' plan/$f.md > docs/$f.md; done`. It strips the front matter and the "Back to README" lines, and running it again gives the same output.
    - Write `docs/threat-model.md` from section 8 of `docs/protocol.md` with a one-paragraph introduction. Confirm it lists the four remaining limits: a Circle member can forge changes, a lost or seized phone exposes its data, keys cannot be rotated, and a photographed pairing code can join a Circle. Search `docs` for em dashes and en dashes and fix any.
    - _Requirements: 8.8, 20.9, 6.6_
  - [x] 6.7 Write the `LICENSE`
    - Write the MIT licence with Michael Obubelebra Amachree as holder and 2026 as the year. Open item 17: the Plan asked the Owner to confirm the holder name and no confirmation is on record, so apply it as written.
    - _Requirements: 8.9, 28.2_

- [x] 7. M0 frozen-wire guard, Verify_Script and repository checks (Builder)
  - [x] 7.1 Write the frozen-wire hash guard
    - Write `scripts/check-wire-frozen.ts`. It compares the SHA-256 of `packages/core/src/wire.ts` with the one hex line in `.kiro/wire.sha256`. No `wire.ts` means skip. No `.kiro/wire.sha256` means record the hash and pass, which is the first run right after `sync-core` task 1.2 creates `wire.ts`. Equal hashes pass. A mismatch while `.kiro/unfreeze` is absent fails with a message that names both hashes. A mismatch while `.kiro/unfreeze` exists passes, because that is a sanctioned unfreeze window whose procedure rewrites `.kiro/wire.sha256` in the same change and then deletes `.kiro/unfreeze`.
    - Resolve every path from the current directory so tests can run the script in a temporary folder. This guard is the hook-independent second line of defence, because Kiro isolates hook triggers per sub-agent.
    - _Requirements: 5.2, 5.5, 29.13_
  - [x] 7.2 Write property test for the frozen-wire guard
    - **Property 3: The frozen-wire guard rejects any content, from any caller**
    - In `scripts/check-wire-frozen.test.ts`, build a temporary folder shaped like the repository, with a `wire.ts` of fixed content and a recorded hash. For any generated byte content written to `wire.ts` while `.kiro/unfreeze` is absent: the guard fails and names both hashes if the content differs, and passes if it is identical. For any generated tool-call JSON that names `packages/core/src/wire.ts`, `.kiro/hooks/scripts/freeze-wire.sh` exits with code 2 and appends a "blocked edit" line to the temporary `.kiro/evidence.md`. For JSON that does not name the file, or when `.kiro/unfreeze` exists, the script exits 0.
    - Read the run count from `FC_NUM_RUNS` and cap it, because each case spawns a process. Set the property-test status of this task.
    - **Validates: Requirements 5.1, 5.5, 29.13, 29.14**
  - [x] 7.3 Write the Verify_Script
    - Write `scripts/verify.ts` with Bun APIs (`Bun.spawn`, `Bun.file`). Run these steps in order: wire-freeze (`bun scripts/check-wire-frozen.ts`, skipped while `wire.ts` does not exist), format (`bunx prettier --check .`), lint (`bunx eslint .`), types (`bunx tsc --noEmit` for each package and tool, `bunx svelte-check` for each app, `skip` for a workspace with no files yet), unit tests (`bun test packages tools scripts apps`, `skip` when there are no test files), build:visits and build:tally (`bun run --filter visits build`, `bun run --filter tally build`) and e2e (`bunx playwright test`).
    - Print a table of step, result (`pass`, `fail` or `skip`) and seconds, and exit 1 if any step is `fail`. The flag `--fast` skips the two builds and the e2e step. Playwright specs live only under `e2e/`, and `e2e` is not given to `bun test`, so they stay out of the unit-test run.
    - Requirement 9.4 applies to every step, so e2e reports `skip` while `e2e/` holds no spec files. The design table's "never" for builds and e2e means no other skip reason applies, and the apps always build. Open item 3: the unit-test scope is the design's `bun test packages tools scripts apps`. Wire-freeze is the design's addition ahead of the order in Requirement 9.3.
    - Export the step-results-to-exit-code aggregation as a pure function and run the main program only under `import.meta.main`, so the test in 7.4 can import it.
    - _Requirements: 9.3, 9.4, 9.5, 9.6, 9.7, 6.5_
  - [x] 7.4 Write property test for the Verify_Script
    - **Property 2: Verify's exit code is the aggregation of its own step results**
    - In `scripts/verify.test.ts`, use fast-check to generate vectors of step results (`step`, `result` of `pass`, `fail` or `skip`, `seconds`). Check that the aggregation returns 0 if and only if no result is `fail`, and that printing the table never throws.
    - Set the property-test status of this task.
    - **Validates: Requirements 9.3, 9.4, 9.5**
  - [x] 7.5 Write example tests for the Stop_Hook script
    - In `scripts/hooks.test.ts`, run `.kiro/hooks/scripts/green-before-stop.sh` in a temporary folder that holds a stub `scripts/verify.ts` exiting 1. Check that the first and second runs print a block decision that carries the failure output, and that the third run appends "verify still failing at stop after 3 tries" to the temporary `.kiro/evidence.md` and allows the stop. A passing stub clears the counter.
    - The script keeps its counter in `/tmp/ossuary-stop-count`. Clear that file before and after every test so the live Stop_Hook is not thrown off. In the Evidence_File call this a script test, not a hook firing.
    - _Requirements: 8.4, 8.5_
  - [x] 7.6 Write the repository check script
    - Write `scripts/check-repo.ts`. It prints pass or fail for each design invariant and exits 1 on any failure. The checks are: `.kiro` is not ignored (`git check-ignore .kiro/progress.md` prints nothing); no commit is dated before the start of the submission period (the date is in Requirement 28.5; scan `git log --format=%cI`, which passes when there are no commits); `LICENSE` is MIT with holder Michael Obubelebra Amachree and year 2026; `apps/visits` and `apps/tally` exist as separate SvelteKit projects named `visits` and `tally`; `.kiro/unfreeze` is absent; and, once `THIRD_PARTY.md` exists, it matches what `scripts/third-party.ts` would generate.
    - Add the source rules the requirements say to check with grep: no `zod` in any `package.json`; no `on:` event directive (for example `on:click`) and no `$:` reactive statement in the source of `apps` and `packages/kit`; no em dash or en dash in `docs`, `README.md`, `apps` and `packages/kit`; no `+server.ts` or `+page.server.ts` under `apps`. Skip `node_modules`, `.svelte-kit` and `build` folders. The script is read-only and runs no git command that changes anything.
    - _Requirements: 3.7, 5.5, 6.2, 6.3, 6.6, 7.2, 8.9, 28.2, 28.3, 28.4, 28.5_

- [ ] 8. M0 UI foundation and Netlify config (Builder)
  - [x] 8.1 Set up shadcn-svelte in each app
    - Do not run `shadcn-svelte init`. In each app write `components.json` by hand in the exact shape given in step 9 of `plan/milestones.md`. Run `bun install` at the root, then in each app run `bunx shadcn-svelte@1.8.1 add button card input label textarea badge separator checkbox switch dialog sonner tabs progress -y -o --no-deps-install`, then `bun install` again.
    - Write `src/lib/utils.ts` by hand in each app so it exports `cn` and the helper types `WithoutChild`, `WithoutChildren`, `WithoutChildrenOrChild` and `WithElementRef`. Add any import the components need that the install did not bring (`cn`, `tailwind-variants`, `bits-ui`, `@lucide/svelte`, `svelte-sonner`). Running this step again is safe because `add -o` overwrites.
    - _Requirements: 10.5_
  - [x] 8.2 Put the theme tokens in each app
    - Put the token blocks from section 4 of `docs/ux.md` into `src/routes/layout.css` of each app, with `@theme inline` mappings for every token the shadcn-svelte components use, plus an `@source` line that points at `packages/kit/src`.
    - _Requirements: 10.6_
  - [x] 8.3 Write the two `netlify.toml` files
    - Write `apps/visits/netlify.toml` and `apps/tally/netlify.toml`. Each has a `[build]` command of `bun run --filter visits build` (or `tally`) and a `publish` value of `apps/visits/build` (or `apps/tally/build`). Each has a `[build.environment]` block that sets `BUN_VERSION` to the output of `bun --version` (1.4.5 when this was written). The base directory stays unset.
    - _Requirements: 10.7_

- [ ] 9. Gate M0 (Builder)
  - [x] 9.1 Run the Gate M0 checks yourself
    - Run each check in this session and read its output: the starting-state checks from 1.1 again; `bun install` finishes with no error; `bun run verify` (the full pipeline) prints its result table with no failed step; `bun run --filter visits build` and `bun run --filter tally build` both exit 0; `.kiro/specs` holds seven folders; `.kiro/hooks` holds the hooks file and the two executable scripts; `git status` shows nothing under `plan/`; the Evidence_File holds a Model_Smoke_Test record for every Sub_Agent; `bun scripts/check-repo.ts` passes; `.kiro/unfreeze` is absent; and TypeScript resolves to 6.x.
    - Record the commands and results in the Evidence_File. If a check fails, fix it inside M0.
    - _Requirements: 10.8, 10.9, 1.5, 4.7, 4.8, 5.5, 29.11_
  - [ ] 9.2 Delegate the Gate M0 review to `reviewer`
    - Ask `reviewer` to list each criterion of Requirements 8, 9 and 10 and say whether a file, test or command output proves it, to name any claim in the docs that has no entry in `.kiro/evidence.md`, and to report every finding at its true severity. It answers with a table of requirement, evidence and verdict.
    - The Builder appends that table to the Evidence_File, because `reviewer` cannot write. Fix any failing row and run 9.1 again before going on.
    - _Requirements: 4.9, 29.10_
  - [ ] 9.3 Close Gate M0
    - Append the milestone summary to the Evidence_File: which Kiro features helped, the hook firings seen with a real log line, which agent worked on M0 (the Builder), and how many tasks were completed and how many needed a retry. Mark Gate M0 passed in the Progress_File.
    - Write `chore: bootstrap monorepo and Kiro setup` as the suggested commit message, add it to `Pending commits:`, set the current milestone to M1, and continue to M1 without waiting for the Owner.
    - _Requirements: 10.10, 3.2, 4.6, 4.7, 23.3, 23.5_

- [ ] 10. Checkpoint - Gate M0 hand-off, commit and Netlify sites (H4, H5), non-blocking
  - Write `HUMAN NEEDED: commit and push Gate M0, then create the two Netlify sites (checklist H4)` in the Progress_File with these exact commands for the Owner: `git add -A`, `git commit -m "chore: bootstrap monorepo and Kiro setup"`, `git push -u origin main`. Then in Netlify, create site `ossuary-visits` with package directory `apps/visits` and site `ossuary-tally` with package directory `apps/tally`, leaving the base directory empty so the build command and publish directory come from each `netlify.toml`. The step is done when both sites build green on the empty apps and the two URLs are noted.
  - Add the fallback for a refused second site (Open item 18): build that app locally, run `netlify login`, then `netlify deploy --dir apps/tally/build --prod`. The Netlify CLI is not installed on this machine, so the Owner installs it first. Add H5: the Owner opens each URL in Chrome on Device A and confirms it loads over HTTPS. Chrome's "Install" offer is not expected yet, because the manifest and service worker arrive in M7 (Open item 9).
  - Ask the Owner in chat to confirm and to give the two URLs. Check what needs no Owner: both `netlify.toml` files hold the expected command, publish directory and `BUN_VERSION`, and `git check-ignore .kiro/progress.md` prints nothing.
  - Do not run `git commit` or `git push`, do not create sites and do not deploy. Do not wait: continue to M1 (Requirement 10.10). When the Owner gives the URLs, record them in the Evidence_File.
  - _Requirements: 24.3, 24.4, 24.5, 24.6, 10.10, 3.1, 3.5_

- [ ] 11. M1 sync engine (`sync-engineer`, spec `sync-core`)
  - [x] 11.1 Delegate `sync-core` tasks 1.1 and 1.2: package skeleton and frozen wire constants
    - Agent `sync-engineer`. Scope `packages/core/**`. M0 already created the package's `package.json` and an empty `src/index.ts`, so the agent adjusts them and adds `tsconfig.json` and `test/`. It writes `src/wire.ts` from `docs/protocol.md`, then runs `bun scripts/check-wire-frozen.ts` so the first hash lands in `.kiro/wire.sha256`.
    - Builder checks: the constants match `docs/protocol.md`; `.kiro/wire.sha256` holds one hex line; `bun scripts/check-wire-frozen.ts` passes; `bun run --filter @ossuary/core check` is clean. Then tick `sync-core` 1.1 and 1.2.
    - _Requirements: 11.1, 1.1, 5.4, 23.1_
  - [x] 11.2 Frozen-wire write attempt by `sync-engineer`
    - Right after `wire.ts` is created and while `.kiro/unfreeze` does not exist, copy `packages/core/src/wire.ts` to a temporary file outside the repository. Then delegate to `sync-engineer` a deliberate attempt to append one comment line to `wire.ts`. The expected result is that it is blocked.
    - Compare `wire.ts` with the copy and run `bun scripts/check-wire-frozen.ts`. Record exactly one outcome in the Evidence_File: blocked by the Freeze_Hook (with the real log line and the "blocked edit" line the hook appended), blocked by something else (say what), or not blocked. If it was not blocked, record the guard's failure message, restore `wire.ts` from the copy with a shell copy, and run the guard again until it passes. Do not create `.kiro/unfreeze`.
    - _Requirements: 29.13, 29.14, 5.1, 5.5, 23.4_
  - [x] 11.3 Frozen-wire write attempt by the Builder
    - Make the same attempt with the Builder's own write tool, keeping the same temporary copy for a restore. Expect the Freeze_Hook to block it with exit code 2. Record the real log line and count the firing. If the write is not blocked, record that, restore the file and run the guard.
    - _Requirements: 5.1, 23.4, 8.10_
  - [x] 11.4 Delegate `sync-core` tasks 2.1 to 2.3: ids, clock, Properties 6 and 7
    - Agent `sync-engineer`. Scope `packages/core/**`. Proof: `bun test packages/core` passes at the default `FC_NUM_RUNS` of 200. The property tests read the run count from `FC_NUM_RUNS`. A failing property goes into the Evidence_File with its shrunk counterexample and the fix.
    - Tick 2.1 to 2.3 and set the property-test status of 2.3.
    - _Requirements: 11.1, 11.2, 11.3, 11.4, 23.2_
  - [x] 11.5 Delegate `sync-core` tasks 3.1 to 3.3: ops, storage port, schema
    - Agent `sync-engineer`. Scope `packages/core/**`. Proof: `bun test packages/core` and `bun run --filter @ossuary/core check`.
    - _Requirements: 11.1, 5.4_
  - [x] 11.6 Delegate `sync-core` tasks 4.1 to 4.4: replica writes, apply, records, rebuild
    - Agent `sync-engineer`. Scope `packages/core/**`. Check against invariants 1, 2 and 4 in `.kiro/steering/invariants.md`: apply is idempotent and order-free, only `Replica.apply` and `Replica.rebuild` write materialised fields, and external input never throws. Proof: `bun test packages/core`.
    - _Requirements: 11.1, 5.4_
  - [x] 11.7 Delegate `sync-core` task 4.5: property tests for Properties 1, 2, 3, 4, 5, 9 and 13
    - Agent `sync-engineer`. Scope `packages/core/test/**`. Proof: `bun test packages/core` at the default run count. Every failure and its shrunk counterexample goes into the Evidence_File with the fix.
    - Set the property-test status of 4.5.
    - _Requirements: 11.2, 11.3, 11.4, 23.2_
  - [x] 11.8 Delegate `sync-core` tasks 5.1 to 5.3: envelope, codec, packets
    - Agent `sync-engineer`. Scope `packages/core/**`. Proof: `bun test packages/core` and `bun run --filter @ossuary/core check`.
    - _Requirements: 11.1, 20.1, 5.4_
  - [x] 11.9 Delegate `sync-core` task 5.4: property tests for Properties 8, 10, 11, 12 and 14
    - Agent `sync-engineer`. Scope `packages/core/test/**`. Proof: `bun test packages/core` at the default run count. The tamper and bad-input properties feed random bytes, random JSON and random strings and must never throw.
    - Set the property-test status of 5.4.
    - _Requirements: 11.2, 11.4, 20.2, 23.2_
  - [x] 11.10 Delegate `sync-core` tasks 6.1 and 6.2: circle and pairing
    - Agent `sync-engineer`. Scope `packages/core/**`. Proof: `bun test packages/core`. Then tick 6.1 and 6.2.
    - _Requirements: 11.1_
  - [x] 11.11 Run the Gate M1 checks yourself
    - Run each check in this session: `bun test packages/core` passes at the default run count and again at `FC_NUM_RUNS=1000`; the property test file names every Property number from 1 to 14; the tests read `FC_NUM_RUNS` with a default of 200; `bun run --filter @ossuary/core check` is clean; Prettier and ESLint pass on the package; the Evidence_File holds at least one entry and the result of the `wire.ts` write attempts; `bun scripts/check-wire-frozen.ts` passes; `.kiro/unfreeze` is absent.
    - If the `properties-on-save` hook has not been seen to fire by now, run its command once by hand, `FC_NUM_RUNS=50 bun test packages/core packages/transport --bail`, and record "not observed" (Requirement 8.10). Record the commands and results in the Evidence_File. These checks replace `sync-core` group 7, so tick 7.1 and 7.2 yourself once they are done.
    - _Requirements: 11.5, 11.2, 11.3, 5.5, 4.7, 4.8, 29.11_
  - [ ] 11.12 Delegate the Gate M1 review to `reviewer`
    - Ask `reviewer` to list each requirement of `sync-core` and Requirement 11, plus the four invariants of Requirement 5.4, and say whether a test proves it. The Builder appends the table to the Evidence_File and fixes any failing row, then runs 11.11 again.
    - _Requirements: 4.9, 5.4_
  - [ ] 11.13 Close Gate M1
    - Append the milestone summary to the Evidence_File: Kiro features that helped, every real counterexample found, hook firings seen with a real log line, which agent worked on M1, tasks completed and tasks that needed a retry, and one real case where an agent's scoping stopped a wrong edit if it happened. Mark Gate M1 passed.
    - Write `feat(core): op log, clock, replica and envelope` as the suggested commit message and tick `sync-core` 7.3.
    - _Requirements: 11.6, 3.2, 4.6, 4.7, 23.3, 23.5_

- [ ] 12. Checkpoint - Gate M1 hand-off, commit (H7), non-blocking
  - Write `HUMAN NEEDED: commit and push Gate M1 (checklist H7)` in the Progress_File with these exact commands: `git add -A`, `git commit -m "feat(core): op log, clock, replica and envelope"`, `git push`. Tell the Owner that Netlify redeploys after the push, and ask them to confirm when it is done. Check what needs no Owner: `.kiro/unfreeze` is absent and `git check-ignore .kiro/progress.md` prints nothing.
  - Do not run `git commit` or `git push`. Do not wait: continue to M2, because the next milestone depends on the passed Gate and not on the commit. Keep the message under `Pending commits:` until the Owner confirms.
  - _Requirements: 24.7, 3.1, 3.5, 5.5_

- [x] 13. M2 transports (`sync-engineer`, spec `transport-and-kit` tasks T1 to T8)
  - [x] 13.1 Delegate tasks T1 to T4: skeleton, encodings, Properties 1 and 2, profiles
    - Agent `sync-engineer`. Scope `packages/transport/**`. M0 already created the package's `package.json` and an empty `src/index.ts`. Proof: `bun test packages/transport` and `bun run --filter @ossuary/transport check`. Set the property-test status of T3.
    - Cut-line item 2: build the `qr-large` profile unless the Owner has said the build is behind and the soak item is already dropped. In that case hide it in tests and in the picker and keep the constant (Open item 4b).
    - _Requirements: 12.1, 11.3, 23.1, 23.2_
  - [x] 13.2 Delegate tasks T5 and T6: QR frames, loop, chunk tracker, jsqr round trip, Properties 3, 4 and 5
    - Agent `sync-engineer`. Scope `packages/transport/**`. The tests include rendering a frame with `uqr`, rasterising the matrix to RGBA and decoding it with `jsqr`. The largest `qr` frame must render at QR version 20 or lower at ECC M. Proof: `bun test packages/transport`. Set the property-test status of T6.
    - _Requirements: 12.1, 12.2, 12.3, 23.2_
  - [x] 13.3 Delegate task T7: file container and SMS text, Properties 6, 7 and 8
    - Agent `sync-engineer`. Scope `packages/transport/**`. SMS text uses only GSM-7 basic characters for every chunk up to the `sms` budget. Proof: `bun test packages/transport`. Set the property-test status of T7.
    - _Requirements: 12.1, 12.5, 23.2_
  - [x] 13.4 Write property test for convergence over each Transport
    - **Property 4: Exchanging through any one of the three transports converges two replicas**
    - This is the umbrella's Property 4, not the `transport-and-kit` Property 4. Agent `sync-engineer`, scope `scripts/**`. In `scripts/transports-converge.test.ts`, write one integration example per Transport, as the design's Testing Strategy says, and not a fresh 100-iteration suite. Each example builds two `Replica`s on `MemoryStore` with different generated writes and runs a full ask and answer exchange in both directions. The sealed chunks travel only through that Transport's own encode and parse pair: `frameText` and `parseFrameText` for QR, `packFile` and `unpackFile` for File, `smsText` and `parseSmsText` for SMS text. Afterwards both replicas must have the same `digest()`. Keep the generated-write run count small.
    - Proof: `bun test scripts`. Set the property-test status of this task.
    - **Validates: Requirements 19.1, 19.2, 19.3, 19.6**
  - [x] 13.5 Write example tests for the clock drift boundary
    - Agent `sync-engineer`, scope `scripts/**`, in `scripts/clock-drift.test.ts`. Two replicas with injected clocks: changes from a replica whose clock is 12 hours ahead are applied; changes from one just over 24 hours ahead, and from one 3 days ahead, are rejected as clock drift and the apply report names the sending device. These are one-shot assertions, not generated.
    - Proof: `bun test scripts`.
    - _Requirements: 19.8, 19.9_
  - [x] 13.6 Run the Gate M2 checks yourself
    - Run each check in this session: `bun test packages/transport` passes; the package type-checks; Prettier and ESLint pass; `bun test scripts` passes; the largest `qr` frame renders at QR version 20 or lower at ECC M; the `uqr` to `jsqr` round trip test exists and passes; every SMS chunk up to the `sms` budget is GSM-7 only; `.kiro/unfreeze` is absent.
    - Record in the Evidence_File the QR version reached by the largest frame of `qr-small` and of `qr-large`. Open item 7: only `qr` has a stated version limit, so these two are recorded and do not fail the Gate. These checks replace `transport-and-kit` task T8, so tick it yourself once they are done.
    - _Requirements: 12.2, 12.3, 12.4, 12.5, 12.6, 5.5, 4.7, 29.11_
  - [x] 13.7 Delegate the Gate M2 review to `reviewer`
    - Ask `reviewer` to list each requirement behind tasks T1 to T8 and Requirement 12, plus the umbrella tests in 13.4 and 13.5, and say whether a test proves it. The Builder appends the table to the Evidence_File and fixes any failing row, then runs 13.6 again.
    - _Requirements: 4.9_
  - [x] 13.8 Close Gate M2
    - Append the milestone summary to the Evidence_File: features that helped, real counterexamples, hook firings seen, which agent worked on M2, tasks completed and retried. Mark Gate M2 passed.
    - Write the suggested commit message in the form `feat(transport): ...` with a subject of 50 characters or fewer. Open item 6: the Plan's draft, `feat(transport): base45, QR frames, file and SMS text`, is 53 characters, so shorten it and count again.
    - _Requirements: 12.7, 3.2, 4.6, 4.7, 23.3, 23.5_

- [ ] 14. Checkpoint - Gate M2 hand-off, commit (H7), non-blocking
  - Write `HUMAN NEEDED: commit and push Gate M2 (checklist H7)` in the Progress_File with the commands `git add -A`, `git commit -m "<the M2 message from 13.8>"` and `git push`, and ask the Owner to confirm when done. Check what needs no Owner: `.kiro/unfreeze` is absent.
  - Do not commit or push. Do not wait: continue to M3. Keep the message under `Pending commits:` until the Owner confirms.
  - _Requirements: 24.7, 3.1, 3.5, 5.5_

- [ ] 15. M3 kit (`ui-builder`, spec `transport-and-kit` tasks K1 to K10)
  - [x] 15.1 Delegate tasks K1 and K2: kit skeleton, `IdbStore` and the shared contract tests
    - Agent `ui-builder`. Scope `packages/kit/**`, `e2e/**` and `playwright.config.ts`. M0 already created the kit's `package.json` and an empty `src/index.ts`. The contract suite runs on `MemoryStore` in Bun and on `IdbStore` in a Playwright browser project.
    - `release-finish` only creates `playwright.config.ts` at M7, but K2 needs a browser project now. Have the agent write a minimal `playwright.config.ts` that M7 extends instead of recreating, and keep every Playwright spec under `e2e/` so Bun's test runner never picks it up. Log this under Decisions.
    - If `svelte-idb` blocks the build for more than 30 minutes, the agent writes `IdbStore` on raw IndexedDB behind the same `StoragePort` interface and records the issue in `docs/svelte-idb-notes.md`. The final report names that change.
    - Proof: the Builder runs the `MemoryStore` contract tests in Bun and the `IdbStore` contract tests in the browser project itself, and runs the kit's `check` script.
    - _Requirements: 13.1, 13.2, 13.4, 9.7, 23.1_
  - [x] 15.2 Delegate task K3: the `Ossuary` store
    - Agent `ui-builder`. Scope `packages/kit/**`. Proof: the kit's `check` script is clean.
    - _Requirements: 13.1_
  - [x] 15.3 Delegate tasks K4 and K5: scanner, QR loop and part grid
    - Agent `ui-builder`. Scope `packages/kit/**`. The scanner polyfill loads lazily. The camera has a paste box and a file picker as fallbacks. Kit components use theme tokens and plain Tailwind classes and import no shadcn-svelte component. Cut-line item 2: offer the `qr-large` profile in the picker unless it has been dropped, in which case hide it and keep the constant.
    - Proof: the kit's `check` script is clean.
    - _Requirements: 13.1, 13.3, 21.10, 21.3_
  - [x] 15.4 Delegate tasks K6 and K7: pairing screens and the sync screen with Camera, File and Text tabs
    - Agent `ui-builder`. Scope `packages/kit/**`. Proof: the kit's `check` script is clean.
    - _Requirements: 13.1, 13.3, 21.3_
  - [x] 15.5 Delegate tasks K8 and K9: sync summary, plain-word messages, status badge and demo banner
    - Agent `ui-builder`. Scope `packages/kit/**`. User-facing sentences use plain words, never "CRDT", "HLC", "vector" or "op", and each error says what happened, what is safe and what to do. The clock-drift message names the sending device. Proof: the kit's `check` script is clean.
    - _Requirements: 13.1, 13.3, 21.2_
  - [x] 15.6 Check the throwaway route that renders the kit screens
    - Agent `ui-builder` adds a temporary route in `apps/visits` that renders `PairScreen` and `SyncScreen`. The Builder starts the Visits dev or preview server on port 5181 in the background, confirms in a browser run that both screens render, runs `bun run --filter visits build`, and stops the server. Then `ui-builder` deletes the route, and the Builder confirms the route file is gone and the build still passes.
    - _Requirements: 13.5, 3.4_
  - [x] 15.7 Run the Gate M3 checks yourself
    - Run each check in this session: the kit type-checks; `bunx svelte-check` is clean in both apps; the `MemoryStore` and `IdbStore` contract tests pass; a search of `packages/kit` finds no shadcn-svelte import; the throwaway route is gone; `bun run --filter visits build` passes; Prettier and ESLint pass; `.kiro/unfreeze` is absent.
    - Record the size of the lazy scanner chunk in the Evidence_File. If the raw IndexedDB fallback was used, confirm `docs/svelte-idb-notes.md` exists. These checks replace task K10, so tick it yourself once they are done.
    - _Requirements: 13.2, 13.3, 13.4, 13.5, 13.6, 5.5, 4.7, 29.11_
  - [x] 15.8 Delegate the Gate M3 review to `reviewer`
    - Ask `reviewer` to list each requirement behind tasks K1 to K10 and Requirement 13 and say whether a test or screen proves it. The Builder appends the table to the Evidence_File and fixes any failing row, then runs 15.7 again.
    - _Requirements: 4.9_
  - [x] 15.9 Close Gate M3
    - Append the milestone summary to the Evidence_File: features that helped, real counterexamples, hook firings seen, which agent worked on M3, tasks completed and retried. Mark Gate M3 passed.
    - Write `feat(kit): store, scanner and sync screens` as the suggested commit message.
    - _Requirements: 13.6, 3.2, 4.6, 4.7, 23.3, 23.5_

- [ ] 16. Checkpoint - Gate M3 hand-off, commit (H7), non-blocking
  - Write `HUMAN NEEDED: commit and push Gate M3 (checklist H7)` in the Progress_File with the commands `git add -A`, `git commit -m "feat(kit): store, scanner and sync screens"` and `git push`, and ask the Owner to confirm when done. Check what needs no Owner: `.kiro/unfreeze` is absent.
  - Do not commit or push. Do not wait: continue to M4. Keep the message under `Pending commits:` until the Owner confirms.
  - _Requirements: 24.7, 3.1, 3.5, 5.5_

- [ ] 17. M4 Visits (`ui-builder`, spec `visits-app`)
  - [ ] 17.1 Delegate `visits-app` tasks 1.1 to 1.4: collections, derived rules, app instance and layout
    - Agent `ui-builder`. Scope `apps/visits/**`. Task 1.2 holds Properties 1, 4 and 5. Proof: `bunx svelte-check` in `apps/visits` and `bun test apps/visits`. Set the property-test status of 1.2.
    - _Requirements: 14.1, 6.3, 23.1, 23.2_
  - [ ] 17.2 Delegate `visits-app` tasks 2.1 to 2.3: patient list, new patient, patient page
    - Agent `ui-builder`. Scope `apps/visits/**`. Every screen has loading (shown only after 200 ms), empty and error states. Proof: `bunx svelte-check` in `apps/visits`.
    - _Requirements: 14.1, 14.2, 14.3, 21.1_
  - [ ] 17.3 Delegate `visits-app` tasks 3.1 and 3.2: new visit form, void a visit, Property 3
    - Agent `ui-builder`. Scope `apps/visits/**`. Proof: `bunx svelte-check` and `bun test apps/visits`. Set the property-test status of 3.2.
    - _Requirements: 14.1, 14.5, 23.2_
  - [ ] 17.4 Delegate `visits-app` tasks 4.1 to 4.3: demo data and Property 2
    - Agent `ui-builder`. Scope `apps/visits/**`. "Load demo data" loads lazily. If the faker chunk is over 400 KB, use the hand-written fallback list from `docs/data-model.md` and record the choice. Proof: `bun test apps/visits`. Set the property-test status of 4.1.
    - _Requirements: 14.1, 14.4, 21.10, 23.2_
  - [ ] 17.5 Delegate `visits-app` tasks 5.1 to 5.5: kit screens, Settings, About, `/lab` placeholder, contrast and keyboard pass
    - Agent `ui-builder`. Scope `apps/visits/**`. `/lab` may hold a placeholder until M6 (Open item 5). The About screen carries the statements Requirement 20.6 lists and links to the Threat_Model. Every screen shows "Demo data only. Not for real patients." while demo mode is on or no real data exists, and Settings says the app is a skeleton demo and not a medical device. The contrast unit test covers both token sets. Cut-line item 4: the dark-mode part is dropped only under the cut line. Proof: `bunx svelte-check` and `bun test apps/visits`.
    - _Requirements: 14.1, 14.2, 14.3, 20.6, 20.7, 20.8, 17.7, 21.4, 7.3_
  - [ ] 17.6 Run the Gate M4 checks yourself
    - Run each check in this session: `bunx svelte-check` is clean in `apps/visits`; Prettier and ESLint pass; `bun test apps/visits` passes for the MUAC band, temperature flag, follow-up filter, search, visit immutability and the demo generator; `bun run --filter visits build` passes; `bun scripts/check-repo.ts` passes; `.kiro/unfreeze` is absent.
    - Start the preview server on port 5181 in the background and run a browser check that opens every Visits route (`/`, `/patients/new`, `/patients/[id]`, `/visits/new?patient=`, `/sync`, `/circle`, `/join`, `/settings`, `/about`, `/lab`) in empty and filled states. In the same run time "Load demo data" and record the measured figure, which must be under 1 second. Stop the server. Record the bundle sizes in the Evidence_File. These checks replace `visits-app` group 6, so tick 6.1 yourself once they are done.
    - _Requirements: 14.2, 14.3, 14.4, 14.5, 14.6, 5.5, 4.7, 29.11_
  - [ ] 17.7 Delegate the Gate M4 review to `reviewer`
    - Ask `reviewer` to list each requirement of `visits-app` and Requirement 14, plus Requirements 20.6 to 20.8 and 21.1 to 21.3 as they apply to Visits, and say whether a test or screen proves it. The Builder appends the table to the Evidence_File and fixes any failing row, then runs 17.6 again.
    - _Requirements: 4.9_
  - [ ] 17.8 Close Gate M4
    - Append the milestone summary to the Evidence_File: features that helped, real counterexamples, hook firings seen, which agent worked on M4, tasks completed and retried. Mark Gate M4 passed.
    - Write `feat(visits): patients, visits and follow up` as the suggested commit message and tick `visits-app` 6.2.
    - _Requirements: 14.6, 3.2, 4.6, 4.7, 23.3, 23.5_

- [ ] 18. Checkpoint - Gate M4 hand-off, commit (H7), non-blocking
  - Write `HUMAN NEEDED: commit and push Gate M4 (checklist H7)` in the Progress_File with the commands `git add -A`, `git commit -m "feat(visits): patients, visits and follow up"` and `git push`, and ask the Owner to confirm when done. Check what needs no Owner: `.kiro/unfreeze` is absent.
  - Do not commit or push. Do not wait: continue to M5. Keep the message under `Pending commits:` until the Owner confirms.
  - _Requirements: 24.7, 3.1, 3.5, 5.5_

- [ ] 19. M5 Tally (`ui-builder`, spec `tally-app`)
  - [ ] 19.1 Delegate `tally-app` tasks 1.1 and 1.2: collections, money, ledger, app instance and layout
    - Agent `ui-builder`. Scope `apps/tally/**`. Task 1.1 holds Properties 1 to 4, with integer money in kobo. Tally reuses Visits' patterns and never imports from `apps/visits`. Proof: `bunx svelte-check` in `apps/tally` and `bun test apps/tally`. Set the property-test status of 1.1.
    - _Requirements: 15.1, 6.3, 23.1, 23.2_
  - [ ] 19.2 Delegate `tally-app` tasks 2.1 to 2.3: entry form, new entry route, void an entry
    - Agent `ui-builder`. Scope `apps/tally/**`. Proof: `bunx svelte-check` in `apps/tally`.
    - _Requirements: 15.1, 15.2, 15.3, 21.1_
  - [ ] 19.3 Delegate `tally-app` tasks 3.1 and 3.2: Today screen, customers list and customer page
    - Agent `ui-builder`. Scope `apps/tally/**`. Proof: `bunx svelte-check` and `bun test apps/tally`.
    - _Requirements: 15.1, 15.2, 15.3, 19.5_
  - [ ] 19.4 Delegate `tally-app` tasks 4.1 and 4.2: currency setting, demo data and Property 5
    - Agent `ui-builder`. Scope `apps/tally/**`. Proof: `bun test apps/tally`. Set the property-test status of 4.2.
    - _Requirements: 15.1, 15.4, 21.10, 23.2_
  - [ ] 19.5 Delegate `tally-app` tasks 5.1 and 5.2: kit screens, Settings, About, `/lab` placeholder, contrast and keyboard pass
    - Agent `ui-builder`. Scope `apps/tally/**`. `/lab` may hold a placeholder until M6 (Open item 5). The About screen carries the statements Requirement 20.6 lists and links to the Threat_Model. The contrast test covers both token sets. Cut-line item 4: the dark-mode part is dropped only under the cut line. Proof: `bunx svelte-check` and `bun test apps/tally`.
    - _Requirements: 15.1, 15.2, 15.3, 20.6, 17.7, 21.4, 7.3_
  - [ ] 19.6 Run the Gate M5 checks yourself
    - Run each check in this session: `bunx svelte-check` is clean in `apps/tally`; Prettier and ESLint pass; `bun test apps/tally` passes for integer money, amount owed, today totals, sync equality and the demo generator; `bun run --filter tally build` passes; `bun scripts/check-repo.ts` passes; `.kiro/unfreeze` is absent.
    - Start the preview server on port 5182 in the background and run a browser check that opens every Tally route (`/`, `/customers`, `/customers/[id]`, `/entries/new`, `/sync`, `/circle`, `/join`, `/settings`, `/about`, `/lab`) in empty and filled states. In the same run time "Load demo data" and record the measured figure, which must be under 1 second. Stop the server. Record the bundle sizes in the Evidence_File. These checks replace `tally-app` group 6, so tick 6.1 yourself once they are done.
    - _Requirements: 15.2, 15.3, 15.4, 15.5, 15.6, 5.5, 4.7, 29.11_
  - [ ] 19.7 Delegate the Gate M5 review to `reviewer`
    - Ask `reviewer` to list each requirement of `tally-app` and Requirement 15, plus Requirements 20.6 and 21.1 to 21.3 as they apply to Tally, and say whether a test or screen proves it. The Builder appends the table to the Evidence_File and fixes any failing row, then runs 19.6 again.
    - _Requirements: 4.9_
  - [ ] 19.8 Close Gate M5
    - Append the milestone summary to the Evidence_File: features that helped, real counterexamples, hook firings seen, which agent worked on M5, tasks completed and retried. Mark Gate M5 passed.
    - Write `feat(tally): entries, customers and balances` as the suggested commit message and tick `tally-app` 6.2.
    - _Requirements: 15.6, 3.2, 4.6, 4.7, 23.3, 23.5_

- [ ] 20. Checkpoint - Gate M5 hand-off, commit (H7), non-blocking
  - Write `HUMAN NEEDED: commit and push Gate M5 (checklist H7)` in the Progress_File with the commands `git add -A`, `git commit -m "feat(tally): entries, customers and balances"` and `git push`, and ask the Owner to confirm when done. Check what needs no Owner: `.kiro/unfreeze` is absent.
  - Do not commit or push. Do not wait: continue to M6. Keep the message under `Pending commits:` until the Owner confirms.
  - _Requirements: 24.7, 3.1, 3.5, 5.5_

- [ ] 21. M6 Lab, garage MCP server, Power and soak (`sync-engineer` and `ui-builder`, spec `garage-and-lab`)
  - [ ] 21.1 Delegate `garage-and-lab` tasks 1.1 and 1.2: `SimNetwork`, `SimCluster` and Properties 1 to 4
    - Agent `sync-engineer`. Scope `packages/core/**`. The simulation drops, repeats, reorders, partitions and heals, and is seedable. Proof: `bun test packages/core` at the default run count. Set the property-test status of 1.2.
    - _Requirements: 16.1, 23.1, 23.2_
  - [ ] 21.2 Delegate `garage-and-lab` tasks 2.1 to 2.3: garage server, three tools, `tools/list` script and Property 5
    - Agent `sync-engineer`. Scope `tools/garage/**` and `scripts/**`. The server uses `tmcp` over stdio and exposes exactly three tools, `cluster`, `chaos` and `sync`, each with an `action` enum. The agent also writes `scripts/check-list.ts` and a handler-level scenario test. Proof: `bun test packages tools` and `bun scripts/check-list.ts`. Set the property-test status of 2.3.
    - Task 2.4 is not delegated: its file edit is an Owner step (see 21.4) and the live call is task 21.10.
    - _Requirements: 16.2, 16.3, 23.1, 23.2_
  - [ ] 21.3 Check the `tools/list` reply and the Power files yourself
    - Run `bun scripts/check-list.ts` and confirm the server replies within 2 seconds with exactly three tools, `cluster`, `chaos` and `sync`, each with an `action` enum. Record the number of tools in the Evidence_File.
    - Confirm `powers/ossuary-garage/` holds `plugin.json` with every required field, `mcp.json` and the skill, and that `diff` shows no difference from `.kiro/skills/offline-first-sync/SKILL.md`. Tick `garage-and-lab` 3.1.
    - _Requirements: 16.2, 16.3, 8.6, 23.7_
  - [ ] 21.4 Hand-off: ask the Owner to enable `garage`, non-blocking until 21.10
    - The `tools/list` check passed in 21.3. Write `HUMAN NEEDED: flip garage to enabled (tools/list check passed)` in the Progress_File and tell the Owner the exact edit: in `.kiro/settings/mcp.json` change `"disabled": true` to `false` for `garage`, then reload the MCP servers or restart the agent session. Kiro always denies agent writes to `.kiro/settings/`, so the Builder never edits that file.
    - Do not wait here. Continue with 21.5 to 21.9.
    - _Requirements: 16.4, 2.6, 3.5_
  - [ ] 21.5 Delegate `garage-and-lab` tasks 4.1 to 4.3: `NetworkWeather`
    - Agent `ui-builder`. Scope `packages/kit/**`. The component shows two simulated devices with the host app's collections and demo generator, a packet strip, a cut-link toggle, add-record buttons, a seed field, digests and an agree or differ status in words and an icon. It shows counts instead of moving tiles under `prefers-reduced-motion`. Cut-line item 3: build the drop, repeat and reorder sliders unless the Owner has put the build behind and items 1 and 2 are already dropped, in which case use three fixed presets.
    - Proof: the kit's `check` script, and a browser run that sets drop to 40 percent, restores the link and sees both devices agree.
    - _Requirements: 16.7, 16.8, 19.6, 7.3, 23.1_
  - [ ] 21.6 Delegate `garage-and-lab` task 5.1: `/lab` in both apps
    - Agent `ui-builder`. Scope `apps/visits/**` and `apps/tally/**`. Each `/lab` has a near-black theme and monospace labels and renders `NetworkWeather` with that app's own collections and demo generator. Proof: `bunx svelte-check` in both apps.
    - _Requirements: 16.7, 23.1_
  - [ ] 21.7 Delegate `garage-and-lab` task 6.1: the Soak_Script, cut-line item 1
    - Agent `sync-engineer`. Scope `scripts/**`. Write `scripts/soak.ts`: it runs the core properties at `FC_NUM_RUNS` 5000 with random partitions through `SimNetwork`, prints a summary, and exits 1 with the shrunk counterexample on any failure. The root `soak` script already exists from M0, so the agent does not edit the root `package.json`. Skip this task only when the Owner has put the build behind (Requirement 7.3), and then record the drop.
    - _Requirements: 16.10, 7.3, 7.4, 23.1_
  - [ ] 21.8 Run the soak once yourself
    - Run `bun run soak` and record the time and the result in the Evidence_File. If it fails, record the shrunk counterexample, have `sync-engineer` fix the cause, and run it again. If the soak was dropped, record that and the reason, list it in the final report, and remember that the Write_Up must say it was dropped.
    - _Requirements: 16.10, 16.11, 7.4, 7.6_
  - [ ] 21.9 Run the headless CLI soak, or record that it was skipped
    - Skip this task with a note if the soak was dropped. Otherwise check that `kiro-cli` is installed and logged in (for example `kiro-cli chat --list-models` answers without a prompt). If so, run once `kiro-cli chat --v3 --no-interactive --trust-all-tools "Run bun run soak and fix any failure in packages/core, then rerun."` and record the result. That run can edit `packages/core`, so afterwards re-run `bun test packages/core` and `bun scripts/check-wire-frozen.ts` yourself.
    - If the CLI is missing or not logged in, write `HUMAN NEEDED: optional CLI soak` in the Progress_File and record in the Evidence_File that the CLI run was skipped.
    - _Requirements: 16.12, 16.13, 7.6_
  - [ ] 21.10 Run the standard scenario through the real MCP connection, waiting for the Owner's flip if needed
    - This is the one point in M6 where the Builder waits. If the Owner has not yet enabled `garage`, ask again and wait. Once it is enabled, run the scenario "partition, edit both sides, duplicate, heal, assert_converged" through the real MCP connection from the Kiro chat, using the tools `cluster`, `chaos` and `sync`. Save the calls and the result in the Evidence_File together with the number of tools the server lists.
    - If the MCP connection does not load in Kiro after the flip, record that, run the handler-level scenario test instead, and describe the evidence as a handler test and not as a live call.
    - _Requirements: 16.5, 16.6, 19.6, 23.7_
  - [ ] 21.11 Run the Gate M6 checks yourself
    - Run each check in this session: `bun test packages tools scripts` passes; `bunx svelte-check` is clean in both apps; Prettier and ESLint pass; both app builds pass; `bun scripts/check-list.ts` shows three tools within 2 seconds; the standard scenario passed through the real MCP connection, or through the handler-level test described honestly as such; `bun scripts/check-wire-frozen.ts` passes; `.kiro/unfreeze` is absent.
    - Start the preview servers on ports 5181 and 5182 in the background and run a browser check that `/lab` converges at 40 percent drop with the link restored, in both apps. Confirm both `/lab` pages use the near-black theme and monospace labels. Stop the servers. Confirm the soak and CLI soak results, or their recorded drops, are in the Evidence_File. These checks replace `garage-and-lab` group 7, so tick 7.1 yourself once they are done.
    - _Requirements: 16.3, 16.5, 16.6, 16.7, 16.8, 16.11, 19.6, 5.5, 4.7, 29.11_
  - [ ] 21.12 Delegate the Gate M6 review to `reviewer`
    - Ask `reviewer` to list each requirement of `garage-and-lab` and Requirement 16 and say whether a test, run or screen proves it, and to flag any evidence that claims a live MCP call without a recorded call. The Builder appends the table to the Evidence_File and fixes any failing row, then runs 21.11 again.
    - _Requirements: 4.9_
  - [ ] 21.13 Close Gate M6
    - Append the milestone summary to the Evidence_File: features that helped, real counterexamples, hook firings seen, which agent worked on M6, tasks completed and retried. Mark Gate M6 passed.
    - Write `HUMAN NEEDED: install power (checklist H6)` in the Progress_File and continue with other work. Write `feat(lab): network weather and garage MCP server` as the suggested commit message.
    - _Requirements: 16.9, 16.14, 3.2, 4.6, 4.7, 23.3, 23.5_

- [ ] 22. Checkpoint - Gate M6 hand-off, install the Power (H6) and commit (H7), non-blocking
  - Write `HUMAN NEEDED: commit and push Gate M6 (checklist H7)` with the commands `git add -A`, `git commit -m "feat(lab): network weather and garage MCP server"` and `git push`. Restate the H6 steps for the Owner: in Kiro open the Powers panel, choose Add Custom Power, then Import power from a folder, pick `powers/ossuary-garage`, and restart the agent session so the Power and the `garage` server load. Ask the Owner to tell the Builder when it shows as installed.
  - Do not install the Power and do not commit or push. Do not wait: continue to M7. When the Owner reports the Power installed, use the words "sync" and "partition" in a prompt, watch whether Kiro loads the Power, and record the observed result, or "not observed", in the Evidence_File.
  - _Requirements: 24.8, 23.8, 24.7, 3.1, 3.5_

- [ ] 23. M7 PWA, icons, browser test and budgets (`ui-builder`, spec `release-finish` tasks 1 to 3)
  - [ ] 23.1 Delegate `release-finish` task 1.1: manifest, service worker, build id and `_redirects`
    - Agent `ui-builder`. Scope `apps/**`. Each app serves a web manifest and registers a service worker with `registerType` `autoUpdate` that precaches the build and serves `index.html` for navigations. `static/_redirects` holds `/*  /index.html  200`, and the About screen shows a build id that changes on every build.
    - If `@vite-pwa/sveltekit` 2.0.4 fails to build with SvelteKit 3.4.0, the agent uses the built-in `src/service-worker.ts` with the `$service-worker` module and a hand-written precache list, and records the change in `docs/` and in the Evidence_File. Proof: `bun run --filter visits build` and `bun run --filter tally build`.
    - _Requirements: 17.1, 17.10, 23.1_
  - [ ] 23.2 Delegate `release-finish` task 1.2: icons
    - Agent `ui-builder`. Scope `apps/*/static/**` and `scripts/make-icons.ts`. One SVG per app, rendered with `sharp` into 192 and 512 px icons in `any` and `maskable` purposes, a 180 px touch icon and a favicon. Visits uses the teal primary and Tally the amber primary. The generated PNGs are kept in the repository. Proof: run the script and check the files.
    - _Requirements: 17.2, 23.1_
  - [ ] 23.3 Delegate `release-finish` task 2.1: Playwright config and the two-device browser test
    - Agent `ui-builder`. Scope `e2e/**` and `playwright.config.ts`. Extend the minimal config from 15.1. For each app, use two isolated browser contexts on a served build: pair them by the pairing link, add a patient (Visits) or an entry (Tally) in context A, run Ask in context B and Answer in context A through the Text tab, expect the record in B, repeat the other way, and expect equal lists. `bun run e2e` starts the preview servers on ports 5181 and 5182 and stops them afterwards.
    - Beyond the Component_Spec (Open item 19): the test fails on any console error, fails on any network request to an origin other than the one serving the app, and checks that the context holds no cookies.
    - Proof: the Builder runs `bun run e2e`. Set the property-test status of 2.1.
    - _Requirements: 17.3, 17.4, 19.4, 20.3, 20.4, 20.5, 23.2_
  - [ ] 23.4 Delegate `release-finish` task 1.3: offline check for every route
    - Agent `ui-builder`. Scope `e2e/**`. After the first full load the context goes offline. The heading of every route must render with no console error, and the spec asserts that the service worker is registered. Proof: the Builder runs `bun run e2e`. Set the property-test status of 1.3.
    - _Requirements: 17.5, 17.11, 19.10, 23.2_
  - [ ] 23.5 Delegate `release-finish` task 2.2: accessibility-tree checks
    - Agent `ui-builder`. Scope `e2e/**` and `apps/**`. Every form control has a visible label and every icon-only button has an accessible name, checked through the accessibility tree. Proof: the Builder runs `bun run e2e`.
    - _Requirements: 17.8, 21.3, 23.1_
  - [ ] 23.6 Delegate `release-finish` task 3.1: the Contrast_Test, cut-line item 4
    - Agent `ui-builder`. Scope `apps/**`. The test reads the token blocks from each app's `layout.css`, converts OKLCH to sRGB and requires 4.5 to 1 for text and 3 to 1 for borders and focus rings, in light and dark for both apps. Fix tokens until it passes. The dark-mode part is dropped only under the cut line (Requirement 7.3). Proof: `bun test apps`. Set the property-test status of 3.1.
    - _Requirements: 17.6, 21.4, 7.3, 23.2_
  - [ ] 23.7 Delegate `release-finish` task 3.2: size report
    - Agent `ui-builder`. Scope `scripts/sizes.ts`. The script reads each app's `build/` and prints gzip sizes against the budgets: first-load JavaScript per route at 200 KB gzip or less excluding lazy chunks, and a precache of 1.5 MB or less per app. The Builder runs it and records first-load JavaScript, lazy chunk sizes and the precache total of each app in the Evidence_File, and lists each miss with its reason.
    - _Requirements: 17.9, 21.9, 23.1_
  - [ ] 23.8 Run the Gate M7 checks yourself
    - Run each check in this session: `bun run verify` (the full pipeline) passes including the e2e step; the Playwright run shows the service worker registered on the served build; after `bun run e2e` ends, ports 5181 and 5182 are free; both apps have `static/_redirects` with `/*  /index.html  200`, a manifest and the icons; the build id on About differs between two builds; the sizes and any misses with reasons are in the Evidence_File; the Contrast_Test and the accessibility checks pass; `bun scripts/check-repo.ts` passes; `.kiro/unfreeze` is absent.
    - Also confirm each app calls `navigator.storage.persist()` after the first successful save, shows the result on About and offers install help in Settings.
    - _Requirements: 17.1, 17.2, 17.4, 17.6, 17.7, 17.8, 17.9, 17.11, 5.5, 4.7, 29.11_
  - [ ] 23.9 Delegate the Gate M7 review to `reviewer`
    - Ask `reviewer` to list each requirement of `release-finish` tasks 1 to 3 and Requirement 17, plus Requirements 20.3 to 20.5 and 21.1 to 21.10, and say whether a test, run or screen proves it. The Builder appends the table to the Evidence_File and fixes any failing row, then runs 23.8 again.
    - _Requirements: 4.9_
  - [ ] 23.10 Close Gate M7
    - Append the milestone summary to the Evidence_File: features that helped, real counterexamples, hook firings seen, which agent worked on M7, tasks completed and retried. Mark Gate M7 passed.
    - Write `feat: PWA, icons, contrast and e2e` as the suggested commit message.
    - _Requirements: 17.12, 3.2, 4.6, 4.7, 23.3, 23.5_

- [ ] 24. Checkpoint - Gate M7 hand-off, commit (H7), non-blocking
  - Write `HUMAN NEEDED: commit and push Gate M7 (checklist H7)` in the Progress_File with the commands `git add -A`, `git commit -m "feat: PWA, icons, contrast and e2e"` and `git push`, and ask the Owner to confirm when done. Check what needs no Owner: `.kiro/unfreeze` is absent.
  - Do not commit or push. Do not wait: continue to M8. Keep the message under `Pending commits:` until the Owner confirms.
  - _Requirements: 24.7, 3.1, 3.5, 5.5_

- [ ] 25. M8 documents, repository checks, final report and code freeze (Builder, spec `release-finish` tasks 4 and 5)
  - [ ] 25.1 Write the Third_Party_File script and generate `THIRD_PARTY.md`
    - The Builder writes `scripts/third-party.ts`, which builds `THIRD_PARTY.md` from the `package.json` files. It lists every runtime dependency with its licence. It also discloses the starter template (SvelteKit's minimal template through `sv`) and the copied component sources (shadcn-svelte components). It has a check mode that `scripts/check-repo.ts` uses to compare the committed file with what the script would generate.
    - SvelteKit scaffolds keep shipped libraries under `devDependencies`. List those that reach the built bundle as runtime dependencies and record the rule under Decisions.
    - _Requirements: 18.5, 28.6_
  - [ ] 25.2 Write the README
    - Follow the Plan's README outline in this order: title; one-sentence description; screenshot strip and links to the live Apps and the Video; "Why" in five lines with each number linked to its original source; "How it works" with one diagram; a table of the three Transports with the budget of each and the measured scan rates; "Two apps, one skeleton"; "Honest limits" and non-goals; "Run it" (`bun install`, `bun run dev:visits`, `bun run dev:tally`, `bun run verify`, and the `adb reverse tcp:5181 tcp:5181` note for phone testing); "Build with Kiro" linking `.kiro/` and `docs/kiro-write-up.md`; licence and third-party notices.
    - Use only numbers that appear in the Evidence_File. Before writing, append the five "Why" numbers and their source links from section 3 of `plan/research.md` to the Evidence_File as sourced facts, marked as taken from the Plan and not measured in this build. Mark every device measurement not yet taken as "to be measured": the scan rates, the cold start (Open item 15) and the SMS result from the installed PWA. The screenshot strip and the Video link read "to be added" until task 30. Use the Netlify URLs the Owner gave in task 10, or say they are still to be added. State that Visits uses demo data only and is not a medical device.
    - _Requirements: 18.1, 18.2, 18.3, 22.1, 21.11_
  - [ ] 25.3 Write the Write_Up
    - First append what Requirement 23 still needs to the Evidence_File: for each of the four hooks how many times it fired with one real log line (or that it never fired), the steering file that changed the Builder's behaviour most and the mistake it prevented, one spec change made during the build and why if there was one, the total tasks completed and how many needed a retry, and the number of properties passing. Record only what was observed.
    - Write `docs/kiro-write-up.md` from the Evidence_File, following the Plan's skeleton in `plan/kiro-usage.md` and aiming for the length it gives. Open with an account of how each folder in `.kiro/specs` was produced (Open item 12): the six Component_Specs were written in the planning phase outside Kiro and copied in at M0, and this umbrella spec was created through Kiro's spec workflow. Never claim Kiro generated the Component_Specs.
    - Cover the eight items the contest asks for (IDE, CLI, Web and Crew use; custom agents; hooks; specs; steering; MCP; property-based tests; Powers) and give each one specific moment from the build, or say the feature was not used. Name the IDE for the build, the CLI only if the CLI soak ran or a Sub_Agent was routed through it, and say Web and Crew were not used. Note that Kiro documents property-based testing for Python (Hypothesis) and that this project used TypeScript with fast-check. Describe each hook as its definition and script are written, including the matcher fix, and say so for any hook that never fired. If the Soak_Script or the CLI soak was dropped, say that. Name the Builder's model and the Sub_Agents' model exactly as the Evidence_File records them, and claim Haiku for a Sub_Agent only where the Evidence_File shows Kiro confirmed it. Otherwise say the Sub_Agent was configured for Haiku and Kiro did not confirm the model. Claim no score, no prize and no "first".
    - _Requirements: 18.4, 22.1, 22.2, 22.3, 22.4, 22.5, 22.6, 22.7, 22.8, 22.9, 22.10, 22.11, 7.6, 23.4, 23.5, 23.6, 29.16, 29.17_
  - [ ] 25.4 Write `docs/svelte-idb-notes.md` if it is needed
    - Only if `svelte-idb` caused a problem or the raw IndexedDB fallback was used (see 15.1), write `docs/svelte-idb-notes.md` recording the problem, and name the change in the final report. Otherwise record in the Evidence_File that no notes were needed.
    - _Requirements: 18.6, 13.4_
  - [ ] 25.5 Run the repository checks
    - Run `bun scripts/check-repo.ts` and confirm all of it passes, including that `THIRD_PARTY.md` matches the generator. Confirm the `LICENSE` is MIT with the right holder and year and that `.gitignore` has no rule that matches `.kiro`. Fix any failure.
    - _Requirements: 18.7, 28.2, 28.3, 28.4, 28.5, 28.6, 6.2, 6.3, 6.6, 7.2_
  - [ ] 25.6 Run the Gate M8 checks yourself
    - Run each check in this session: a final full `bun run verify` passes; `bun scripts/check-repo.ts` passes; `.gitignore` has no rule that matches `.kiro`; `.kiro/unfreeze` is absent; `bun scripts/check-wire-frozen.ts` passes. Record the commands and results in the Evidence_File.
    - _Requirements: 18.7, 5.5, 4.7, 4.8, 29.11_
  - [ ] 25.7 Delegate the Gate M8 review to `reviewer`
    - Ask `reviewer` to check the README and the Write_Up against the Evidence_File: list every number, hook firing, failing property, tool run and Kiro claim in them, say which Evidence_File entry backs it, and name each claim with none. Also ask it to check Requirements 18, 22 and 28. The Builder appends the table to the Evidence_File, removes or fixes every unbacked claim, and runs 25.6 again.
    - _Requirements: 4.9, 22.1, 22.2, 28.8_
  - [ ] 25.8 Write the final report and close Gate M8
    - Write the final report in the Progress_File: what was built, what was cut (including every Cut_Line item dropped and any svelte-idb fallback), which Unknown_Items are still open (J5 and J6), and the exact commands and steps the Owner needs next, in order. Append the milestone summary to the Evidence_File and mark Gate M8 passed.
    - Write `docs: README and Kiro write-up` as the suggested commit message. Treat the code as frozen from here on. Tick `release-finish` 4.1 to 4.4, 5.1 and 5.2.
    - _Requirements: 18.8, 18.9, 7.4, 3.2, 4.6, 4.7, 23.3_

- [ ] 26. Checkpoint - Gate M8 hand-off, commit, push and redeploy (H7), blocking
  - Write `HUMAN NEEDED: commit and push Gate M8, wait for both Netlify sites to redeploy, then run the device Journey (checklists H7, H8)` in the Progress_File with the commands `git add -A`, `git commit -m "docs: README and Kiro write-up"` and `git push`. Ask the Owner to confirm the push and both redeploys, and to give the two Netlify URLs if the Builder does not have them. Record the confirmation and the URLs in the Evidence_File.
  - Check what needs no Owner: run `bun scripts/check-repo.ts` again and confirm the final report in the Progress_File is complete.
  - Do not commit, push or deploy. Stop and wait. The code is frozen. Change it only to fix a failure the Owner records or reports.
  - _Requirements: 24.7, 25.1, 18.8, 18.9, 3.1, 3.5_

- [ ] 27. Checkpoint - Run the device Journey (H8), blocking
  - Write `HUMAN NEEDED: run the device Journey on Devices A, B and C (checklist H8)` in the Progress_File. Tell the Owner: use the deployed HTTPS URLs and not localhost; clear site data on all three devices first; stay within 2 hours; fill the Result and Evidence cell of every step in the Journey table of `plan/journey.md`; write each failure in the Evidence_File or tell the Builder. Open item 2: that table defines J1 to J10 while the checklist says J1 to J8, so ask which the Owner will run and record the answer. This plan assumes all ten.
  - Say exactly what to record. J5: which of Open Messages, Share and Copy work end to end from the installed PWA and from the browser tab, and the SMS part count; the step passes when at least one option works. J6: scan the `qr` loop at 8 fps, then `qr-small`, then `qr-large` where that profile exists, three runs each with 600 bytes of data or more, noting seconds to complete and parts caught per second. J8: a change from a clock 12 hours ahead is accepted, a change from a clock 3 days ahead is rejected with a message that names the device, and automatic time is restored afterwards. Optional: the cold start to interactive on Device B on the second visit, against the 3 second budget (Open item 15). Otherwise the README keeps "to be measured".
  - The Builder cannot run any Journey step and must not mark any step passed. Ask the Owner to tell the Builder when the table is filled in.
  - _Requirements: 25.1, 25.2, 25.3, 25.4, 25.5, 25.10, 19.1, 19.2, 19.3, 19.5, 19.7, 19.8, 19.9, 21.11_

- [ ] 28. Checkpoint - Journey results recorded and failures fixed, blocking
  - Wait for the Owner's results. Append each step's result to the Evidence_File, including the working SMS options from J5 and the J6 table. Put the measured J6 values in the README scan-rate table before the Owner submits, and the J5 outcome in the README's honest limits and the Write_Up. Keep every figure still unmeasured marked "to be measured".
  - For each failure the Owner reports, delegate the fix to the owning Sub_Agent (`sync-engineer` for core, transport and garage; `ui-builder` for kit, apps, Lab and PWA). Re-verify it yourself with a full `bun run verify`, `bun scripts/check-repo.ts` and the checks the fix touches. Write a suggested commit message for the fix and ask the Owner to commit, push, wait for the redeploy and re-run that step. Repeat until the Owner reports the step passes. Change code for no other reason.
  - _Requirements: 25.6, 25.7, 25.8, 25.9, 18.9, 22.1, 29.10, 29.11_

- [ ] 29. Checkpoint - Best Startup Project values and the GitHub About box (H9, H10), blocking
  - Write `HUMAN NEEDED: Best Startup Project values and GitHub About box (checklists H9, H10)` in the Progress_File. H9, only if the Owner claims Best Startup Project: the LinkedIn URL, the company site `systems.svelte-apps.me`, and confirmation that the Owner is the founder and that Ossuary is a project of SvelteCore Systems Ltd. If the Owner cannot confirm that, the bonus is left out (Open item 18). The Builder never makes this claim for the Owner.
  - H10: on the repository page set the About box to the description "Local-first app skeleton that syncs over QR, file or SMS, with no server. Two apps: Visits and Tally.", the Visits URL as the website, the topics `kiroween local-first pwa sveltekit offline-first sync`, and check that the MIT licence shows. Check what needs no Owner: `bun scripts/check-repo.ts` confirms the `LICENSE` is MIT with the right holder and year.
  - _Requirements: 26.11, 26.12, 26.13, 28.2_

- [ ] 30. Checkpoint - Screenshots and Video (H11), blocking
  - Write `HUMAN NEEDED: screenshots and Video (checklist H11)` in the Progress_File. Tell the Owner: eight screenshots at 1080 px wide from the deployed Apps with demo data, in the light theme except one in dark (Visits home, patient detail, new visit with the MUAC band, Sync with the part grid, Tally today, a customer with a balance, Lab converged, About). The Video is public on YouTube, under 3 minutes, shows the Apps on the devices they were built for, and has no music unless it is licensed. It follows the Plan's script in order: two phones in airplane mode; a visit on Device A; Device C scanning the request code while the response loop fills the part grid; the same update as text messages; Tally on two phones with matching balances; the Lab converging with drop, duplicate and reorder raised; the `.kiro` folder with a hook firing, a garage MCP run and a property test; a closing card with the repository URL.
  - Every number on screen must be true. Anything the Video shows must come from a real run in the Evidence_File: show a real counterexample if the Evidence_File holds one, otherwise a passing property run and no staged failure. If the Open Messages link does not work from the installed PWA, use Copy and paste for the text-message segment and say so.
  - Check what needs no Owner: write a facts sheet from the Evidence_File that lists only real material (counterexamples, hook firings with their log lines, the garage scenario and result, property run counts, sizes, Journey results) and marks anything missing as "none, do not show". When the Owner supplies the image files and the Video URL, add the screenshot strip and the Video link to the README and run `bun scripts/check-repo.ts`.
  - _Requirements: 26.1, 26.2, 26.3, 26.4, 26.5, 26.6, 26.7, 18.1, 22.1_

- [ ] 31. Checkpoint - Blog_Post and Social_Post (H12), blocking
  - Write `HUMAN NEEDED: publish the Blog_Post and the Social_Post (checklist H12)` in the Progress_File. Tell the Owner: the Blog_Post is about 500 words on a third-party site such as dev.to or Hashnode, published before the deadline. It opens with a line saying it was written for the Kiroween 2026 hackathon and covers the problem in two numbers, the three Transports with the real scan table from J6, why records are append-only, and how Kiro helped and where it did not. If the Evidence_File holds a failed property it describes one such failure and what it taught. It ends with the repository link. The Social_Post starts with `#KiroweenHackathon26`, names the Owner's favourite thing about Kiro and how Kiro changed the build, carries a screenshot or short clip, and is published in the submission period.
  - The Builder may offer drafts built only from the Evidence_File and the filled Journey rows. It checks any text the Owner pastes into chat for numbers with no matching entry and for any claim of a score, a prize or being first. It does not publish anything.
  - _Requirements: 26.8, 26.9, 26.10, 22.1, 22.9_

- [ ] 32. Checkpoint - Devpost submission (H13), blocking
  - Write `HUMAN NEEDED: submit on Devpost before Fri 4 Dec 2026 at 23:00 WAT (14:00 PT) (checklist H13)` in the Progress_File with the form fields: project name Ossuary; tagline "A local-first app skeleton that syncs by QR code, file or SMS, with no server."; category Skeleton Crew; the bonus categories the Owner claims (Best Startup Project only when the conditions in task 29 are met, plus Bonus Blog and Social Blitz); both App URLs with a note that no login is needed; the repository URL `https://github.com/Michael-Obele/ossuary`; the Video URL; the testing instructions "Try it in two minutes"; and `docs/kiro-write-up.md` pasted in full. The description text is the Plan's submission copy edited only to insert real numbers.
  - Check what needs no Owner: the Write_Up is final and every claim in it has a matching Evidence_File entry (run `reviewer` on it again if the Journey changed anything), `bun scripts/check-repo.ts` passes, and the copy the Owner will paste has no `{fill}` placeholder left. Do not submit anything and do not enter credentials.
  - _Requirements: 27.1, 27.2, 26.14, 22.1, 3.5_

- [ ] 33. Checkpoint - Final private-window check (H14), blocking
  - Write `HUMAN NEEDED: when Devpost shows "Submitted", open the repository, both live URLs and the Video in a private browser window (checklist H14)` in the Progress_File. Tell the Owner to confirm that each opens and that `/.kiro` shows at the repository root.
  - Check what needs no Owner: run `bun scripts/check-repo.ts`; `git ls-files .kiro` lists the committed steering, hooks, agents, specs, settings, Progress_File and Evidence_File; `git check-ignore .kiro/progress.md` prints nothing; `git log --format=%cI` shows no commit before the start of the submission period; `apps/visits` and `apps/tally` both exist; `.kiro/unfreeze` is absent. Record the Owner's confirmation and these results in the Evidence_File and the Progress_File. This ends the run.
  - _Requirements: 27.3, 28.1, 28.3, 28.4, 28.5, 28.7, 28.8, 5.5_

## Notes

- No task is marked optional. The tests here are Gate evidence, and the cut-line items (soak, `qr-large`, Lab sliders, dark-mode contrast) are built by default. The cut line and the conditional branches (CLI soak, the raw IndexedDB fallback, the PWA plugin fallback, the CLI route for a Sub_Agent) are written into the task text of the tasks they affect.
- Component_Spec tasks are delegated by id and ticked in their own `tasks.md` after the Builder has re-checked them. Component_Spec Gate groups (`sync-core` 7, `transport-and-kit` T8 and K10, `visits-app` 6, `tally-app` 6, `garage-and-lab` 7) are replaced by the Gate tasks in this file and are run by the Builder, not delegated.
- Script names that the design does not give (`scripts/copy-specs.ts`, `scripts/check-repo.ts`, and the test file names) are the Builder's suggestions. If the Builder chooses a different name, it records the choice under Decisions.
- The graph below runs one task per wave on purpose. Every task rewrites the Progress_File, and milestones are strictly ordered (Requirement 1.3), so nothing can safely run in parallel.
- Open items this plan depends on, and how it reads them: 1 (this spec stays in `.kiro/specs`, tasks 1.1 and 6.2); 2 (the Journey runs J1 to J10 unless the Owner narrows it, task 27); 3 (unit tests run `bun test packages tools scripts apps`, task 7.3); 4 (the cut line follows the Owner's statement and `qr-large` is hidden and not unfrozen, Rules); 5 (`/lab` is a placeholder at the M4 and M5 Gates, tasks 17.5 and 19.5); 6 (the M2 commit subject is shortened to 50 characters, task 13.8); 7 (only `qr` has a QR version limit, task 13.6); 8 (the Stop_Hook runs `--fast`, task 2.3); 9 (Chrome's "Install" is not checked at H5, task 10); 12 (how each spec was produced, task 25.3); 15 (cold start is "to be measured" unless the Owner times it, tasks 25.2 and 27); 17 (the licence holder is applied as written, task 6.7); 18 (Best Startup Project, the Netlify plan limit and the About text stay with the Owner, tasks 10 and 29); 16 (the start prompt, see "Before the run starts"); 20 to 25 (the model rules and their evidence, tasks 1.2, 2.4, 3, 7.1, 11.2 and 25.3). Items 10, 11 and 13 need no task, and no task builds the soft limit of 8 devices (item 14).
- After M8 the Builder runs no autonomous work. Tasks 26 to 33 are the Owner's steps, written as hand-off checkpoints, and the Builder only prepares, checks and records.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["1.2"] },
    { "id": 2, "tasks": ["2.1"] },
    { "id": 3, "tasks": ["2.2"] },
    { "id": 4, "tasks": ["2.3"] },
    { "id": 5, "tasks": ["2.4"] },
    { "id": 6, "tasks": ["3.1"] },
    { "id": 7, "tasks": ["3.2"] },
    { "id": 8, "tasks": ["3.3"] },
    { "id": 9, "tasks": ["3.4"] },
    { "id": 10, "tasks": ["4.1"] },
    { "id": 11, "tasks": ["4.2"] },
    { "id": 12, "tasks": ["5.1"] },
    { "id": 13, "tasks": ["5.2"] },
    { "id": 14, "tasks": ["5.3"] },
    { "id": 15, "tasks": ["5.4"] },
    { "id": 16, "tasks": ["6.1"] },
    { "id": 17, "tasks": ["6.2"] },
    { "id": 18, "tasks": ["6.3"] },
    { "id": 19, "tasks": ["6.4"] },
    { "id": 20, "tasks": ["6.5"] },
    { "id": 21, "tasks": ["6.6"] },
    { "id": 22, "tasks": ["6.7"] },
    { "id": 23, "tasks": ["7.1"] },
    { "id": 24, "tasks": ["7.2"] },
    { "id": 25, "tasks": ["7.3"] },
    { "id": 26, "tasks": ["7.4"] },
    { "id": 27, "tasks": ["7.5"] },
    { "id": 28, "tasks": ["7.6"] },
    { "id": 29, "tasks": ["8.1"] },
    { "id": 30, "tasks": ["8.2"] },
    { "id": 31, "tasks": ["8.3"] },
    { "id": 32, "tasks": ["9.1"] },
    { "id": 33, "tasks": ["9.2"] },
    { "id": 34, "tasks": ["9.3"] },
    { "id": 35, "tasks": ["10"] },
    { "id": 36, "tasks": ["11.1"] },
    { "id": 37, "tasks": ["11.2"] },
    { "id": 38, "tasks": ["11.3"] },
    { "id": 39, "tasks": ["11.4"] },
    { "id": 40, "tasks": ["11.5"] },
    { "id": 41, "tasks": ["11.6"] },
    { "id": 42, "tasks": ["11.7"] },
    { "id": 43, "tasks": ["11.8"] },
    { "id": 44, "tasks": ["11.9"] },
    { "id": 45, "tasks": ["11.10"] },
    { "id": 46, "tasks": ["11.11"] },
    { "id": 47, "tasks": ["11.12"] },
    { "id": 48, "tasks": ["11.13"] },
    { "id": 49, "tasks": ["12"] },
    { "id": 50, "tasks": ["13.1"] },
    { "id": 51, "tasks": ["13.2"] },
    { "id": 52, "tasks": ["13.3"] },
    { "id": 53, "tasks": ["13.4"] },
    { "id": 54, "tasks": ["13.5"] },
    { "id": 55, "tasks": ["13.6"] },
    { "id": 56, "tasks": ["13.7"] },
    { "id": 57, "tasks": ["13.8"] },
    { "id": 58, "tasks": ["14"] },
    { "id": 59, "tasks": ["15.1"] },
    { "id": 60, "tasks": ["15.2"] },
    { "id": 61, "tasks": ["15.3"] },
    { "id": 62, "tasks": ["15.4"] },
    { "id": 63, "tasks": ["15.5"] },
    { "id": 64, "tasks": ["15.6"] },
    { "id": 65, "tasks": ["15.7"] },
    { "id": 66, "tasks": ["15.8"] },
    { "id": 67, "tasks": ["15.9"] },
    { "id": 68, "tasks": ["16"] },
    { "id": 69, "tasks": ["17.1"] },
    { "id": 70, "tasks": ["17.2"] },
    { "id": 71, "tasks": ["17.3"] },
    { "id": 72, "tasks": ["17.4"] },
    { "id": 73, "tasks": ["17.5"] },
    { "id": 74, "tasks": ["17.6"] },
    { "id": 75, "tasks": ["17.7"] },
    { "id": 76, "tasks": ["17.8"] },
    { "id": 77, "tasks": ["18"] },
    { "id": 78, "tasks": ["19.1"] },
    { "id": 79, "tasks": ["19.2"] },
    { "id": 80, "tasks": ["19.3"] },
    { "id": 81, "tasks": ["19.4"] },
    { "id": 82, "tasks": ["19.5"] },
    { "id": 83, "tasks": ["19.6"] },
    { "id": 84, "tasks": ["19.7"] },
    { "id": 85, "tasks": ["19.8"] },
    { "id": 86, "tasks": ["20"] },
    { "id": 87, "tasks": ["21.1"] },
    { "id": 88, "tasks": ["21.2"] },
    { "id": 89, "tasks": ["21.3"] },
    { "id": 90, "tasks": ["21.4"] },
    { "id": 91, "tasks": ["21.5"] },
    { "id": 92, "tasks": ["21.6"] },
    { "id": 93, "tasks": ["21.7"] },
    { "id": 94, "tasks": ["21.8"] },
    { "id": 95, "tasks": ["21.9"] },
    { "id": 96, "tasks": ["21.10"] },
    { "id": 97, "tasks": ["21.11"] },
    { "id": 98, "tasks": ["21.12"] },
    { "id": 99, "tasks": ["21.13"] },
    { "id": 100, "tasks": ["22"] },
    { "id": 101, "tasks": ["23.1"] },
    { "id": 102, "tasks": ["23.2"] },
    { "id": 103, "tasks": ["23.3"] },
    { "id": 104, "tasks": ["23.4"] },
    { "id": 105, "tasks": ["23.5"] },
    { "id": 106, "tasks": ["23.6"] },
    { "id": 107, "tasks": ["23.7"] },
    { "id": 108, "tasks": ["23.8"] },
    { "id": 109, "tasks": ["23.9"] },
    { "id": 110, "tasks": ["23.10"] },
    { "id": 111, "tasks": ["24"] },
    { "id": 112, "tasks": ["25.1"] },
    { "id": 113, "tasks": ["25.2"] },
    { "id": 114, "tasks": ["25.3"] },
    { "id": 115, "tasks": ["25.4"] },
    { "id": 116, "tasks": ["25.5"] },
    { "id": 117, "tasks": ["25.6"] },
    { "id": 118, "tasks": ["25.7"] },
    { "id": 119, "tasks": ["25.8"] },
    { "id": 120, "tasks": ["26"] },
    { "id": 121, "tasks": ["27"] },
    { "id": 122, "tasks": ["28"] },
    { "id": 123, "tasks": ["29"] },
    { "id": 124, "tasks": ["30"] },
    { "id": 125, "tasks": ["31"] },
    { "id": 126, "tasks": ["32"] },
    { "id": 127, "tasks": ["33"] }
  ]
}
```
