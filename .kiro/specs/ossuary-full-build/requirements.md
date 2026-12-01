# Requirements Document

## Introduction

Ossuary is a local-first app skeleton for places where the internet comes and goes. Phones share their records as encrypted packets carried by an animated QR code, a file, or SMS text. There is no server and no account. Two apps show that the skeleton is reusable: Visits, a community health worker's visit log (demo data only, not a medical device), and Tally, a market trader's ledger (money in integer kobo). The project is an entry for Kiroween 2026 in the Skeleton Crew category.

This umbrella spec covers the whole path from the repository as it stands today to a submitted entry: the bootstrap (M0), the build (M1 to M8), the steps only the Owner can do, and the repository rules the contest checks. It states the end-to-end outcomes, the cross-cutting rules and the gate checks for every milestone. It points to the six Component_Specs for detailed behavior and does not copy their requirements.

**Starting state.** The workspace is a git repository. Its `origin` remote is `https://github.com/Michael-Obele/ossuary.git`, branch `main` has no commits, and `.gitignore` is in place: it ignores `plan/` and does not name `.kiro`. Bun 1.4.5 is installed. Nothing else exists yet apart from this spec: no `AGENTS.md`, no packages and no apps. Creating the repository and cloning it (steps H1 and H2 of the Plan's human checklist) are treated as satisfied, so the requirements begin at the bootstrap.

**Order of work.** Work is ordered by milestone and gate, not by calendar date. The Plan's own calendar has slipped and is not used. The only fixed date is the contest deadline: Fri 4 Dec 2026 at 23:00 WAT (14:00 PT).

**Who does what.** The Builder carries out M0 to M8 without asking questions. The Builder is the main agent. It runs on a Claude Sonnet or Claude Opus model and delegates implementation work to the Sub_Agents, which run on a Claude Haiku model, except in M0 and M8, which the Builder carries out itself (Requirement 29). The Owner does what only a person can do: starting the Builder in Kiro, committing and pushing at each gate, connecting Netlify, installing the Power, running the device Journey on three phones, recording the Video, publishing the posts and submitting on Devpost. Those steps appear below as hand-off and human-gate requirements. They are not Builder work.

**The Plan folder.** Git ignores `plan/`, so the public repository will not contain it. This spec therefore restates the names, versions, ports, budgets and gate wording a reader needs. Step-by-step commands stay in the Plan and are carried into the design and task documents that follow this one.

**Out of scope.** Native Android, iOS, accounts, key rotation, at-rest encryption, internationalisation, fountain codes, any server, and real patient or personal data. Also out of scope: a Kiro Crew bonus app, other contest categories, native SMS sending (SMS goes through the phone's Messages app), and Vite+ (Prettier and ESLint are used).

**How the requirements are grouped.**

- Requirements 1 to 7: how the build is run (scope and order, decisions, safety, progress and evidence, the frozen wire, stack and writing rules, scope limits and the cut line).
- Requirements 8 to 18: milestones M0 to M8, each with its gate.
- Requirements 19 to 21: what users and judges see in the finished apps.
- Requirements 22 and 23: honest claims and Kiro evidence.
- Requirements 24 to 28: Owner hand-offs, the device Journey, publication assets, the Devpost submission and the repository rules for submission.
- Requirement 29: which model runs the Builder and which model runs the Sub_Agents, and the records that back every claim about them. It was added after the first draft because of an Owner decision, which the Open Items record.

Where Plan files disagree, or where the Plan is silent, the point is listed under Open Items at the end instead of being decided here.

## Glossary

- **Owner**: Michael-Obele (Michael Obubelebra Amachree), the person who commits, pushes, deploys, tests on phones and submits.
- **Builder**: the main Kiro agent. It carries out milestones M0 to M8 with no person present, in Kiro IDE in Autopilot mode, on a Claude Sonnet model or a Claude Opus model that the Owner chooses at the start (Requirement 29). The Builder never runs on a Claude Haiku model.
- **Sub_Agents**: the custom agents `sync-engineer`, `ui-builder` and `reviewer`, plus any other custom agent that the Builder delegates work to. Each Sub_Agent runs on a Claude Haiku model that the `model` field in its front matter names (Requirement 29). The singular is Sub_Agent.
- **Judges**: the Kiroween 2026 reviewers. Stage One is pass or fail on theme and real Kiro use. Stage Two scores five equal criteria: Potential Impact, Technological Implementation, Design, Innovation and Presentation.
- **Health_Worker**: the person who uses Visits to record patients and visits.
- **Trader**: the person who uses Tally to record sales, credit and payments.
- **Plan**: the planning folder `plan/` on the Owner's machine. Git ignores it. It is the source of names, versions, ports, budgets and gate wording.
- **Umbrella_Spec**: this spec, `ossuary-full-build`.
- **Component_Specs**: the six existing specs `sync-core`, `transport-and-kit`, `visits-app`, `tally-app`, `garage-and-lab` and `release-finish`, copied from the Plan into `.kiro/specs` during M0.
- **Monorepo**: the Bun workspace repository `ossuary` at `https://github.com/Michael-Obele/ossuary`.
- **Core_Package**: `@ossuary/core` in `packages/core`, the sync engine (clock, ops, replica, envelope, codec, pairing).
- **Transport_Package**: `@ossuary/transport` in `packages/transport`, the QR, file and SMS formats.
- **Kit_Package**: `@ossuary/kit` in `packages/kit`, the Svelte 5 library of stores, scanner and screens that both apps share.
- **Garage_Server**: `@ossuary/garage` in `tools/garage`, an MCP server over stdio that lets an agent test the sync engine under bad networks.
- **Power**: the Kiro power `ossuary-garage` in `powers/ossuary-garage`.
- **Visits_App**: the SvelteKit static PWA in `apps/visits`, on port 5181.
- **Tally_App**: the SvelteKit static PWA in `apps/tally`, on port 5182.
- **Apps**: the Visits_App and the Tally_App together.
- **Lab_Page**: the `/lab` route in each app, which shows two simulated devices converging while packets misbehave.
- **Circle**: a group of devices that share one key and one data set. Each app install belongs to at most one Circle.
- **Replica**: the per-device store of ops and materialised fields inside the Core_Package.
- **Digest**: the SHA-256 of a Replica's canonical field entries. Two Replicas hold the same state exactly when their Digests are equal.
- **Sealed_Envelope**: one packet encrypted with AES-256-GCM under the Circle key, as defined in `docs/protocol.md` section 5. The plural is Sealed_Envelopes.
- **Transports**: the three ways to carry Sealed_Envelopes between phones: an animated QR code loop (QR transport), a `.ossuary` file (File transport) and text messages (SMS text transport).
- **Verify_Script**: `scripts/verify.ts`, run as `bun run verify`. The flag `--fast` skips the app builds and the end-to-end test.
- **Progress_File**: `.kiro/progress.md`, where the Builder records state, suggested commit messages, blockers and `HUMAN NEEDED:` lines.
- **Evidence_File**: `.kiro/evidence.md`, the append-only record of decisions, test failures, hook firings, sizes and measurements.
- **Gate**: the set of checks that must all run and pass in the current session before a milestone counts as done. Gates are named Gate M0 to Gate M8 and are listed in the milestone requirements.
- **Cut_Line**: the Plan's ordered list of items the Builder may drop when the build is behind (Requirement 7).
- **Save_Hook**: the hook `properties-on-save`, which runs the core and transport tests when their source is saved.
- **Freeze_Hook**: the hook `freeze-wire-constants`, which blocks edits to `packages/core/src/wire.ts`.
- **Stop_Hook**: the hook `green-before-stop`, which runs the fast verify when the Builder tries to stop.
- **Session_Hook**: the hook `resume-from-progress`, which prints the Progress_File when a session starts.
- **Reviewer_Agent**: the read-only Sub_Agent `reviewer`, which checks a finished milestone against its spec.
- **E2E_Test**: the Playwright test `e2e/two-devices.spec.ts`, which uses two browser contexts per app.
- **Contrast_Test**: the unit test in each app that reads the token blocks from `layout.css`, converts OKLCH to sRGB and checks contrast ratios.
- **Soak_Script**: `scripts/soak.ts`, a long random run of the core properties and simulated partitions.
- **Model_Smoke_Test**: the check that the Builder runs once at M0, after the custom agent files are copied into `.kiro/agents`, to find out which model each Sub_Agent runs on (Requirement 29).
- **README**: the root `README.md`.
- **Write_Up**: `docs/kiro-write-up.md`, the account of how Kiro was used.
- **Third_Party_File**: `THIRD_PARTY.md`, the list of runtime dependencies and their licences.
- **Threat_Model**: `docs/threat-model.md`, made from section 8 of `docs/protocol.md`.
- **Netlify_Sites**: the two Netlify sites `ossuary-visits` and `ossuary-tally`, each built from this repository.
- **Journey**: the continuous test session on three real devices, defined by the table in the Plan's `journey.md`. Device A is a Pixel 10 Pro XL (the field phone), Device B is a Redmi Note 10S (rooted, with a SIM and a weak camera) and Device C is a Redmi Pad SE (the supervisor tablet).
- **Unknown_Items**: the two facts the Plan marks UNKNOWN: whether an `sms:` link works from an installed PWA (Journey step J5) and how many QR frames the Redmi Note 10S camera catches (Journey step J6).
- **Submission_Pack**: the Devpost form fields, the GitHub About text, the screenshots, the Video, the Blog_Post and the Social_Post, prepared from the Plan's submission pack.
- **Devpost_Form**: the Kiroween 2026 submission form on Devpost.
- **About_Box**: the About box on the Monorepo's GitHub page, which holds the description, website, topics and licence.
- **Video**: the public YouTube video of the project running on devices.
- **Blog_Post**: the public post on a third-party site that tells how Ossuary was built.
- **Social_Post**: the public post that starts with `#KiroweenHackathon26`.

## Requirements

### Requirement 1: Scope, precedence and order of work

**User Story:** As the Owner, I want one spec that covers the path from the bare repository to a submitted entry, so that every milestone, gate and hand-off is stated and checked in one place.

#### Acceptance Criteria

1. THE Umbrella_Spec SHALL assign each milestone to the Component_Spec that owns the detailed behavior of that milestone: M1 to `sync-core`, M2 and M3 to `transport-and-kit`, M4 to `visits-app`, M5 to `tally-app`, M6 to `garage-and-lab`, and M7 and M8 to `release-finish`.
2. IF a requirement in the Umbrella_Spec and a requirement in a Component_Spec disagree on a detail inside that component's area, THEN THE Builder SHALL follow the Component_Spec and SHALL append the disagreement to the Evidence_File.
3. THE Builder SHALL work the milestones in the order M0, M1, M2, M3, M4, M5, M6, M7, M8, and SHALL begin a milestone only after the Gate of the previous milestone has passed.
4. WHEN M0 copies the Component_Specs into `.kiro/specs`, THE Builder SHALL leave the folder `.kiro/specs/ossuary-full-build` and every file in that folder unchanged.
5. WHEN Gate M0 passes, THE Monorepo SHALL hold seven folders under `.kiro/specs`: the six Component_Specs and `ossuary-full-build`.
6. WHEN M0 starts, THE Builder SHALL treat repository creation and clone as satisfied and SHALL run these starting-state checks before any other M0 step: `bun --version` prints 1.4.x, `git remote get-url origin` prints `https://github.com/Michael-Obele/ossuary.git`, `git log` reports no commits, and `.gitignore` lists `plan/` and has no line that names `.kiro`.
7. WHEN M0 has created the Evidence_File, THE Builder SHALL record the output of the starting-state checks in the Evidence_File.
8. IF a starting-state check fails, THEN THE Builder SHALL write a `HUMAN NEEDED:` line that names the failed check in the Progress_File, creating the Progress_File first when the Progress_File is absent.
9. THE Umbrella_Spec SHALL treat the contest deadline, Fri 4 Dec 2026 at 23:00 WAT (14:00 PT), as the only fixed date, and SHALL order every other step by milestone and Gate.

### Requirement 2: Decisions without asking

**User Story:** As the Owner, I want the Builder to decide and carry on instead of asking me, so that the build runs while I am away.

#### Acceptance Criteria

1. WHEN the Builder meets a choice that the Plan does not settle, THE Builder SHALL decide by this order of sources, strongest first: the spec being executed, `docs/protocol.md`, `docs/architecture.md`, `docs/data-model.md`, the Plan's decision log, then the standard practice of the stack, and SHALL append the decision to the "Decisions" section of the Evidence_File.
2. IF two sources disagree, THEN THE Builder SHALL follow the stronger source and SHALL write the disagreement in the Evidence_File.
3. IF a planned command fails, THEN THE Builder SHALL read the error, make the smallest fix, record the fix in the Evidence_File and continue, using the fallback written beside that step in the Plan where one exists.
4. IF a fact is marked UNKNOWN in the Plan, THEN THE Builder SHALL build the fallback and leave a visible note about that fact in the Evidence_File.
5. THE Builder SHALL record a fact, number, measurement or piece of evidence only after the Builder has observed that item, and SHALL describe a hook, test or tool as having run only when the Builder saw the run happen.
6. WHEN a task needs a person, THE Builder SHALL write a line that starts with `HUMAN NEEDED:` in the Progress_File saying what is needed and why, and SHALL continue with other work, stopping only when no other work can proceed.
7. THE Builder SHALL follow Requirement 29 for the model that runs the Builder, the model that runs each Sub_Agent, and the split of work between the Builder and the Sub_Agents.

### Requirement 3: Safety boundaries

**User Story:** As the Owner, I want hard limits on what the Builder can touch, so that nothing is committed, deployed or deleted without me.

#### Acceptance Criteria

1. THE Builder SHALL leave the git history unchanged, so that `git log` shows only commits the Owner made: the Builder runs no `git commit`, `git push`, `git reset`, `git clean` or forced git command.
2. WHEN a Gate passes, THE Builder SHALL write a suggested commit message into the Progress_File in Conventional Commits form, with a subject of 50 characters or fewer and no AI attribution.
3. THE Builder SHALL leave every file under `plan/` unmodified, and SHALL delete files only inside the Monorepo.
4. THE Builder SHALL start dev and preview servers only on port 5181 (Visits_App) or port 5182 (Tally_App), run the servers as background processes, and stop the servers when finished.
5. THE Builder SHALL hand every deploy, Netlify action, GitHub action, login and credential entry to the Owner.
6. THE Builder SHALL install tools only inside the Monorepo, leave git configuration unchanged, keep TypeScript at `^6.0.3`, and keep each download under 300 MB.
7. THE Builder SHALL keep `.kiro` and every path under `.kiro` out of `.gitignore`.
8. THE Monorepo SHALL hold demo data only and no real personal data.

### Requirement 4: Progress, evidence and gates

**User Story:** As the Owner, I want the state of the build and its facts written down as work proceeds, so that a fresh session resumes in place and every later claim has proof.

#### Acceptance Criteria

1. THE Progress_File SHALL hold the current milestone, the last finished task, the next task, the suggested commit message for the last Gate and any blockers, and THE Builder SHALL update the Progress_File after every task.
2. WHEN a session starts, THE Session_Hook SHALL print the Progress_File so that a fresh context resumes at the recorded task.
3. WHEN a task finishes, THE Builder SHALL tick the task's box in the `tasks.md` of the spec being executed and run the quick tests for the files the Builder touched.
4. IF the "Start task" button is missing for a hand-written `tasks.md`, THEN THE Builder SHALL run the task from chat with `#spec:<name> implement task <id>`.
5. THE Evidence_File SHALL grow by appending only, and SHALL hold a "Decisions" section, every property-test failure with the shrunk counterexample and the fix, every hook firing the Builder saw with a real log line, sizes from builds, scan rates, and anything surprising about Kiro.
6. WHEN a milestone finishes, THE Builder SHALL append to the Evidence_File which Kiro features helped, the real counterexamples found, the hook firings seen and the sizes from the builds.
7. WHEN every check listed for a Gate has run and passed in the current session, THE Builder SHALL mark the Gate as passed in the Progress_File and record the commands and results in the Evidence_File.
8. IF a check listed for a Gate has not run in the current session, THEN THE Builder SHALL leave the Gate unpassed.
9. WHEN a Gate passes, THE Builder SHALL run the Reviewer_Agent against the milestone's spec and append the reviewer's table of requirement, evidence and verdict to the Evidence_File.

### Requirement 5: Frozen wire constants and sync invariants

**User Story:** As the Owner, I want the wire format protected from accidental change, so that devices on different builds still read each other's packets.

#### Acceptance Criteria

1. WHILE `packages/core/src/wire.ts` exists and `.kiro/unfreeze` does not, THE Freeze_Hook SHALL block every write tool call that targets `wire.ts` with exit code 2 and append a "blocked edit" line to the Evidence_File.
2. WHEN a wire constant must change, THE Builder SHALL bump the protocol version, update `docs/protocol.md` in the same change, create `.kiro/unfreeze`, log the reason in the Evidence_File, make the edit and delete `.kiro/unfreeze`.
3. WHEN a change touches the wire or a record shape, THE Builder SHALL update the matching file in `docs/` in the same change.
4. THE Core_Package, THE Transport_Package and THE Garage_Server SHALL satisfy the four rules in the steering file `invariants.md`: applying ops is idempotent and order-free, only `Replica.apply` and `Replica.rebuild` write materialised fields, the wire is frozen, and external input never throws.
5. THE Monorepo SHALL hold no `.kiro/unfreeze` file at the moment any Gate is marked passed.

### Requirement 6: Stack and writing rules

**User Story:** As the Owner, I want one set of stack choices and writing rules applied everywhere, so that the repository is consistent and the documents read plainly.

#### Acceptance Criteria

1. THE Monorepo SHALL use Bun workspaces, TypeScript `^6.0.3` in strict mode, Svelte 5 runes, SvelteKit 3 as a static single-page app, Tailwind 4, Valibot for schemas, fast-check for properties, `bun test` for packages and tools, `svelte-check` for the Apps, and Playwright for the one end-to-end test.
2. THE Monorepo SHALL use Valibot for every schema, so that no `package.json` lists `zod`.
3. THE Apps and THE Kit_Package SHALL use runes and `onclick`-style event attributes in every Svelte component, so that `on:click` and `$:` appear nowhere in the source of the Apps and the Kit_Package.
4. THE Monorepo SHALL be formatted with Prettier and linted with ESLint (flat config written by `sv add`), and THE Builder SHALL run `bunx prettier --write` on each file the Builder touches.
5. THE Builder SHALL prefer Bun APIs such as `Bun.spawn` and `Bun.file` over the `node:` equivalents in scripts.
6. THE Monorepo SHALL use plain words in the docs, the README and every user-facing string, with no em dash and no en dash character in any of those texts, checked with `grep` over `docs`, `README.md`, `apps` and `packages/kit`.
7. THE Builder SHALL write code comments of one to three lines that explain why, and not what.

### Requirement 7: Scope limits and the cut line

**User Story:** As the Owner, I want clear limits on scope and a stated order for dropping work, so that a late build still ships the essentials.

#### Acceptance Criteria

1. IF a task would add native Android, iOS, accounts, key rotation, at-rest encryption, internationalisation, fountain codes, a server of any kind, or real personal data, THEN THE Builder SHALL skip that part and record the item as out of scope in the Evidence_File.
2. THE Apps SHALL be static single-page apps with server rendering off and no server routes, so that no `+server.ts` and no `+page.server.ts` file exists.
3. WHEN the Owner states, in the Progress_File or in chat, that the build is behind, THE Builder SHALL apply the Cut_Line by dropping items only in the order listed here, and only when every earlier item is already dropped: the Soak_Script and the soak test; the `qr-large` profile; the Lab sliders, replaced by three fixed presets; the Contrast_Test for dark mode.
4. WHEN the Builder drops an item, THE Builder SHALL record in the Evidence_File what was dropped and why, and the final report in the Progress_File SHALL list the dropped item.
5. THE Builder SHALL keep these items whatever the schedule: the core properties, the three Transports, both Apps, the contents of `.kiro`, and the README.
6. IF the Soak_Script or the Kiro CLI soak run was dropped, THEN THE Write_Up SHALL say that the run was dropped.

### Requirement 8: M0 Kiro workspace, documents and licence

**User Story:** As the Owner, I want the Kiro setup and the repository documents in place before any code, so that the rules, hooks and specs are active from the first task.

#### Acceptance Criteria

1. WHEN M0 runs, THE Builder SHALL create in `.kiro`: `steering` with the six steering files (`product.md`, `tech.md`, `structure.md`, `working-rules.md`, `invariants.md`, `svelte-kit-3.md`), `hooks`, `agents` with `sync-engineer`, `ui-builder` and `reviewer`, `specs` with the six Component_Specs, `settings/mcp.json` with the `garage` server disabled, `skills/offline-first-sync/SKILL.md`, `progress.md` and `evidence.md`, the last two each starting with one heading.
2. THE Monorepo SHALL hold in `.kiro/hooks` the hooks definition and the two scripts `freeze-wire.sh` and `green-before-stop.sh`, with both scripts executable.
3. THE Monorepo SHALL define four hooks in the hooks definition: the Save_Hook (runs the core and transport tests with `FC_NUM_RUNS=50` when a TypeScript source file in those packages is saved), the Freeze_Hook, the Stop_Hook and the Session_Hook.
4. WHEN the fast verify fails for the first or second time in a row as the Builder tries to stop, THE Stop_Hook SHALL block the stop and return the failure output.
5. WHEN the fast verify fails for the third time in a row, THE Stop_Hook SHALL append a "verify still failing at stop after 3 tries" line to the Evidence_File and allow the stop.
6. THE Power SHALL consist of `plugin.json`, `mcp.json` and `skills/offline-first-sync/SKILL.md` in `powers/ossuary-garage`, and `diff` SHALL report no difference between that skill and `.kiro/skills/offline-first-sync/SKILL.md`.
7. THE Monorepo SHALL hold the Plan's `AGENTS.md` at the repository root and the Plan's `.gitignore` content in `.gitignore`.
8. THE Monorepo SHALL hold `docs/protocol.md`, `docs/architecture.md`, `docs/data-model.md` and `docs/ux.md`, each made from the matching Plan file with the front matter and the "Back to README" lines removed, and the Threat_Model made from section 8 of `docs/protocol.md` with a one-paragraph introduction.
9. THE Monorepo SHALL hold an MIT `LICENSE` file that names Michael Obubelebra Amachree as holder and 2026 as the year.
10. IF a hook never fires in Kiro, THEN THE Builder SHALL record that in the Evidence_File and run `bun run verify` by hand, and SHALL leave the failure visible instead of imitating the hook.

### Requirement 9: M0 Workspace tooling and the verify command

**User Story:** As the Builder, I want a working workspace with one verify command, so that every later task is checked the same way.

#### Acceptance Criteria

1. THE Monorepo's root `package.json` SHALL set `name` to `ossuary`, `private` to true, `type` to `module` and `workspaces` to `packages/*`, `apps/*` and `tools/*`, and SHALL define the scripts `dev:visits`, `dev:tally`, `test`, `lint`, `check`, `verify`, `soak` and `e2e`, with no script that chains commands with `&&` after a `bun run`.
2. THE Monorepo SHALL hold at the repository root a flat ESLint config, a Prettier config, a `.prettierignore` and a `tsconfig.json` that cover `packages`, `tools`, `scripts` and `e2e`, with strict mode on, module `ESNext`, module resolution `bundler`, target `ES2023`, libs `ES2023`, `DOM` and `DOM.Iterable`, types `bun`, and `noEmit`.
3. THE Verify_Script SHALL run these steps in order: `prettier --check`, `eslint`, the type checks (`tsc --noEmit` for packages and tools, `svelte-check` for the Apps), the unit tests, both app builds, and the end-to-end test.
4. THE Verify_Script SHALL print a table of step, result and seconds, and SHALL report a step whose workspace has no files yet as `skip`.
5. IF any step fails, THEN THE Verify_Script SHALL exit with code 1.
6. WHERE the flag `--fast` is given, THE Verify_Script SHALL skip the app builds and the end-to-end test.
7. THE Verify_Script SHALL run the unit tests of `packages`, `tools`, `scripts` and `apps` (the derived rules, the demo generators and the Contrast_Test), and SHALL keep the Playwright spec files in `e2e` out of the unit-test run.
8. THE Monorepo SHALL declare these shared dependencies: at the root as dev dependencies `fast-check`, `jsqr`, `@playwright/test` and `sharp`; in the Core_Package `valibot`; in the Transport_Package `uqr`; in the Kit_Package `svelte-idb`, `barcode-detector` and `valibot`; in the Garage_Server `tmcp`, `@tmcp/adapter-valibot`, `@tmcp/transport-stdio` and `valibot`; in each App `@ossuary/core`, `@ossuary/transport` and `@ossuary/kit` as `workspace:*`, plus `@faker-js/faker`, `valibot` and `@vite-pwa/sveltekit`.
9. THE Core_Package, THE Transport_Package, THE Kit_Package and THE Garage_Server SHALL each have a `package.json` with `name`, `version` `0.1.0`, `type` `module`, `private` set to true, `exports` that point to `./src/index.ts` (the Kit_Package adds a `svelte` condition) and a `check` script, and an `src/index.ts` file.
10. WHEN `bun install` runs at the repository root, THE Monorepo SHALL finish with no error.

### Requirement 10: M0 App scaffolds, UI foundation, Netlify config and Gate M0

**User Story:** As the Owner, I want both apps scaffolded with the right stack and ready to deploy, so that the empty apps can go live as soon as the first push lands.

#### Acceptance Criteria

1. THE Builder SHALL scaffold `apps/visits` and `apps/tally` with `bunx sv@1.7.0 create` (template `minimal`, TypeScript, no add-ons, no install), then add `tailwindcss=plugins:none`, `prettier`, `eslint` and `sveltekit-adapter=adapter:static` with `bunx sv@1.7.0 add`, and SHALL name the packages `visits` and `tally`.
2. THE Visits_App SHALL serve dev and preview on port 5181 with `strictPort` set, so that a busy port fails instead of switching.
3. THE Tally_App SHALL serve dev and preview on port 5182 with `strictPort` set, so that a busy port fails instead of switching.
4. THE Apps SHALL follow SvelteKit 3: no `svelte.config.js`, the adapter set inside `vite.config.ts`, imports through `#lib` and not `$lib`, and a `tsconfig.json` that extends `$app/tsconfig`.
5. THE Builder SHALL set up shadcn-svelte in each App without running `shadcn-svelte init`: write `components.json` by hand, run `bun install`, add `button card input label textarea badge separator checkbox switch dialog sonner tabs progress` with `bunx shadcn-svelte@1.8.1 add ... -y -o --no-deps-install`, run `bun install` again, and write `src/lib/utils.ts` by hand so that the file exports `cn` and the helper types `WithoutChild`, `WithoutChildren`, `WithoutChildrenOrChild` and `WithElementRef`.
6. THE Builder SHALL put the token blocks from section 4 of `docs/ux.md` into each App's `src/routes/layout.css` with `@theme inline` mappings for every token the shadcn-svelte components use, plus an `@source` line that points at `packages/kit/src`.
7. THE Monorepo SHALL hold `apps/visits/netlify.toml` and `apps/tally/netlify.toml`, each with a `[build]` command of `bun run --filter <app> build` and a `publish` value of `apps/<app>/build`, and a `[build.environment]` block that sets `BUN_VERSION` to the output of `bun --version` (1.4.5 at the time of writing).
8. WHEN M0 work is complete, THE Builder SHALL confirm in the current session that `bun install` finishes with no error, that `bun run verify` prints the result table with no failed step, and that `bun run --filter visits build` and `bun run --filter tally build` both exit 0.
9. WHEN M0 work is complete, THE Builder SHALL confirm that `.kiro/specs` holds seven folders, that `.kiro/hooks` holds the hooks definition and the two scripts, that `git status` shows nothing under `plan/`, and that the Evidence_File holds a Model_Smoke_Test record for every Sub_Agent (Requirement 29).
10. WHEN Gate M0 passes, THE Builder SHALL write `chore: bootstrap monorepo and Kiro setup` into the Progress_File as the suggested commit message and SHALL continue to M1 without waiting for the Owner.

### Requirement 11: M1 Sync engine

**User Story:** As the Owner, I want the sync engine proven by property tests, so that the claim that phones end with the same data rests on checks and not on assertion.

#### Acceptance Criteria

1. THE Core_Package SHALL implement every requirement of the `sync-core` Component_Spec.
2. THE Core_Package SHALL carry `fast-check` tests for all fourteen properties in the `sync-core` design, in a property test file that names every Property number from 1 to 14.
3. THE Core_Package tests SHALL read the property run count from the environment variable `FC_NUM_RUNS`, with a default of 200 (the Save_Hook uses 50 and the Soak_Script uses 5000).
4. WHEN a property test fails, THE Builder SHALL append the shrunk counterexample and the fix to the Evidence_File.
5. WHEN M1 work is complete, THE Builder SHALL confirm that `bun test packages/core` passes at the default run count, that `bun run --filter @ossuary/core check` is clean, that the Evidence_File holds at least one entry, and that the Evidence_File holds the result of the attempted write to `wire.ts` by a Sub_Agent (Requirement 29).
6. WHEN Gate M1 passes, THE Builder SHALL write `feat(core): op log, clock, replica and envelope` into the Progress_File as the suggested commit message.

### Requirement 12: M2 Transports

**User Story:** As a health worker or a trader, I want packets that fit a QR code, a file or a text message, so that my records can travel by any of them.

#### Acceptance Criteria

1. THE Transport_Package SHALL implement tasks T1 to T8 of the `transport-and-kit` Component_Spec: the Base45 and base64url encodings, the profiles table, QR frames with the loop and the chunk tracker, the file container and the SMS text format.
2. THE Transport_Package tests SHALL include a test that renders a frame with `uqr`, rasterises the matrix to RGBA and decodes the image with `jsqr`.
3. THE Transport_Package SHALL render the largest possible `qr` frame at QR version 20 or lower at ECC M.
4. THE Builder SHALL record in the Evidence_File the QR version reached by the largest frame of `qr-small` and of `qr-large`.
5. THE Transport_Package SHALL produce SMS text that uses only characters from the GSM-7 basic set for every chunk up to the `sms` budget.
6. WHEN M2 work is complete, THE Builder SHALL confirm that `bun test packages/transport` passes and that the package type-checks.
7. WHEN Gate M2 passes, THE Builder SHALL write into the Progress_File a suggested commit message of the form `feat(transport): ...` with a subject of 50 characters or fewer.

### Requirement 13: M3 Kit

**User Story:** As a user, I want screens that pair two phones and sync them without a manual, so that I can share records in a few taps.

#### Acceptance Criteria

1. THE Kit_Package SHALL implement tasks K1 to K10 of the `transport-and-kit` Component_Spec: the `IdbStore`, the `Ossuary` store, the scanner, the QR loop and part grid, the pairing screens, the sync screen with the Camera, File and Text tabs, the sync summary and the shared status pieces.
2. THE Kit_Package SHALL provide an `IdbStore` that passes the same contract test suite as `MemoryStore`, with `MemoryStore` run in Bun and `IdbStore` run in the Playwright browser project.
3. THE Kit_Package components SHALL use theme tokens and plain Tailwind classes and import no shadcn-svelte component.
4. IF `svelte-idb` blocks the build for more than 30 minutes, THEN THE Builder SHALL write `IdbStore` on raw IndexedDB behind the same `StoragePort` interface, record the issue in `docs/svelte-idb-notes.md`, and name the change in the final report.
5. WHEN M3 work is complete, THE Builder SHALL confirm that `svelte-check` is clean in the Kit_Package and in both Apps, that a throwaway route in the Visits_App renders `PairScreen` and `SyncScreen`, that the route is then deleted, and that `bun run --filter visits build` passes.
6. WHEN Gate M3 passes, THE Builder SHALL record the size of the lazy scanner chunk in the Evidence_File and write `feat(kit): store, scanner and sync screens` into the Progress_File as the suggested commit message.

### Requirement 14: M4 Visits

**User Story:** As a health worker, I want a visit log that works offline, so that I can record visits and hand them to a supervisor.

#### Acceptance Criteria

1. THE Visits_App SHALL implement every requirement of the `visits-app` Component_Spec.
2. THE Visits_App SHALL provide every screen that section 2 of `docs/ux.md` lists for the Visits_App: `/`, `/patients/new`, `/patients/[id]`, `/visits/new?patient=`, `/sync`, `/circle`, `/join`, `/settings`, `/about` and `/lab`, where `/lab` may hold a placeholder until M6.
3. THE Visits_App SHALL show each of those screens in empty, error and filled states.
4. WHEN "Load demo data" is chosen, THE Visits_App SHALL finish loading the demo records in under 1 second.
5. WHEN M4 work is complete, THE Builder SHALL confirm that `bunx svelte-check` is clean in `apps/visits`, that Prettier and ESLint pass, that `bun test apps/visits` passes for the derived rules (MUAC band, temperature flag, follow-up filter, search, visit immutability and the demo generator), and that `bun run --filter visits build` passes.
6. WHEN Gate M4 passes, THE Builder SHALL record the bundle sizes in the Evidence_File and write `feat(visits): patients, visits and follow up` into the Progress_File as the suggested commit message.

### Requirement 15: M5 Tally

**User Story:** As a market trader, I want a ledger that works offline, so that I know who owes me and can hand the books to a helper.

#### Acceptance Criteria

1. THE Tally_App SHALL implement every requirement of the `tally-app` Component_Spec.
2. THE Tally_App SHALL provide every screen that section 2 of `docs/ux.md` lists for the Tally_App: `/`, `/customers`, `/customers/[id]`, `/entries/new`, `/sync`, `/circle`, `/join`, `/settings`, `/about` and `/lab`, where `/lab` may hold a placeholder until M6.
3. THE Tally_App SHALL show each of those screens in empty, error and filled states.
4. WHEN "Load demo data" is chosen, THE Tally_App SHALL finish loading the demo records in under 1 second.
5. WHEN M5 work is complete, THE Builder SHALL confirm that `bunx svelte-check` is clean in `apps/tally`, that Prettier and ESLint pass, that `bun test apps/tally` passes for the derived rules (integer money, amount owed, today totals, sync equality and the demo generator), and that `bun run --filter tally build` passes.
6. WHEN Gate M5 passes, THE Builder SHALL record the bundle sizes in the Evidence_File and write `feat(tally): entries, customers and balances` into the Progress_File as the suggested commit message.

### Requirement 16: M6 Lab, garage server, Power and soak

**User Story:** As the Owner, I want a way to watch and to test the sync engine under bad networks, so that I can show that phones still agree.

#### Acceptance Criteria

1. THE Core_Package SHALL hold a seedable `SimNetwork` and `SimCluster` that drop, repeat, reorder, partition and heal.
2. THE Garage_Server SHALL implement the `garage-and-lab` Component_Spec as an MCP server over stdio with exactly three tools, `cluster`, `chaos` and `sync`, each with an `action` enum.
3. WHEN a script starts the Garage_Server over stdio and pipes one JSON-RPC `tools/list` request, THE Garage_Server SHALL reply with the three tools within 2 seconds of the start.
4. WHEN the `tools/list` check passes, THE Builder SHALL set `"disabled": false` for `garage` in `.kiro/settings/mcp.json`.
5. WHEN the `garage` server is enabled, THE Builder SHALL run the scenario "partition, edit both sides, duplicate, heal, assert_converged" through the MCP connection from the Kiro chat and save the call and the result in the Evidence_File.
6. IF the MCP connection does not load in Kiro, THEN THE Builder SHALL record that in the Evidence_File, use the handler-level test as evidence, and describe that evidence as a handler test and not as a live call.
7. THE Lab_Page SHALL exist in both Apps with a near-black theme and monospace labels, and SHALL render `NetworkWeather` with the App's own collections and demo generator.
8. WHEN the drop slider is set to 40 percent and the link is restored, THE Lab_Page SHALL show both simulated devices in agreement in both Apps, checked in a browser run.
9. WHEN Gate M6 passes, THE Builder SHALL write `HUMAN NEEDED: install power (checklist H6)` in the Progress_File and continue with other work.
10. WHERE the Soak_Script has not been dropped under the Cut_Line, THE Soak_Script SHALL run the core properties at `FC_NUM_RUNS` 5000 with random partitions through `SimNetwork`, print a summary, and exit 1 with the shrunk counterexample on any failure.
11. WHERE the Soak_Script has not been dropped under the Cut_Line, THE Builder SHALL run the Soak_Script once and record the time and result in the Evidence_File.
12. WHERE the Soak_Script has not been dropped and the Kiro CLI is installed and logged in, THE Builder SHALL run the headless soak command from the `garage-and-lab` Component_Spec once and record the result in the Evidence_File.
13. IF the Kiro CLI is not installed or not logged in, THEN THE Builder SHALL write `HUMAN NEEDED: optional CLI soak` in the Progress_File and record in the Evidence_File that the CLI run was skipped.
14. WHEN Gate M6 passes, THE Builder SHALL write `feat(lab): network weather and garage MCP server` into the Progress_File as the suggested commit message.

### Requirement 17: M7 PWA, icons, quality checks and browser test

**User Story:** As the Owner, I want both apps installable, offline-ready and proven by a browser test, so that the finished entry works on a phone with no signal.

#### Acceptance Criteria

1. THE Apps SHALL be installable and work offline as the `release-finish` Component_Spec requires: a web manifest, a service worker with `registerType` set to `autoUpdate` that precaches the build and serves `index.html` for navigations, a `static/_redirects` file with `/*  /index.html  200`, and a build id on the About screen that changes on every build.
2. THE Builder SHALL create `scripts/make-icons.ts` to render, from one SVG per app with `sharp`, the 192 and 512 px icons (`any` and `maskable`), a 180 px touch icon and a favicon, using the teal primary for Visits and the amber primary for Tally.
3. THE E2E_Test SHALL, for each App, use two isolated browser contexts on a served build, pair the two contexts by the pairing link, add a patient (Visits) or an entry (Tally) in context A, run Ask in context B and Answer in context A through the Text tab, expect the record in context B, repeat in the other direction, and fail on any console error.
4. WHEN `bun run e2e` runs, THE Monorepo SHALL start the preview servers on ports 5181 and 5182 and stop the servers afterwards.
5. WHEN the E2E run switches a context offline after the first full load, THE Apps SHALL render the heading of every route with no console error.
6. THE Contrast_Test SHALL pass for every foreground and background token pair in light and dark at the thresholds in Requirement 21.
7. THE Apps SHALL call `navigator.storage.persist()` after the first successful save, show the result on the About screen, and offer install help in Settings.
8. THE Apps SHALL give every form control a visible label and every icon-only button an accessible name, and the Playwright run SHALL check both through the accessibility tree.
9. THE Builder SHALL record in the Evidence_File the first-load JavaScript (gzip), the lazy chunk sizes and the precache total of each App against the budgets in Requirement 21, and SHALL list each miss with the reason for the miss.
10. IF `@vite-pwa/sveltekit` 2.0.4 fails to build with SvelteKit 3.4.0, THEN THE Builder SHALL use SvelteKit's built-in `src/service-worker.ts` with the `$service-worker` module and a hand-written precache list, and SHALL record the change in `docs/` and in the Evidence_File.
11. WHEN M7 work is complete, THE Builder SHALL confirm that `bun run verify` passes including the end-to-end step, and that `bun run --filter visits preview --port 5181` serves the built app with the service worker registered, as shown by the Playwright run and not by eye.
12. WHEN Gate M7 passes, THE Builder SHALL write `feat: PWA, icons, contrast and e2e` into the Progress_File as the suggested commit message.

### Requirement 18: M8 Documents, final report and code freeze

**User Story:** As the Owner, I want the README, the write-up and the final report finished and honest, so that a judge can understand the project in a minute and I know exactly what is left for me.

#### Acceptance Criteria

1. THE README SHALL follow the Plan's README outline in this order: title, one-sentence description, screenshot strip and links to the live Apps and the Video; "Why" in five lines with each number linked to the original source of that number; "How it works" with one diagram; a table of the three Transports with the budget of each and the measured scan rates; "Two apps, one skeleton"; "Honest limits" and non-goals; "Run it" (`bun install`, `bun run dev:visits`, `bun run dev:tally`, `bun run verify`, and the `adb reverse tcp:5181 tcp:5181` note for phone testing); "Build with Kiro", linking `.kiro/` and `docs/kiro-write-up.md`; and the licence and third-party notices.
2. THE README SHALL use only numbers that appear in the Evidence_File, and SHALL mark each device measurement not yet taken as "to be measured".
3. THE README SHALL state that Visits uses demo data only and is not a medical device.
4. THE Write_Up SHALL be written from the Evidence_File and SHALL meet Requirement 22.
5. THE Monorepo SHALL hold the Third_Party_File, generated by a script from the `package.json` files, that lists every runtime dependency with the licence of that dependency and discloses the starter template and the copied component sources (SvelteKit's minimal template through `sv`, and shadcn-svelte components).
6. WHERE `svelte-idb` caused a problem or the raw IndexedDB fallback was used, THE Monorepo SHALL hold `docs/svelte-idb-notes.md` that records the problem.
7. WHEN M8 work is complete, THE Builder SHALL confirm that a final full `bun run verify` passes and that `.gitignore` has no rule that matches `.kiro`.
8. WHEN Gate M8 passes, THE Progress_File SHALL hold a final report that lists what was built, what was cut, which of the Unknown_Items are still open (J5 and J6), and the exact commands and steps the Owner needs next, and THE Builder SHALL write `docs: README and Kiro write-up` as the suggested commit message.
9. WHEN Gate M8 passes, THE Builder SHALL treat the code as frozen, and SHALL change code afterwards only to fix a failure the Owner records or reports.

### Requirement 19: Records reach the other phone, identical, by every Transport

**User Story:** As a health worker or a trader, I want my records to reach a nearby phone with no signal and arrive identical, so that a supervisor or a helper sees the same data.

#### Acceptance Criteria

1. WHEN two devices in one Circle complete an exchange in each direction over the QR transport, THE Apps SHALL show the same records on both devices (Journey step J4 for Visits and step J9 for Tally).
2. WHEN two devices complete an exchange over the File transport, THE Apps SHALL show the same records on both devices (Journey step J7).
3. WHEN two devices complete an exchange over the SMS text transport through at least one of Open Messages, Share and Copy, THE Apps SHALL show the same records on both devices (Journey step J5).
4. THE E2E_Test SHALL show, for each App, that a record added in one browser context appears in the other after one Ask and Answer pass over the Text tab, and that both lists are equal after the pass in the other direction.
5. WHEN two Tally devices have exchanged all records, THE Tally_App SHALL show the same amount owed for every customer on both devices, to the kobo (Journey step J9).
6. WHEN packets are dropped, repeated or reordered, or the link is cut and later restored, THE Lab_Page and THE Garage_Server SHALL end the run with an equal Digest on every Replica once the link is restored and the run settles, checked at a drop rate of 40 percent in both Apps and by the standard garage scenario.
7. WHEN two devices edit the same patient field offline and then sync in both directions, THE Visits_App SHALL keep the later edit on both devices and show "Updated on another device" (Journey step J8).
8. IF the clock of a sending device is more than 24 hours ahead of the clock of a receiving device, THEN THE Apps SHALL reject the changes of the sending device on the receiving device and show a message that names the sending device (Journey step J8).
9. WHEN the clock of a sending device is 12 hours ahead of the clock of a receiving device, THE Apps SHALL accept the changes of the sending device (Journey step J8).
10. WHILE a device has no network connection after the first visit, THE Apps SHALL open from the home screen and render every route (Journey step J1).

### Requirement 20: Privacy, encryption and honest labels in the product

**User Story:** As a user, I want to know what is protected and what is not, so that I can decide what to store and send.

#### Acceptance Criteria

1. THE Transports SHALL carry only Sealed_Envelopes, encrypted with AES-256-GCM under the Circle key.
2. IF a packet has a changed bit, a wrong Circle tag, a wrong version or an unknown kind, THEN THE Apps SHALL reject the packet, say what happened in plain words, and change no data.
3. THE Apps SHALL make no request to any origin other than the origin that serves the Apps.
4. THE E2E_Test SHALL record network requests and fail on a request to any other origin.
5. THE Apps SHALL contain no analytics, no account and no cookie.
6. THE Apps SHALL state on the About screen what is stored on the device, what is encrypted (packets in transit) and what is not (data on the phone), that nothing leaves the device except what the user sends, and that iOS is not supported, and SHALL link from the About screen to the Threat_Model.
7. WHILE demo mode is on or no real data exists, THE Visits_App SHALL show the line "Demo data only. Not for real patients." on every screen.
8. THE Visits_App SHALL say in plain words on the Settings screen that the app is a skeleton demo and not a medical device.
9. THE Threat_Model SHALL list the limits that remain: a Circle member can forge changes, a lost or seized phone exposes the data on that phone, keys cannot be rotated, and a photographed pairing code can join a Circle.

### Requirement 21: Finish quality of both apps

**User Story:** As a judge, I want apps that look and behave like finished products, so that the design score reflects a complete experience and not a technical proof.

#### Acceptance Criteria

1. THE Apps SHALL give every screen the states from section 3 of `docs/ux.md` that the screen can reach: loading (shown only after 200 ms), empty, error, partial sync, clock drift, disabled, overlong and success.
2. THE Apps SHALL use plain words on user screens, so that none of the words "CRDT", "HLC", "vector" or "op" appears, and each error message SHALL say what happened, what is safe and what to do.
3. THE Apps SHALL meet the accessibility floor in section 6 of `docs/ux.md` (WCAG 2.2 AA): visible labels on every input, errors tied to inputs with `aria-describedby`, visible focus, a logical tab order, a text alternative for the QR loop, a manual fallback for the scanner, live regions for sync progress, colour never the only signal, `lang="en"`, and zoom to 200 percent without loss.
4. THE Contrast_Test SHALL require a contrast ratio of at least 4.5 to 1 for text and at least 3 to 1 for borders and focus rings, in both light and dark themes.
5. THE Apps SHALL give touch targets of at least 44 by 44 px, a single column on phones with bottom navigation of four items, and a two-column master and detail layout with a left rail from 768 px.
6. THE Apps SHALL use the system font stack with no web fonts, 16 px body text, tabular numerals for figures, and icons from `@lucide/svelte` with no emoji.
7. THE Apps SHALL show a light theme by default and a dark theme by `prefers-color-scheme` through a `.dark` class set by an inline script in `app.html`, with no theme toggle.
8. WHERE `prefers-reduced-motion` is set, THE Apps SHALL turn animation off, and otherwise THE Apps SHALL animate only to show state, for 150 to 200 ms.
9. THE Apps SHALL keep first-load JavaScript per route at 200 KB gzip or less excluding lazy chunks, and SHALL keep the precache at 1.5 MB or less per App.
10. THE Apps SHALL load the scanner ponyfill and the demo data only on use.
11. THE Apps SHALL reach interactive in under 3 seconds on the second visit, with the service worker warm, on Device B, as measured by the Owner (Requirement 25).

### Requirement 22: Honest claims in documents and copy

**User Story:** As a judge, I want every claim in the documents to be backed by evidence, so that I can trust what I read about the project and about Kiro.

#### Acceptance Criteria

1. THE README, THE Write_Up and every item in THE Submission_Pack SHALL state a number, measurement or result only when the Evidence_File or a filled Journey row holds a matching entry, and a figure without an entry SHALL be marked "to be measured" or left out.
2. WHEN the Write_Up names a hook firing, a failing property, a counterexample, a tool run or a Kiro surface, THE Evidence_File SHALL hold a matching entry that shows the item, such as a real log line, an output or a reference.
3. THE Write_Up SHALL begin with an account of how each folder in `.kiro/specs` was produced.
4. THE Write_Up SHALL state which Kiro surfaces were used: the IDE for the build, the CLI only if the CLI soak ran, and that Web and Crew were not used.
5. THE Write_Up SHALL cover the eight items the contest asks for (IDE, CLI, Web and Crew use; custom agents; hooks; specs; steering; MCP; property-based tests; and powers), and SHALL give each item one specific moment from the build or a statement that the feature was not used.
6. THE Write_Up SHALL note that Kiro documents property-based testing for Python (Hypothesis) and that this project used TypeScript with fast-check.
7. THE Write_Up SHALL describe each hook as the hooks definition and the hook scripts are written.
8. IF a hook never fired in Kiro, THEN THE Write_Up SHALL say so.
9. THE Write_Up and THE Submission_Pack SHALL limit the claims about Kiro to what the Evidence_File shows, and SHALL leave out any claim of a score, a prize or being first.
10. THE Write_Up SHALL follow the Plan's skeleton: one paragraph on what Ossuary is, the honest account, a table of Kiro feature, what the feature did and one specific moment, three numbers (tasks completed, properties passing, hook firings), what Kiro made easier and harder, and what to do differently.
11. THE Write_Up SHALL name, in its honest account, the model that ran the Builder and the model that ran the Sub_Agents, each as the Evidence_File records the model under Requirement 29 and not as planned.

### Requirement 23: Kiro features do real work and leave evidence

**User Story:** As a judge, I want to see real use of Kiro's features, so that the Stage One check on real Kiro use is met by evidence and not by assertion.

#### Acceptance Criteria

1. THE Builder SHALL use the custom agent `sync-engineer` for M1 and M2 and for the simulation and soak work of M6, the custom agent `ui-builder` for M3 to M7 and for the Lab work of M6, and the Reviewer_Agent at every Gate, and SHALL carry out M0 and M8 itself, whatever agent the `tasks.md` of a Component_Spec names for those two milestones.
2. WHEN a property-test task finishes, THE Builder SHALL set the property-test status of that task in the `tasks.md` that lists the task to passed, or to failed with the failing example.
3. THE Evidence_File SHALL record which agent worked on each milestone and, if an agent's scoping stopped a wrong edit, one such case.
4. THE Evidence_File SHALL record, for each of the four hooks, how many times the hook fired and one real log line.
5. THE Evidence_File SHALL record the number of tasks completed, how many needed a retry, and, if a spec changed during the build, one such change and the reason for the change.
6. THE Evidence_File SHALL record the steering file that changed the Builder's behavior most and the mistake that file prevented.
7. THE Evidence_File SHALL record the garage scenario that was run, the result, and the number of tools the server lists.
8. WHEN the Owner installs the Power, THE Builder SHALL record in the Evidence_File whether the Power activated on keywords such as "sync" and "partition".

### Requirement 24: Owner hand-offs during the build

**User Story:** As the Owner, I want my hand-off steps listed with their triggers and done-when checks, so that the Builder is never blocked longer than it must be and nothing is forgotten.

#### Acceptance Criteria

1. WHEN the Owner has chosen a Claude Sonnet model or a Claude Opus model for the Builder and before the Owner starts the Builder, THE Owner SHALL check the remaining credits of the Owner's Kiro plan against the credit multiplier that Kiro lists for the chosen model, and this step is done when the Owner has compared the two figures and has either kept the chosen model or chosen the other one.
2. WHEN the requirements, design and tasks of the Umbrella_Spec are approved and the credit check in criterion 1 is done, THE Owner SHALL start the Builder by opening the Monorepo in Kiro IDE, trusting the workspace, choosing Autopilot mode and the model chosen in criterion 1, and pasting the start prompt from the Plan's human checklist (H3) together with the name of that model and the ID of the Claude Haiku model that `/model` lists in the Owner's Kiro for the Sub_Agents, and this step is done when the Builder begins M0.
3. WHEN Gate M0 passes, THE Owner SHALL commit with the message in the Progress_File and push to `origin` on `main` (H4).
4. WHEN the first push has landed, THE Owner SHALL create the two Netlify_Sites from the repository, `ossuary-visits` with package directory `apps/visits` and `ossuary-tally` with package directory `apps/tally`, leaving the base directory empty so that the build command and publish directory come from each `netlify.toml` (H4), and this step is done when both sites build green on the empty Apps and the two URLs are noted.
5. IF Netlify refuses a second site on the Owner's plan, THEN THE Owner SHALL build that App locally and deploy the `build` folder of that App with the Netlify CLI after `netlify login`, installing the CLI first because the CLI is not installed on this machine.
6. WHEN both Netlify_Sites are live, THE Owner SHALL open each URL in Chrome on Device A and confirm that the page loads over HTTPS (H5).
7. WHEN any later Gate passes, THE Owner SHALL commit and push with the message in the Progress_File (H7), and THE Netlify_Sites SHALL redeploy after each push to `main`.
8. WHEN the Builder has written `HUMAN NEEDED: install power (checklist H6)`, THE Owner SHALL import the Power from the folder `powers/ossuary-garage` through the Powers panel (Add Custom Power, then Import power from a folder), restart the agent session so that the Power and the `garage` server load, and tell the Builder, and this step is done when the Power shows as installed (H6).

### Requirement 25: Device Journey

**User Story:** As the Owner, I want one continuous session on real devices, so that the seams between steps are tested and the two unknown facts are measured.

#### Acceptance Criteria

1. WHEN Gate M8 has passed and the changes of that Gate are committed, pushed and redeployed by both Netlify_Sites, THE Owner SHALL run the Journey on Devices A, B and C within a time box of 2 hours, using the deployed HTTPS URLs and not localhost, after clearing site data on all three devices.
2. THE Owner SHALL fill the Result and Evidence cells for every step in the Journey table, and SHALL write each failure in the Evidence_File or tell the Builder to.
3. WHEN step J5 runs, THE Owner SHALL record which of Open Messages, Share and Copy work end to end from the installed PWA and from the browser tab, and the SMS part count, and the step passes when at least one option works end to end.
4. WHEN step J6 runs, THE Owner SHALL scan the `qr` loop at 8 fps, then `qr-small`, then `qr-large` where that profile exists, three runs each with 600 bytes of data or more, and record the seconds to complete and the parts caught per second for each.
5. WHEN step J8 runs, THE Owner SHALL record that a change from a device whose clock is 12 hours ahead is accepted, that a change from a clock 3 days ahead is rejected with a message that names the device, and that automatic time was restored afterwards.
6. WHEN the Journey finishes, THE Evidence_File SHALL hold the result of every step, including the working SMS options from step J5 and the table from step J6, so that the README and the Write_Up can cite those results.
7. WHEN the results of step J6 exist, THE README SHALL show those measured values in the scan-rate table before the Owner submits.
8. IF a Journey step fails, THEN THE Builder SHALL fix the cause when the Owner reports the failure.
9. WHEN the Builder reports a fix for a failed Journey step, THE Owner SHALL re-run that step.
10. WHERE the Owner measures the cold start to interactive on Device B on the second visit, THE Owner SHALL record the result against the 3 second budget in Requirement 21, and otherwise THE README SHALL mark that figure "to be measured".

### Requirement 26: Publication assets

**User Story:** As the Owner, I want the screenshots, video and posts prepared from true material, so that the submission is complete and honest.

#### Acceptance Criteria

1. WHEN the Journey has finished, THE Owner SHALL take eight screenshots at 1080 px wide from the deployed Apps with demo data, in the light theme except one in the dark theme: Visits home, patient detail, new visit with the MUAC band, Sync with the part grid, Tally today, a customer with a balance, Lab converged, and About (H11).
2. THE Video SHALL be public on YouTube, run under 3 minutes (the Plan's script targets 2 minutes 50 seconds or less), show the Apps running on the devices the Apps were built for, and carry no music unless the music is licensed.
3. THE Video SHALL follow the Plan's script in this order: two phones in airplane mode; a visit recorded on Device A; Device C scanning the request code while the response loop fills the part grid; the same update sent as text messages; Tally on two phones with matching balances; the Lab converging with drop, duplicate and reorder raised; the `.kiro` folder with a hook firing, a garage MCP run and a property test; and a closing card with the repository URL.
4. THE Video SHALL show only numbers that are true on screen, and any hook firing, MCP run or property test the Video shows SHALL come from a real run recorded in the Evidence_File.
5. WHERE the Evidence_File holds a real counterexample, THE Video SHALL show that counterexample.
6. WHERE the Evidence_File holds no real counterexample, THE Video SHALL show a passing property run and no staged failure.
7. IF the Open Messages link does not work from the installed PWA, THEN THE Video SHALL use Copy and paste for the text-message segment and SHALL say so.
8. THE Blog_Post SHALL run about 500 words, appear on a third-party site such as dev.to or Hashnode during the submission period, open with a line saying the post was written for the Kiroween 2026 hackathon, and cover the problem in two numbers, the three Transports with the real scan table from step J6, why records are append-only, and how Kiro helped and where Kiro did not, and SHALL end with the repository link.
9. WHERE the Evidence_File holds a failed property, THE Blog_Post SHALL describe one such failure and what the failure taught.
10. THE Social_Post SHALL start with `#KiroweenHackathon26`, name the Owner's favourite thing about Kiro and how Kiro changed the build, carry a screenshot or short clip, and be published during the submission period.
11. WHERE the Owner claims the Best Startup Project bonus, THE Owner SHALL supply the LinkedIn URL and the company site `systems.svelte-apps.me` and confirm that Ossuary is a project of SvelteCore Systems Ltd (H9).
12. IF the Owner cannot confirm that Ossuary is a project of the company, THEN THE Owner SHALL leave the Best Startup Project bonus out.
13. WHEN the Owner sets the About_Box (H10), THE About_Box SHALL show the description "Local-first app skeleton that syncs over QR, file or SMS, with no server. Two apps: Visits and Tally.", the Visits URL as the website, the topics `kiroween local-first pwa sveltekit offline-first sync`, and the MIT licence.
14. THE Submission_Pack text SHALL be the Plan's submission copy, edited only to insert real numbers.

### Requirement 27: Devpost submission and final check

**User Story:** As the Owner, I want the entry filed before the deadline and checked from outside, so that the judges can open everything.

#### Acceptance Criteria

1. WHEN the screenshots, the Video, the Blog_Post, the Social_Post and the Write_Up are ready, THE Owner SHALL submit on Devpost before Fri 4 Dec 2026 at 23:00 WAT (14:00 PT) (H13).
2. THE Devpost_Form SHALL carry: the project name Ossuary; the tagline "A local-first app skeleton that syncs by QR code, file or SMS, with no server."; the category Skeleton Crew; the bonus categories the Owner claims (Best Startup Project only when the Owner has met the conditions in Requirement 26, plus Bonus Blog and Social Blitz); both App URLs with a note that no login is needed; the repository URL; the Video URL; the testing instructions "Try it in two minutes"; and the Write_Up pasted in full.
3. WHEN Devpost shows "Submitted", THE Owner SHALL open the repository, both live URLs and the Video in a private browser window and confirm that each opens and that `/.kiro` shows at the repository root (H14).

### Requirement 28: Repository rules for submission

**User Story:** As a judge, I want the repository to meet every rule the contest checks, so that the entry passes Stage One without question.

#### Acceptance Criteria

1. THE Monorepo SHALL be public on GitHub at `https://github.com/Michael-Obele/ossuary`.
2. THE Monorepo SHALL hold an MIT `LICENSE` at the repository root, and THE About_Box SHALL show the MIT licence.
3. THE Monorepo SHALL hold `.kiro/` at the repository root, committed, with the steering, hooks, agents, specs, settings, Progress_File and Evidence_File, so that `git check-ignore .kiro/progress.md` prints nothing.
4. THE Monorepo SHALL hold the two Apps as the separate folders `apps/visits` and `apps/tally`.
5. THE Monorepo SHALL show no commit dated before 30 Oct 2026, the start of the submission period, so that the project counts as newly created in that period.
6. THE Third_Party_File SHALL meet Requirement 18, so that frameworks, libraries and starter templates are disclosed.
7. THE Netlify_Sites SHALL serve both Apps over HTTPS with no login, each built from this repository.
8. THE README and THE Write_Up SHALL be present and SHALL meet Requirements 18 and 22.

### Requirement 29: Models for the Builder and the Sub_Agents

**User Story:** As the Owner, I want the Builder on a Sonnet or Opus model and every Sub_Agent on a Haiku model, with the models actually used written down, so that the build follows my model rule and no document claims more about models than the evidence shows.

#### Acceptance Criteria

1. THE Builder SHALL run in Kiro IDE in Autopilot mode on the Claude Sonnet model or the Claude Opus model that the Owner chose at the start (Requirement 24), so that no Claude Haiku model runs the Builder.
2. IF a statement in the Plan names a model for the Builder or for the Sub_Agents that differs from this requirement, THEN THE Builder SHALL follow this requirement and SHALL append the difference to the Evidence_File.
3. WHEN the Builder begins M0, THE Builder SHALL record in the Evidence_File the name of the model that the Owner gave for the Builder and the ID of the Claude Haiku model that the Owner gave for the Sub_Agents, each exactly as the Owner wrote it.
4. WHEN a Sub_Agent file is created or copied into `.kiro/agents`, THE Builder SHALL set the `model` field in its front matter to the Claude Haiku model ID that the Owner gave.
5. IF the Owner has given no Claude Haiku model ID when the Builder reaches a Sub_Agent file, THEN THE Builder SHALL write a line that starts with `HUMAN NEEDED: Haiku model ID from /model` in the Progress_File, SHALL continue with other work, and SHALL use no ID that the Owner did not give.
6. WHEN every Sub_Agent file has its `model` field set at M0, THE Builder SHALL run the Model_Smoke_Test by delegating one small read-only task to each Sub_Agent, and SHALL record in the Evidence_File, for each Sub_Agent, the `model` ID from its front matter, whether Kiro accepted the run (no "Invalid model" error and no unavailable-model error), the model that Kiro reports for the run or the words "not reported", and whether one command allowed by the rules of that Sub_Agent ran without a person approving it.
7. IF Kiro rejects the run of a Sub_Agent, reports a model for the run that is not a Claude Haiku model, or reports no model, THEN THE Builder SHALL count that Sub_Agent as not confirmed on Haiku, record the result in the Evidence_File, follow the fallback that the design gives, and write a line that starts with `HUMAN NEEDED:` in the Progress_File when no fallback works.
8. WHILE a Sub_Agent is counted as not confirmed on Haiku under criterion 7, THE Builder SHALL start no work of that Sub_Agent on any model except as the fallback in the design allows, and SHALL record each use of that fallback in the Evidence_File.
9. THE Builder SHALL keep the `model` field of every Sub_Agent equal to the ID recorded under criterion 3, and SHALL record any change to that field, with the reason, in the Evidence_File before the next delegation to that Sub_Agent.
10. THE Builder SHALL read the Plan, decide under Requirement 2, and update the Progress_File and the Evidence_File itself, and SHALL delegate to the Sub_Agents named in Requirement 23 the writing of code and the running of the quick tests and builds that a task needs, except in M0 and M8, which the Builder carries out itself.
11. WHEN the Builder checks a Gate, THE Builder SHALL run each Gate check itself and see the output in the current session, and SHALL leave the Gate unpassed when only a Sub_Agent has reported the result.
12. THE Builder SHALL hold the work of each Sub_Agent to every requirement that names the Builder, including the safety boundaries of Requirement 3 and the evidence rules of Requirement 4.
13. WHILE `packages/core/src/wire.ts` exists and `.kiro/unfreeze` does not, WHEN a Sub_Agent attempts to write to `wire.ts`, THE Monorepo SHALL leave `wire.ts` unchanged.
14. WHEN `wire.ts` is first created, THE Builder SHALL have one Sub_Agent attempt a write to `wire.ts` while `.kiro/unfreeze` does not exist, and SHALL record the result in the Evidence_File.
15. WHEN the Builder delegates a task to a Sub_Agent, THE Sub_Agent SHALL finish the task, including each command that the task needs and that its rules allow, without a person approving a call, so that delegation keeps the build unattended.
16. THE README, THE Write_Up and every item in THE Submission_Pack SHALL claim a Claude Haiku model for a Sub_Agent only where the Evidence_File shows that Kiro confirmed the model under criteria 6 and 7.
17. WHERE the Evidence_File shows a Sub_Agent as configured for Haiku but not confirmed, THE README, THE Write_Up and every item in THE Submission_Pack SHALL say that the Sub_Agent was configured for Haiku and that Kiro did not confirm the model.

## Open Items

These points need a decision or a confirmation from the Owner. Each one says what the Plan files say and how this spec reads it for now. None of them blocks review of the requirements above.

### Where Plan files disagree

1. **Seven spec folders, not six.** The Plan's M0 gate says `.kiro/specs` has six folders, and `kiro-usage.md` says "Six specs". This spec is a seventh. Requirements 1 and 10 expect seven: the six Component_Specs and `ossuary-full-build`. M0's precondition that the repository is empty except for `plan/` is also no longer literal, because this spec already sits in `.kiro/specs`. The M0 copy has to merge into that folder and leave this spec alone (Requirement 1, criterion 4). Please confirm that this spec stays in `.kiro/specs`, where the judges will see it.
2. **Journey steps: J1 to J8, or J1 to J10.** The human checklist (H8) and the Plan's schedule say J1 to J8. The journey table defines J1 to J10: J9 repeats pairing and sync for Tally and J10 leaves the circle. Requirement 25 follows the table and covers every step in it. Confirm this, or narrow the Journey to J1 to J8.
3. **Which tests `bun run verify` runs.** The root `test` script and `AGENTS.md` cover `packages tools scripts`. The app tests (derived rules, demo generators, contrast) run as `bun test apps` in the journey document and as `bun test apps/visits` in the app tasks, and Gates M4, M5 and M7 depend on them. Requirement 9 asks the Verify_Script to cover the apps and to keep Playwright spec files out of the unit-test run. The second part matters because Bun's test runner also picks up `*.spec.ts` files (checked on Bun 1.4.5). The script layout is left to the design.
4. **The cut line.** (a) The Plan's trigger is "behind at Tue 24 Nov noon", a time that has passed. Requirement 7 uses the Owner's own statement that the build is behind. (b) Dropping the `qr-large` profile touches the frozen wire constants, because profile values are read from `wire.ts` and the profiles table lists five profiles. The Plan does not say whether that needs `.kiro/unfreeze` and a protocol bump. Decide: hide the profile in the picker, the tests and Journey step J6 and keep the constant, or unfreeze, edit and bump.
5. **`/lab` at the M4 and M5 gates.** Those gates say every screen in section 2 of `docs/ux.md` exists, and `/lab` is on that list. The Visits tasks allow a placeholder for `/lab` until M6 delivers `NetworkWeather`. Requirements 14 and 15 accept a placeholder, and Requirement 16 requires the real page.
6. **Commit subject length.** D16 limits suggested subjects to 50 characters. The M2 message in the Plan, `feat(transport): base45, QR frames, file and SMS text`, has 53. Requirement 12 requires 50 or fewer, so the Builder shortens it.
7. **QR size limit for `qr-small` and `qr-large`.** The M2 gate says each profile fits "QR version 20 or lower (`qr`) or the profile's own stated limit". Section 6 of the protocol states a version limit only for `qr`. Requirement 12 asserts version 20 for `qr` and requires the version reached by the other two to be recorded. Decide whether those two need a limit.
8. **What the Stop hook runs.** `milestones.md` and `kiro-usage.md` say the Stop hook runs `bun run verify`. The hook script and M0 step 8 run `bun scripts/verify.ts --fast`. The Plan also says "three tries": the script blocks the stop after the first and second failing runs and lets the Builder stop after the third. Requirements 8 and 22 follow the script.
9. **When Chrome can offer "Install".** H5 asks the Owner to check that Chrome offers "Install" right after the first deploy, but the manifest and service worker arrive in M7, so the empty apps cannot be installed yet. H5's own done-when says only that both URLs open over HTTPS. Requirement 24 checks HTTPS at that point, Requirement 17 makes the apps installable, and Journey step J1 checks the install on Device A.
10. **Owner time estimates.** The checklist's front matter says about 5 hours of Owner work and the submission pack says 6 hours. The step times in the checklist add up to roughly 9 hours, or roughly 10 hours with a 10-minute commit at each gate. Plan the days left with the larger figure.
11. **SMS text length.** `protocol.md` gives the largest SMS text as 934 plus 6 characters (940), and `research.md` says 941. Both give 7 parts, and no requirement depends on the difference.

### Where the Plan is silent

12. **How the specs were authored.** The Plan's honest account says the specs were written in a planning phase and not generated by Kiro, and the write-up skeleton says "Six specs". This Umbrella_Spec was created through Kiro's spec workflow. Requirement 22 asks the Write_Up to say, for each spec folder, how it was produced. Check that wording when the write-up is drafted.
13. **No new calendar.** The dated slots in the Plan's schedule and in the human checklist (Sun 22 Nov to Thu 26 Nov) have passed or are today. This spec orders work by Gate and keeps only the 4 Dec deadline. Say if you want a dated plan for the days that remain.
14. **Soft limit of 8 devices.** D10 names a soft limit of 8 devices per Circle. No Component_Spec says what the app does at the limit, so these requirements leave it out. Say what "soft" means (a warning, a block, or nothing) if it should be built.
15. **The cold-start budget has no measuring step.** Section 7 of `docs/ux.md` sets under 3 seconds to interactive on the second visit on the Redmi Note 10S, and no Journey step measures it. Requirement 25 lets the Owner record it, and otherwise the README says "to be measured". A stopwatch in step J1 or J6 would cover it.
16. **The start prompt.** The Plan's start prompt (H3) tells the Builder to read `plan/README.md` and `plan/milestones.md`. Decide whether it should point at this spec once its design and tasks exist. The Plan's order of sources puts "the spec being executed" first.

### Confirmations for the Owner

17. **Decisions the Plan asked you to confirm.** The Plan's README asked you to confirm D15 (the Builder runs builds and servers on ports 5181 and 5182 without asking), D16 (the Builder never commits) and the licence holder name Michael Obubelebra Amachree. No confirmation is recorded in the Plan files. Requirements 3, 8 and 10 apply all three as written.
18. **Bonus, account and wording choices still open in the Plan.** Whether to claim Best Startup Project (it needs your LinkedIn URL, `systems.svelte-apps.me`, and confirmation that you are the founder and that Ossuary belongs to the company); whether your Netlify plan allows two new sites (the fallback is in Requirement 24); and the final GitHub About description. Requirement 26 uses the Plan's draft description.

### Additions beyond the Plan

19. **Four requirements that are not in the Plan.** Remove any you do not want. (a) The browser test records network requests and fails on any other origin (Requirement 20, criterion 4), which backs the About screen's claim that nothing leaves the device and follows the "no network calls after load" rule in section 9 of `docs/ux.md`. (b) The Reviewer_Agent runs at every Gate and its table goes into the Evidence_File (Requirement 4, criterion 9), taken from that agent's own description, "Use at every gate". (c) The Third_Party_File also discloses the starter template and the copied component sources (Requirement 18, criterion 5), because the contest allows templates when they are disclosed and the Plan's script lists only `package.json` dependencies. (d) No commit may be dated before 30 Oct 2026 (Requirement 28, criterion 5), from the contest rule that the project is newly created in the submission period.

### Owner decision about models

These items come from one decision that the Owner made after the first draft of this spec.

20. **The Owner's model rule, added after the first draft.** The Owner decided: "use haiku for the sub agents and only use sonnet or opus as the main or planner agents". The Owner then confirmed that the rule applies to the Ossuary build itself and not only to how this spec was written. The first draft followed the Plan and made the Builder a single Claude Haiku 5.5 agent. Requirement 29 now states the roles, and the introduction, the glossary and Requirements 2, 10, 11, 22, 23 and 24 follow it. This is a change that the Owner made to the Plan. It is not an addition that this spec made up, so item 19 does not list it.
21. **Plan statements that this decision supersedes.** This spec does not edit the Plan folder. Where the Plan and this spec differ about models, this spec wins: Requirement 2 ranks the spec being executed above the Plan's decision log, and Requirement 29, criterion 2 says outright that the Builder follows Requirement 29 over any Plan statement about models. The superseded statements are the sentence in `plan/milestones.md` that says the builder is Claude Haiku 5.5, step H3 and the credits note in `plan/human-checklist.md`, next step 2 in `plan/README.md`, and the honest-account paragraph in `plan/kiro-usage.md`. Any other line in the Plan that names Haiku as the one builder is superseded in the same way.
22. **Who does M0 and M8.** The Plan's agent files cover M1 to M7, and no custom agent covers M0. For M8 the Plan disagrees with itself: the description of `ui-builder` says M3 to M7, while the task list of `release-finish` names `ui-builder` for M7 and M8. Default: the Builder carries out M0 and M8 itself (Requirement 23, criterion 1), because the Owner's rule says which model plays which role and does not forbid the main agent from working. The alternative is a fourth custom agent on Haiku for M0 and M8, which fits if the Owner wants all hands-on work on Haiku. Say which you prefer.
23. **The credit estimate must be redone.** The Plan's credits note says "Haiku 5.5 costs 0.06x of Auto per request up to 100K tokens, so 4,000 credits is far more than the build needs". That note assumed Haiku throughout. The Plan's list of multipliers (`plan/sources/kiro.md`, section 10) gives Sonnet 5.5 at 1.3x and Opus 5.5 at 2.0x of Auto, so a Builder on Sonnet or Opus costs more per request than a Builder on Haiku. The same list gives other versions other multipliers (Opus 5 at 2.2x, Haiku 4.5 at 0.4x) and says that the same multiplier does not mean the same cost, because tokens and thinking depth differ. The Haiku ID that the Owner gives for the Sub_Agents also changes the cost of delegated work. Redo the estimate before the build starts. This spec states no figure. Requirement 24, criterion 1 asks the Owner to check the remaining credits against the chosen model's multiplier before the start.
24. **The `model` field of a sub-agent is unverified in the IDE.** Kiro's custom agent reference lists a `model` field, says that the ID must be one that `/model` lists, and warns that an unavailable model can make the first prompt fail instead of falling back (`https://kiro.dev/docs/custom-agents/configuration-reference.md`). The page on sub-agents does not say whether the IDE applies the field when the agent runs as a sub-agent. A report in the Kiro issue tracker (kirodotdev/Kiro, issue 6637) says that the IDE rejected a custom sub-agent's `model` with "Invalid model" while the same field worked in the CLI when the agent was selected directly. No report that the IDE now applies the field was found when this spec was updated. This spec therefore treats the field as unverified. The check is the Model_Smoke_Test at M0 (Requirement 29, criterion 6), and Requirement 29 says what happens when a Sub_Agent cannot be confirmed on Haiku. If Kiro never reports the model of a sub-agent run, every Sub_Agent stays "configured, not confirmed", delegated work waits for the fallback in the design, and the design has to say what that fallback is.
25. **How file guards and permissions reach delegated work.** Kiro's page on sub-agents lists permissions configuration as shared with the main agent and hook triggers as isolated per sub-agent (`https://kiro.dev/docs/custom-agents/subagents/`). A Kiro CLI issue (kirodotdev/Kiro, issue 12163) reports that under CLI V3 the tool calls of a sub-agent are checked by the hooks of the parent and not by the hooks of the sub-agent. What the IDE does is not confirmed. Requirement 29 therefore states outcomes only: delegated tasks run without a person approving each call (criterion 15), and `wire.ts` stays unchanged when a Sub_Agent tries to edit it (criteria 13 and 14). The Save_Hook has the same exposure when a Sub_Agent saves a file, so the hook firings that Requirement 23, criterion 4 asks for could be missing for delegated work. The design has to show how the outcomes in Requirements 5 and 8 hold when a Sub_Agent does the writing.
