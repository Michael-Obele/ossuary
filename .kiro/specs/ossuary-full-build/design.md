# Design Document

## Overview

This is the umbrella design for the path from the bare repository to a submitted Kiroween 2026 entry. It covers what spans the six Component_Specs (`sync-core`, `transport-and-kit`, `visits-app`, `tally-app`, `garage-and-lab`, `release-finish`): the monorepo's architecture, the M0 bootstrap procedure, the verification pipeline, the Kiro artifacts that govern the build, how the Builder delegates to the three Haiku Sub_Agents and proves it did, the progress and evidence ledgers, deployment, the human hand-off protocol, the cut line, and the repository-level submission checks. It links to each Component_Spec's own `design.md` for internals, wire formats and correctness properties, and does not restate or renumber them.

**Supersession note.** Requirement 29 (added after the first draft) makes the Builder a main agent on a Claude Sonnet or Claude Opus model, delegating to three Sub_Agents on a Claude Haiku model. Wherever a Plan file (`plan/milestones.md`, `plan/human-checklist.md`, `plan/README.md`, `plan/kiro-usage.md`) says the builder is a single Claude Haiku 5.5 agent, this design treats that sentence as superseded and follows the requirements instead, per Requirement 29 criterion 2.

**How to read this document.** Several subsections below rest on an open item from the requirements (listed at the end of requirements.md) or on a platform behavior that this design verified against kiro.dev's current docs rather than assumed from memory. Each such place is marked **Assumption** or **Finding** so the owner can see exactly what to confirm or correct. Nothing below is silently resolved.

---

## Architecture

### System context

```mermaid
flowchart TB
    subgraph Build["Build time — Kiro IDE, Bun, Netlify"]
        Builder["Builder (main agent)\nSonnet or Opus"]
        SubA["sync-engineer (Haiku)"]
        SubB["ui-builder (Haiku)"]
        SubC["reviewer (Haiku, read-only)"]
        Builder -- delegates M1,M2,M6 sim/soak --> SubA
        Builder -- delegates M3-M7, M6 lab --> SubB
        Builder -- delegates every gate review --> SubC
        Builder -- "M0, M8 itself" --> Repo[(Monorepo)]
        SubA --> Repo
        SubB --> Repo
        Netlify["Netlify (ossuary-visits, ossuary-tally)"] -- builds from --> Repo
    end
    subgraph Runtime["Run time — two phones, no server"]
        Visits["Visits PWA :5181"]
        Tally["Tally PWA :5182"]
        Visits <-- "QR / file / SMS\n(Sealed_Envelopes)" --> Tally2["Visits or Tally\non a second device"]
    end
    Repo -. "static build output" .-> Visits
    Repo -. "static build output" .-> Tally
```

The Monorepo has no server at run time. The only things that run server-side are build tooling (Bun, the verify pipeline) and Netlify's static hosting. Everything a user's phone does happens in the browser, offline-capable through the service worker.

### Repository and dependency layout

```mermaid
flowchart LR
    core["@ossuary/core\n(pure TS, no DOM)"]
    transport["@ossuary/transport\n(pure TS, no DOM)"]
    kit["@ossuary/kit\n(Svelte 5, browser)"]
    garage["@ossuary/garage\n(tools/garage, MCP stdio)"]
    visits["apps/visits\n:5181"]
    tally["apps/tally\n:5182"]
    power["powers/ossuary-garage"]
    scripts["scripts/\nverify.ts soak.ts make-icons.ts sizes.ts third-party.ts check-wire-frozen.ts"]
    e2e["e2e/\ntwo-devices.spec.ts"]

    transport --> core
    kit --> core
    kit --> transport
    garage --> core
    garage --> transport
    visits --> kit
    tally --> kit
    power -.wraps.-> garage
    scripts -.drives.-> core
    scripts -.drives.-> visits
    scripts -.drives.-> tally
    e2e -.exercises.-> visits
    e2e -.exercises.-> tally
```

Dependency direction is one-way and acyclic: `transport` and `kit` depend on `core`; `kit` depends on `transport`; the two apps depend on `kit` only, never on each other, never directly on `core` or `transport` except through `kit`'s re-exports where the app needs a type. `tools/garage` depends on `core` and `transport` only, never on `kit` or an app, so it can run under plain Bun with no browser. This matches `docs/architecture.md` section 2 and Requirement 1 criterion 1's milestone-to-spec assignment; nothing here changes it.

### What runs where

| Surface                                                                                          | What runs there                                                                                     | Notes                                                                  |
| ------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| Bun (CLI, local)                                                                                 | `packages/core`, `packages/transport` tests; `tools/garage` server; `scripts/*.ts`; app builds      | No DOM. `MemoryStore` stands in for `IdbStore`.                        |
| Browser (Chromium, via Playwright; and real Android Chrome)                                      | `apps/visits`, `apps/tally`, `packages/kit`; `IdbStore` contract test; the e2e spec                 | Camera, IndexedDB, WebCrypto, service worker all need this surface.    |
| Netlify                                                                                          | Static hosting of the two app builds, HTTPS termination                                             | No server code runs here; see Deployment below.                        |
| Kiro IDE (local, Autopilot)                                                                      | The Builder's own session; delegation to the three Sub_Agents; hooks; MCP client for `garage`       | The surface named by Requirement 29 criterion 1.                       |
| Kiro CLI (local, `kiro-cli` 3.5.0 confirmed installed at this machine's `~/.local/bin/kiro-cli`) | The optional headless soak run (Requirement 16 criteria 12-13); the Sub_Agent fallback rung (below) | Separate process from the IDE session; see Model roles and delegation. |

### M0 bootstrap as a designed procedure

M0 turns the bare repository plus `plan/` into a working monorepo with Kiro active. The steps below are the same steps `plan/milestones.md` already lists, ordered and annotated with what each one is allowed to assume on a re-run, and with one platform finding that changes who performs two of them.

| #   | Step                                                                                                                                                     | Idempotent re-run behavior                                                                                                                                                                                                                                                                                   |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | Run the starting-state checks (Requirement 1 criterion 6)                                                                                                | Read-only; safe to repeat.                                                                                                                                                                                                                                                                                   |
| 2   | Create `.kiro/{steering,docs,packages/*,apps,tools/garage,powers,scripts,e2e}` directories                                                               | `mkdir -p`; safe.                                                                                                                                                                                                                                                                                            |
| 3   | Copy `plan/kiro/{steering,hooks,agents,specs}` into `.kiro/`                                                                                             | Must **merge** into `.kiro/specs`, not replace it: `ossuary-full-build` already exists there and Requirement 1 criterion 4 requires it to come out byte-identical. The copy step copies only the six named Component_Spec folders, never `rm -rf .kiro/specs` first. See Correctness Properties, Property 1. |
| 4   | Copy `plan/kiro/settings/mcp.json` to `.kiro/settings/mcp.json`                                                                                          | **Finding, below: the Builder cannot perform this step itself.**                                                                                                                                                                                                                                             |
| 5   | Copy the skill to `.kiro/skills/offline-first-sync/SKILL.md`; copy `powers/ossuary-garage/`                                                              | Plain copy; safe to repeat.                                                                                                                                                                                                                                                                                  |
| 6   | Create `.kiro/progress.md`, `.kiro/evidence.md` with one heading each                                                                                    | Only if absent; never truncate an existing one.                                                                                                                                                                                                                                                              |
| 7   | Strip front matter and "Back to README" lines from `protocol.md`, `architecture.md`, `data-model.md`, `ux.md` into `docs/`; write `docs/threat-model.md` | Deterministic `awk` transform (given in `plan/milestones.md` step 3); re-running overwrites with the same output.                                                                                                                                                                                            |
| 8   | Write `LICENSE`, `AGENTS.md`, `.gitignore`                                                                                                               | Fixed content; safe to repeat.                                                                                                                                                                                                                                                                               |
| 9   | Scaffold `apps/visits`, `apps/tally` with `sv@1.7.0`; add Tailwind/Prettier/ESLint/adapter-static with `sv add`                                          | `sv create` refuses into a non-empty directory; re-running after a partial failure needs the partial app folder removed first, which is an ordinary workspace path (not a protected one).                                                                                                                    |
| 10  | Root `package.json`, ESLint/Prettier/tsconfig, `scripts/verify.ts` (see below)                                                                           | Overwrite with the same deterministic content.                                                                                                                                                                                                                                                               |
| 11  | shadcn-svelte per app (hand-written `components.json`, `bun install`, `shadcn-svelte add ... -y -o`, hand-written `utils.ts`)                            | `shadcn-svelte add -o` overwrites existing component files, so re-running is safe by design (D18).                                                                                                                                                                                                           |
| 12  | Theme tokens into each app's `layout.css`                                                                                                                | Overwrite with the same content.                                                                                                                                                                                                                                                                             |
| 13  | Shared dependencies, package.json for each library package                                                                                               | `bun install` is idempotent.                                                                                                                                                                                                                                                                                 |
| 14  | `netlify.toml` per app                                                                                                                                   | Fixed content.                                                                                                                                                                                                                                                                                               |
| 15  | Run Gate M0 checks; write the suggested commit message                                                                                                   | Read-only plus one append to `progress.md`.                                                                                                                                                                                                                                                                  |

**Finding: two of these writes are outside the Builder's reach, regardless of mode.** Kiro's permissions model (`kiro.dev/docs/permissions.md`, fetched 2026-11-26) states two hardcoded, configuration-proof rules that apply to every agent's own tool calls, in the IDE, in Autopilot ("Accept file changes") mode, in a trusted workspace, with no exception outside Kiro's managed cloud sandbox (which this build does not use):

- Writes to `.kiro/settings/` (workspace-scoped, i.e. this repository's own `.kiro/settings/mcp.json`) are **always denied** to the agent itself — "prevents the agent from modifying its own permission files," and `mcp.json` sits in the same directory the rule names. No permission rule, preset, or Autopilot mode lifts this.
- Writes to the `agents`, `hooks`, `powers`, and `workflows` directories under `.kiro` **always prompt a person**, "in trusted and untrusted workspaces alike, and no allow rule from any scope removes the prompt" — again, Autopilot does not change this; only the managed cloud sandbox (not in use here) has an exception.

Practically, this means:

- Step 4 (`.kiro/settings/mcp.json`) cannot be done by the Builder at all, at M0 or later. Requirement 16 criterion 4's later edit (flipping `garage`'s `disabled` to `false` once the `tools/list` check passes) has the same problem.
- Step 3's copy of `plan/kiro/agents/*` and `plan/kiro/hooks/*` (and the `model` field the Builder must write into each Sub_Agent file per Requirement 29 criterion 4) will raise an approval prompt per file, every time, even though Requirement 24 criterion 2 already has the Owner present at the IDE at that exact moment to paste the start prompt.

**Design decision, building on this finding.** Rather than silently reassigning Requirement 8's and Requirement 29's Builder-performed steps to the Owner, this design keeps them assigned to the Builder exactly as written, and asks the Owner to do two things that already fit inside the existing H3 window instead of adding a new phase:

1. Place `.kiro/settings/mcp.json` by hand (copy from `plan/kiro/settings/mcp.json`) before pasting the start prompt — this is the one step with no agent-side path at all.
2. Stay at the keyboard through the first few minutes of M0 to click "Always allow → This workspace" on the small, bounded set of prompts for `.kiro/agents/*` and `.kiro/hooks/*` writes. After that batch, those paths don't ask again for the rest of the session.
3. At M6, when the Builder's progress file says `HUMAN NEEDED: flip garage to enabled (tools/list check passed)`, flip `disabled: true` to `false` in `.kiro/settings/mcp.json` by hand.

This is reflected in the revised H3 step under Human hand-off protocol, below. **Open question for the owner:** confirm this reading, or report if your Kiro build behaves differently (for example, if a newer IDE release narrows the always-ask set) — if so, the Builder can simply attempt the writes itself and this whole callout becomes moot.

### The verification pipeline

`scripts/verify.ts` is the one script every Gate ultimately depends on.

| Step                      | Command                                                                               | Skip rule                                 | In `--fast`? |
| ------------------------- | ------------------------------------------------------------------------------------- | ----------------------------------------- | ------------ |
| wire-freeze               | `bun scripts/check-wire-frozen.ts`                                                    | n/a (always runs if `wire.ts` exists)     | yes          |
| format                    | `bunx prettier --check .`                                                             | n/a                                       | yes          |
| lint                      | `bunx eslint .`                                                                       | n/a                                       | yes          |
| types                     | `bunx tsc --noEmit` per package/tool; `bunx svelte-check` per app                     | `skip` if that workspace has no files yet | yes          |
| unit tests                | `bun test packages tools scripts apps` (Playwright `*.spec.ts` under `e2e/` excluded) | `skip` if empty                           | yes          |
| build:visits, build:tally | `bun run --filter visits build`, `bun run --filter tally build`                       | never                                     | **no**       |
| e2e                       | `bunx playwright test`                                                                | never                                     | **no**       |

The script prints one table (step, result, seconds) and exits 1 if any step's result is `fail`. `--fast` skips the two build rows and the e2e row — this is the form the `Stop` hook actually runs (see Hooks, below); `bun run verify` with no flag is the full pipeline, required at every Gate.

**Design addition: `check-wire-frozen.ts`.** Because the `PreToolUse` hook that blocks edits to `wire.ts` is not guaranteed to fire for a Sub_Agent's own tool calls (see Hooks, below), verify's first step independently re-checks the same invariant by content hash, so a drifted file is caught on the very next verify run — including the one the `Stop` hook forces before the Builder can end its turn — even if the hook never ran at all. Mechanics: a new file `.kiro/wire.sha256` holds the hex SHA-256 of `packages/core/src/wire.ts` as last recorded; the script computes the current hash and compares. First run (file does not exist yet, `wire.ts` was just created in sync-core task 1.2) records it. A mismatch while `.kiro/unfreeze` is absent fails the step with a message naming both hashes. Requirement 5 criterion 2's unfreeze procedure updates `.kiro/wire.sha256` in the same change that edits `wire.ts` and deletes `.kiro/unfreeze` afterward. `.kiro/wire.sha256` is an ordinary file directly under `.kiro/` (not one of the always-ask or always-deny directories), so the Builder can create and update it without the friction described above.

### Gate-to-check mapping

Every Gate's checks must run and pass **in the current session** (Requirement 4 criterion 8) before the Builder marks it passed.

| Gate | Checks that must run and pass this session                                                                                                                                                                                                                                                                                                    | Suggested commit message                           |
| ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| M0   | Starting-state checks; `bun install` clean; `bun run verify` table with no failed step; `bun run --filter visits build` and `--filter tally build` exit 0; `.kiro/specs` holds 7 folders; `.kiro/hooks` holds the hooks file + 2 scripts; `git status` shows nothing under `plan/`; Evidence_File has a Model_Smoke_Test record per Sub_Agent | `chore: bootstrap monorepo and Kiro setup`         |
| M1   | `bun test packages/core` at default `FC_NUM_RUNS`; property file names Properties 1-14; `bun run --filter @ossuary/core check` clean; Evidence_File has ≥1 entry plus the wire.ts write-attempt record                                                                                                                                        | `feat(core): op log, clock, replica and envelope`  |
| M2   | `bun test packages/transport` green; type-check clean; QR version recorded for `qr-small`/`qr-large`; SMS text is GSM-7 only                                                                                                                                                                                                                  | `feat(transport): ...` (≤50 chars)                 |
| M3   | Kit type-checks; throwaway route renders `PairScreen` + `SyncScreen`, then is deleted; `bun run --filter visits build` passes                                                                                                                                                                                                                 | `feat(kit): store, scanner and sync screens`       |
| M4   | `svelte-check` clean in `apps/visits`; Prettier/ESLint pass; `bun test apps/visits` green; `--filter visits build` passes                                                                                                                                                                                                                     | `feat(visits): patients, visits and follow up`     |
| M5   | Same shape for `apps/tally`                                                                                                                                                                                                                                                                                                                   | `feat(tally): entries, customers and balances`     |
| M6   | `garage` answers `tools/list` within 2s; the standard scenario passes through the real MCP connection (or the handler-level fallback, honestly labeled); Lab converges at 40% drop in both apps                                                                                                                                               | `feat(lab): network weather and garage MCP server` |
| M7   | `bun run verify` green including e2e; preview serves with service worker registered, confirmed by Playwright                                                                                                                                                                                                                                  | `feat: PWA, icons, contrast and e2e`               |
| M8   | Final full `bun run verify` passes; `.gitignore` has no rule matching `.kiro`                                                                                                                                                                                                                                                                 | `docs: README and Kiro write-up`                   |

```mermaid
flowchart LR
    M0 --> M1 --> M2 --> M3 --> M4 --> M5 --> M6 --> M7 --> M8
    M0 -.Gate unpassed.-> M0
    classDef gate fill:#1a1a1a,color:#fff,stroke:#888;
    class M0,M1,M2,M3,M4,M5,M6,M7,M8 gate;
```

Milestones run strictly in order (Requirement 1 criterion 3): if a Gate's checks fail, the **next** milestone cannot start. The Builder's only options while blocked are to keep fixing the current milestone, or to write `HUMAN NEEDED:` and wait — there is no "skip ahead" path, unlike the more general "continue other work" language elsewhere in Requirement 2.

### Kiro setup as designed artifacts

**Steering.** Inclusion modes as already authored in `plan/kiro/steering/`:

| File                                                        | Inclusion   | Scope                                                          |
| ----------------------------------------------------------- | ----------- | -------------------------------------------------------------- |
| `product.md`, `tech.md`, `structure.md`, `working-rules.md` | `always`    | Every interaction.                                             |
| `invariants.md`                                             | `fileMatch` | `packages/core/**`, `packages/transport/**`, `tools/garage/**` |
| `svelte-kit-3.md`                                           | `fileMatch` | `apps/**`, `packages/kit/**`                                   |

**Hooks.** Verified against `kiro.dev/docs/hooks.md` and `hooks/types.md` (fetched 2026-11-26):

| Hook                    | Trigger        | Matcher                                                                                                          | Confirmed behavior                                                                                                                                                                                                                                                                                                                                                                                                |
| ----------------------- | -------------- | ---------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `properties-on-save`    | `PostFileSave` | regex on file path: `packages/(core\|transport)/src/.*\.ts$`                                                     | File-trigger matchers are a path regex, not a tool selector — this one is correctly written.                                                                                                                                                                                                                                                                                                                      |
| `freeze-wire-constants` | `PreToolUse`   | **design fix**: `write` (the built-in category tag), not the current `"write\|fs_write\|str_replace\|fs_append"` | See below.                                                                                                                                                                                                                                                                                                                                                                                                        |
| `green-before-stop`     | `Stop`         | none (Stop hooks take no matcher)                                                                                | Exit 0 with no decision = response stays finished; exit 0 printing `{"decision":"block","reason":...}` = one more turn; the script's own 3-try counter in `/tmp` implements the "three tries" rule on top of this, since Kiro itself has no built-in try counter for `Stop`. The script already matches this contract exactly (always exits 0; prints the block decision only while failing and under the limit). |
| `resume-from-progress`  | `SessionStart` | none                                                                                                             | Confirmed: stdout on exit 0 is added to the agent's context.                                                                                                                                                                                                                                                                                                                                                      |

**Finding, matcher fix.** The current matcher `"write|fs_write|str_replace|fs_append"` contains the regex metacharacter `|`, so per the documented matcher-compilation rule it is evaluated **only** as an unanchored regex against the tool ID, not as a selector list — and that regex does not include `delete_file`, which is part of the same built-in write family (the docs' own example anchors it as `^(fs_write|fs_append|str_replace|delete_file)$`). As written, a `delete_file` call against `wire.ts` would not trip the guard. This design corrects the matcher to the bare category tag `write`, which covers the whole write family (present and future) by both its selector and its regex-substring interpretation, and is simpler to maintain. **Apply this fix when `.kiro/hooks/ossuary.json` is copied into place at M0.**

**Finding, hook isolation.** Kiro's own sub-agent documentation (`kiro.dev/docs/custom-agents/subagents.md`) lists "Hook triggers" as **isolated per sub-agent** — not shared with the main session — alongside an open CLI issue (#12163) reporting the reverse direction (a sub-agent's calls checked by the _parent's_ hooks). Whichever direction is accurate, neither reading guarantees the `freeze-wire-constants` `PreToolUse` hook fires for a tool call made by a dispatched `sync-engineer` or `ui-builder` sub-agent. This is exactly why `check-wire-frozen.ts` exists as a hook-independent second line of defense (above): the hook is the fast, interactive deterrent when it fires; the hash check in `verify.ts` is the guarantee.

**MCP settings and the Power.** `.kiro/settings/mcp.json` declares `garage` as a local stdio server, `disabled: true` until the M6 `tools/list` check passes (placed by the Owner per the Finding above). `powers/ossuary-garage/` holds `plugin.json` (all required Agent Plugins fields present: `$schema`, `name`, `version`, `description`, `author`, `keywords`), its own `mcp.json` (same server, `type: "stdio"`, no `disabled` key — the Power's copy runs only once imported into the user's Kiro, independent of the workspace file), and the skill; `.kiro/skills/offline-first-sync/SKILL.md` must stay byte-identical to the Power's copy (Requirement 8 criterion 6).

### Model roles and delegation

This is the central new design surface introduced by Requirement 29.

**Roles.**

| Role          | Agent                                                                         | Model                                                                       | Where defined                       | Tools                                                                                                             | What it may touch                                              |
| ------------- | ----------------------------------------------------------------------------- | --------------------------------------------------------------------------- | ----------------------------------- | ----------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| Builder       | the IDE's active chat agent (no new custom-agent file — see Assumption below) | Owner-chosen Sonnet or Opus, selected live via the IDE's model picker at H3 | n/a                                 | everything the default agent exposes                                                                              | Everything except what it delegates; performs M0 and M8 itself |
| sync-engineer | `.kiro/agents/sync-engineer.md`                                               | Owner-given Haiku id, written into `model:` at M0                           | `read`, `write`, `shell`            | `packages/core/**`, `packages/transport/**`, `tools/garage/**`, `scripts/**`, `docs/protocol.md`, the two ledgers |
| ui-builder    | `.kiro/agents/ui-builder.md`                                                  | same Haiku id                                                               | `read`, `write`, `shell`            | `apps/**`, `packages/kit/**`, `e2e/**`, icon/size scripts, the two ledgers                                        |
| reviewer      | `.kiro/agents/reviewer.md`                                                    | same Haiku id                                                               | `read`, `shell` (no `write` at all) | nothing — read-only by tool list, not just by prompt                                                              |

**Assumption, Builder's identity.** Requirement 24 criterion 2 describes the Owner choosing Autopilot mode and a model directly through the IDE at session start, then pasting the prompt — it does not describe selecting a named custom agent first. This design takes that at face value: the Builder is the IDE's default chat agent running under the Owner's chosen model, not a fourth custom-agent file. The alternative (a `.kiro/agents/builder.md` with its own pinned `model` and `permissions`) was considered and set aside because the requirement's own H3 description doesn't call for it, and because `.kiro/agents/*` writes carry the same approval friction described above regardless of which agent file is involved. **What changes if this assumption is wrong:** if the Owner would rather have zero delegation-approval prompts even in the first few minutes, create `.kiro/agents/builder.md` instead, with the Sonnet/Opus id pinned in `model:` and a `permissions.rules` block mirroring the allow rules below; the Owner then selects it explicitly as the active agent at H3 instead of relying on the model picker.

**Tool-scope hardening.** `reviewer.md` already enforces read-only by omitting `write` from its `tools` array — structurally, not just by prompt. `sync-engineer.md` and `ui-builder.md` currently rely on their system prompts ("Never edit apps or the kit" / "Do not change packages/core") with no enforced `fs_write` boundary at all; this design adds one, since a prompt is advice and a `permissions.rules` entry is enforcement:

```yaml
# added to sync-engineer.md front matter
permissions:
  rules:
    - capability: shell
      match:
        [
          "bun test*",
          "bun run *",
          "bunx tsc*",
          "bunx prettier*",
          "bunx eslint*",
        ]
      effect: allow
    - capability: shell
      match: ["git commit*", "git push*", "rm -rf*"]
      effect: deny
    - capability: fs_write
      match:
        [
          "packages/core/**",
          "packages/transport/**",
          "tools/garage/**",
          "scripts/**",
          "docs/protocol.md",
          ".kiro/evidence.md",
          ".kiro/progress.md",
        ]
      effect: allow
    - capability: fs_write
      match: ["apps/**", "packages/kit/**"]
      effect: deny
```

`ui-builder.md` gets the mirror image (`allow` on `apps/**`, `packages/kit/**`, `e2e/**`; `deny` on `packages/core/**`, `packages/transport/**`). `permissions.rules` capability names (`fs_read`, `fs_write`, `shell`, `subagent`, `mcp`) are distinct from `tools` selector names (`read`, `write`, `shell`) — both fields are needed; `tools` decides what the agent can see at all, `permissions` decides what it may do with it (`kiro.dev/docs/custom-agents/configuration-reference.md`).

**Delegation protocol.**

1. The Builder reads the task from the Component_Spec's `tasks.md`, resolving the files, requirements, and (if any) Property numbers it names.
2. It dispatches to the one named Sub_Agent for that milestone (Requirement 23 criterion 1) with: the task id and text, the spec path, the exact file globs in scope, the command that proves completion (e.g. "run `bun test packages/core` and show the summary line"), and a reminder of what it must not touch.
3. On return, the Builder does **not** tick `tasks.md` or update `progress.md` from the Sub_Agent's self-report alone. It independently re-reads the changed files and re-runs (or reads the already-run output of) the task's defined check itself, in its own session — this is Requirement 29 criterion 11's Gate-level rule ("leave the Gate unpassed when only a Sub_Agent has reported the result") applied at the task level too, and it is the Builder, never the Sub_Agent, that ticks the box and writes the suggested commit message (Requirement 4 criterion 3; Requirement 24 criterion 2's `tasks.md`/`progress.md` ownership).
4. **Turn-limit handling.** The IDE does not expose a `SubagentStop` hook (that trigger is CLI V3 only per `hooks/types.md`), so the Builder cannot intercept a stalled sub-agent via a hook; it must judge from the returned message and the observed repo state. If the Sub_Agent's own account and the repo state disagree, or the task is plainly unfinished, the Builder re-dispatches once with a narrower scope (smaller file list, more explicit steps). If a second narrowed attempt still does not produce an independently-verified pass, the Builder does **not** quietly finish the work itself — Requirement 23 criterion 1 assigns M1-M7 coding to the named Sub_Agent, not to the Builder — so it writes `HUMAN NEEDED:` naming the stuck task and what was tried, and continues other independent work if any remains (bounded by the strict Gate order above).

**Unattended approval — how delegated calls run without a person.** Per `kiro.dev/docs/custom-agents/subagents.md` and `permissions.md` (both fetched 2026-11-26): every sub-agent tool call is checked against **both** the sub-agent's own rules and the parent session's policy, and the stricter result wins; if the parent's policy has no rule for a call, Kiro prompts even when the sub-agent's own rules allow it. Because the Builder has no custom-agent file of its own (the Assumption above), its "policy" is whatever is already in the user- or workspace-scoped `permissions.yaml` plus approvals already granted this session. In practice this means: the **first** time each Sub_Agent attempts one of its own allowed shell patterns, Kiro will likely still prompt once, since the parent has no standing rule for it yet. This is why the Owner stays present through the opening minutes of M0 (above): the natural, lowest-friction fix in the IDE is for the Owner to choose "Always allow → This workspace" the first time each pattern is asked (`bun test*`, `bun run *`, `bunx tsc*`, `bunx svelte-check*`, `bunx prettier*`, `bunx eslint*`, `git status*`, `git diff*`, `bun run verify*`, and the three `subagent` start prompts). Kiro writes each accepted rule to `~/.kiro/workspace-roots/<hash>/permissions.yaml` itself; after that one-time pass, the rest of the build runs the same patterns unattended. No hand-written YAML and no extra agent file are required under this design.

**The M0 smoke test (Requirement 29 criterion 6).** Once all three Sub_Agent files have their `model:` field set, the Builder delegates one small, safe, read-only task to each — chosen to match an already-allowed shell pattern so the run itself also answers "did this proceed without a person":

| Sub_Agent     | Task                                        | Matches its own allow rule |
| ------------- | ------------------------------------------- | -------------------------- |
| sync-engineer | Run `bunx prettier --version` and report it | `bunx prettier*`           |
| ui-builder    | Run `bunx prettier --version` and report it | `bunx prettier*`           |
| reviewer      | Run `git status` and report it              | `git status*`              |

For each, the Builder records in the Evidence_File: the `model` id from that agent's front matter; whether Kiro accepted the run (no "Invalid model" error, no unavailable-model error); the model Kiro reports for the run, or literally "not reported" if nothing surfaces it (this is the expected, honest outcome today — see the Finding below); and whether the one allowed command ran without a person approving it.

```mermaid
flowchart TD
    Start["M0: all 3 agent files have model: set"] --> Smoke["Model_Smoke_Test:\none read-only task per Sub_Agent"]
    Smoke -->|accepted, Haiku reported| Confirmed["Confirmed on Haiku —\nuse in-IDE delegation for that agent"]
    Smoke -->|rejected, wrong model reported,\nor 'not reported'| Rung1["Not confirmed —\nrecord in Evidence_File"]
    Rung1 --> Rung2["Fallback rung 1:\nkiro-cli chat --v3 --agent <name>\n--model <haiku-id> --no-interactive\n--trust-all-tools '<task>'\n(runs <name> as a TOP-LEVEL CLI agent,\nnot an in-process sub-agent)"]
    Rung2 -->|succeeds| UseCliRoute["Route that agent's remaining\ndelegated work through the CLI\nfor the rest of the build"]
    Rung2 -->|CLI also fails\n(auth, model rejected, or an\nIDE-only feature is needed)| Rung3["Fallback rung 2:\nHUMAN NEEDED —\nask the Owner to fix the CLI route,\nor explicitly approve running that\nSub_Agent's work on the Builder's\nown Sonnet/Opus model, write-up\nadjusted to disclose it"]
    Confirmed --> Continue["Continue the build"]
    UseCliRoute --> Continue
    Rung3 -->|Owner answers| Continue
```

**Fallback ladder, evaluated.**

- _Rung 0 — in-IDE sub-agent invocation._ The expected path. Whether the IDE actually applies a sub-agent's `model` field is **unverified**: the configuration reference documents the field and warns "if the model is unavailable, the first prompt can fail instead of falling back," but the sub-agents page is silent on whether this applies when the agent runs _as_ a sub-agent rather than as the primary agent, and a closed GitHub issue (kirodotdev/Kiro #6637) reports the IDE once rejecting a custom sub-agent's `model` with "Invalid model" while the CLI honored the same field — closed as a duplicate of an unrelated issue, never confirmed fixed. The Model_Smoke_Test exists specifically to settle this empirically for this build rather than assume either way.
- _Rung 1 — `kiro-cli` as a fresh top-level agent._ `kiro-cli` 3.5.0 is installed on this machine. The command is:
  ```
  kiro-cli chat --v3 --agent sync-engineer --model <haiku-id> --no-interactive --trust-all-tools "<task text>"
  ```
  This is a materially different, and stronger, route than re-trying the same in-process delegation: per the sub-agents doc, "a sub-agent's own `allow` rules take effect only when that agent runs as the top-level agent, for example with `kiro-cli chat --agent <name>`" — which is exactly this invocation. Passing `--model` explicitly also removes any doubt about which model ran, since an explicit CLI flag is confirmed to override an agent's configured model. **What is lost on this route:** property-test status tracking and the `tasks.md` "Start task" execution history are IDE-only surfaces (`kiro.dev/docs/specs/correctness.md`; `plan/sources/kiro.md` section 7) and do not update from a CLI run — the Builder must read the CLI run's own test output and tick `tasks.md` itself, which it already does for every task regardless (no new gap). Headless auth needs a stored login or a Pro-or-above `KIRO_API_KEY` (a stored login already answers `kiro-cli chat --list-models` on this machine without prompting, confirmed 2026-11-26, but the Owner should not assume this holds unattended without checking). If the task needs `garage` over MCP, add `--require-mcp-startup` so a missing server fails fast instead of silently proceeding without it. One benefit this route gains back: a fresh CLI V3 session **does** load the workspace's own `.kiro/hooks/*.json` (confirmed, `kiro.dev/docs/cli/headless.md`), so the `properties-on-save` and `freeze-wire-constants` hooks actually apply to this run, unlike the isolation concern for in-process sub-agents.
- _Rung 2 — HUMAN NEEDED._ If the CLI route also fails (model rejected there too, no working auth, or the specific task genuinely needs an IDE-only feature), the Builder writes `HUMAN NEEDED:` and waits for that Sub_Agent's thread specifically. Per Requirement 29 criteria 7-8, it does **not** silently run that agent's remaining work on its own Sonnet/Opus model; it only does so after the Owner explicitly says so, and then records every such use in the Evidence_File and marks it in the Write_Up as "configured for Haiku, not confirmed" (Requirement 29 criterion 17).

A Sub_Agent that fails the smoke test keeps that status (not confirmed) for the rest of the build (Requirement 29 criterion 8) — the ladder is walked once per Sub_Agent, at M0, not re-attempted per task.

---

### Progress and evidence ledgers

| File                                          | Format                                                                                                                                                   | Update rule                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| --------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `.kiro/progress.md`                           | One heading, then free text: current milestone, last finished task, next task, last Gate's suggested commit message, blockers, any `HUMAN NEEDED:` lines | Rewritten after every task (Requirement 4 criterion 1); the `SessionStart` hook prints it verbatim.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `.kiro/evidence.md`                           | One heading, then an **append-only** log with a `## Decisions` section plus dated bullet entries                                                         | Never rewritten, only appended (Requirement 4 criterion 5). Every number that later appears in the README, the Write*Up, or the Submission_Pack must trace to one of these lines (Requirement 22 criterion 1) — including, per Requirement 29 criteria 3 and 16-17, the exact model id string the Owner gave for the Builder and for the Sub_Agents, and the Model_Smoke_Test's own observed-vs-configured result for each Sub_Agent. The Write_Up and README are mechanically generated \_from* this file at M8 (`release-finish` tasks 4.2-4.3), not written independently of it. |
| `.kiro/wire.sha256`                           | One hex line                                                                                                                                             | Written once when `wire.ts` is created; rewritten only inside a sanctioned unfreeze window, in the same change that bumps the protocol version (Requirement 5 criterion 2).                                                                                                                                                                                                                                                                                                                                                                                                         |
| `.kiro/specs/ossuary-full-build/.config.kiro` | One-line JSON, already present                                                                                                                           | Not touched by this design.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |

---

### Deployment

|                                     | `ossuary-visits`                            | `ossuary-tally`                |
| ----------------------------------- | ------------------------------------------- | ------------------------------ |
| Package directory                   | `apps/visits`                               | `apps/tally`                   |
| Base directory                      | unset (repo root)                           | unset                          |
| Build command (from `netlify.toml`) | `bun run --filter visits build`             | `bun run --filter tally build` |
| Publish directory                   | `apps/visits/build`                         | `apps/tally/build`             |
| `BUN_VERSION`                       | `1.4.5` (from `bun --version`)              | `1.4.5`                        |
| SPA fallback                        | `static/_redirects`: `/*  /index.html  200` | same                           |

Both sites are created from the one repository (Requirement 24 criterion 4) and redeploy on every push to `main` (Requirement 24 criterion 7). If Netlify refuses a second site on the Owner's plan, the fallback is Owner-performed: `netlify login`, then `netlify deploy --dir apps/tally/build --prod` after a local `bun run --filter tally build` (Requirement 24 criterion 5; the Netlify CLI is not installed on this machine today, so that install is itself part of the fallback).

### Human hand-off protocol

The table below is `plan/human-checklist.md`'s H1-H14, revised where the model-role change and the permissions Finding above touch it. Unchanged steps are omitted for brevity; see the Plan file for the rest.

| ID                              | Revision                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | Why                                                                                                               |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| H2 (clone)                      | Add: also copy `plan/kiro/settings/mcp.json` to `.kiro/settings/mcp.json` by hand, in this same terminal session, before ever opening Kiro.                                                                                                                                                                                                                                                                                                                                                                                           | `.kiro/settings/` writes are hard-denied to any agent, always (Finding above); there is no agent-side path, ever. |
| H3 (start Autopilot)            | Choose the Sonnet or Opus model directly in the IDE's picker (Requirement 24 criterion 1's credit check happens first). Paste the **revised start prompt** below, which now names that model and the Haiku id `/model` lists for the Sub_Agents (Requirement 24 criterion 2). Stay present for the first few minutes: Kiro will ask you to approve a handful of file-write prompts while M0 places `.kiro/agents/*` and `.kiro/hooks/*` — approve each with "Always allow → This workspace." This is expected, not a sign of trouble. | Requirement 29 criteria 3-4; the approval-prompt Finding above.                                                   |
| H6 (install Power)              | Unchanged, plus: at the same moment, when progress.md says `HUMAN NEEDED: flip garage to enabled (tools/list check passed)`, flip `"disabled": true` to `false` for `garage` in `.kiro/settings/mcp.json` by hand.                                                                                                                                                                                                                                                                                                                    | Same hard-deny as H2; this is the only other write that needs it.                                                 |
| all others (H1, H4, H5, H7-H14) | Unchanged.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | Not affected by the model-role change.                                                                            |

**Revised start prompt for H3:**

> Read `.kiro/specs/ossuary-full-build/requirements.md`, `design.md` and `tasks.md`, then the six Component_Specs they point to. Start at M0 and work through every milestone in order. Do not ask me questions; follow `.kiro/steering/working-rules.md` for every decision. You are the Builder, the main agent, running on **\<main-agent-model-id\>**. Delegate `packages/core` and `packages/transport` work to the `sync-engineer` agent, `packages/kit`/apps/Lab work to `ui-builder`, and every gate review to `reviewer`; each of those three runs on **\<haiku-model-id\>** — set that exact id into each of their front-matter `model:` fields the first time you create or touch their files, and record it in the Evidence_File. After each task, tick it in the spec's `tasks.md` and update `.kiro/progress.md`. I'll stay at the keyboard for the first few minutes to approve the file-write prompts Kiro raises for `.kiro/agents` and `.kiro/hooks` — expected, not a problem. After that, stop only at a gate that needs me (the progress file will say "HUMAN NEEDED"), or when M8 is done. I've already placed `.kiro/settings/mcp.json` myself, and flipping `garage`'s `disabled` flag there is mine to do too — ask for that by name instead of trying to edit the file.

**Assumption** (resolves open item 16): the prompt now points at the umbrella spec first, since Requirement 2 criterion 1 ranks "the spec being executed" above the Plan. If the Owner prefers the original `plan/README.md` / `plan/milestones.md` entry point, drop that one clause.

### Cut-line mechanics

Requirement 7 criterion 3 fixes the order (soak script, then `qr-large`, then Lab sliders, then the dark-mode Contrast_Test) and the trigger is now the Owner's own statement that the build is behind, not a passed calendar date (Open item 4a; the Plan's "Tue 24 Nov noon" trigger has already passed). Dropping `qr-large` touches `wire.ts` because profile values live there (Open item 4b) — this design's position: **hide the profile from the picker, the tests, and Journey step J6 rather than remove the constant**, since removing it is a wire change requiring a protocol bump for no behavioral gain, while hiding it is a pure UI/test change outside the frozen file. Record which items were dropped and why in the Evidence_File (Requirement 7 criterion 4); the Progress_File's final report lists them (Requirement 18 criterion 8).

### Repository-level submission checks

A short checklist a script can run on demand, distinct from any Gate (these matter at submission time, not per milestone):

| Check                                                                                                   | Command/assertion                                                             |
| ------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| `.kiro` tracked, never ignored                                                                          | `git check-ignore .kiro/progress.md` prints nothing                           |
| No commit before 30 Oct 2026                                                                            | `git log --format=%cI` has no entry earlier than that date                    |
| MIT `LICENSE` at root, holder Michael Obubelebra Amachree, year 2026                                    | file exists, content matches                                                  |
| Two separate app folders                                                                                | `apps/visits/` and `apps/tally/` both exist as independent SvelteKit projects |
| No `.kiro/unfreeze` present                                                                             | `test ! -f .kiro/unfreeze`                                                    |
| `Third_Party_File` lists every runtime dependency + the starter template + copied shadcn-svelte sources | generated by `scripts/third-party.ts`, Requirement 18 criterion 5             |

---

## Components and Interfaces

Artifacts this design owns directly (not already specified inside a Component_Spec):

| Artifact                                                      | Job                                                                              | Owner (who writes it)                                                         |
| ------------------------------------------------------------- | -------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| `scripts/verify.ts`                                           | Runs the pipeline table above, prints the result table, aggregates the exit code | Builder, at M0                                                                |
| `scripts/check-wire-frozen.ts`                                | Hash-guards `wire.ts` independent of the hook                                    | Builder, at M0 (first write), sync-engineer (bootstraps the hash in task 1.2) |
| `scripts/sizes.ts`                                            | Reads each app's `build/`, prints gzip sizes against the Requirement 21 budgets  | ui-builder, M7                                                                |
| `scripts/make-icons.ts`                                       | Renders PWA icons with `sharp`                                                   | ui-builder, M7                                                                |
| `scripts/third-party.ts`                                      | Generates `THIRD_PARTY.md` from installed `package.json`s                        | Builder, M8                                                                   |
| `.kiro/hooks/ossuary.json` + 2 scripts                        | The four hooks, with the matcher fix above                                       | Builder, M0 (Owner approves the writes)                                       |
| `.kiro/agents/{sync-engineer,ui-builder,reviewer}.md`         | The three Sub_Agents, with the added `fs_write` scoping and `model:` field       | Builder, M0 (Owner approves the writes)                                       |
| `.kiro/settings/mcp.json`                                     | The `garage` MCP server declaration                                              | **Owner**, before H3 and again at M6                                          |
| `powers/ossuary-garage/`                                      | The redistributable Power                                                        | Builder (copies from `plan/kiro/power/`)                                      |
| `e2e/two-devices.spec.ts`, `playwright.config.ts`             | The two-browser convergence test                                                 | ui-builder, M7                                                                |
| `.kiro/progress.md`, `.kiro/evidence.md`, `.kiro/wire.sha256` | The three ledgers                                                                | Builder, continuously                                                         |

### The two-browser end-to-end test

```mermaid
sequenceDiagram
    participant A as Context A
    participant B as Context B
    A->>A: Create circle, read pairing link
    B->>B: Open pairing link, join
    A->>A: Add a patient / entry
    B->>A: Ask (Text tab)
    A->>B: Answer (Text tab)
    B->>B: Record appears
    B->>B: Add a second patient / entry
    A->>B: Ask (Text tab)
    B->>A: Answer (Text tab)
    A->>A: Record appears
    Note over A,B: Lists now equal both directions.\nFail on any console error or\nany request to a non-same-origin host.
```

This is `release-finish` Property 3's test, detailed here only to show where Requirement 19 criterion 4, Requirement 20 criteria 3-4 (same-origin only), and the umbrella corollary property (below) attach to one concrete run.

---

## Data Models

**Progress_File record (conceptual, not a schema — it is prose).** Current milestone; last finished task id; next task id; last Gate's suggested commit message; zero or more `HUMAN NEEDED:` lines; at M8, the final report (what was built, what was cut, which Unknown_Items are still open, the exact commands the Owner needs next).

**Evidence_File entry (conceptual).** A dated bullet under one of: `Decisions`, property-test failures (with the shrunk counterexample and the fix), hook firings (with a real log line), build sizes, scan rates, agent/model records (Requirement 29), anything surprising about Kiro.

**Verify step-result record**, the shape `scripts/verify.ts` aggregates over (used by Correctness Property 2 below):

```
{ step: string, result: "pass" | "fail" | "skip", seconds: number }
```

**`.config.kiro`** (already present, untouched by this design): `{"specId": "...", "workflowType": "requirements-first", "specType": "feature"}`.

---

## Correctness Properties

_A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees._

This kind of testing applies to parts of this design — the pieces with a genuine varying input space (file content, repeated operations, a vector of pass/fail outcomes) — but most of this umbrella spec is process, documentation content, and human/device actions, which the prework above found not testable as properties. The four below are the ones that are new at the umbrella level and are not already owned, under a different number, by one of the six Component_Specs. A fifth category — single-state repository facts such as ".gitignore never matches `.kiro`" or "no commit predates 30 Oct 2026" — is listed separately afterward as repository invariants, because those are checked once against the one real repository, not exercised over a generated range of inputs, and labeling them as iterated properties would overstate what the check does.

### Property 1: The M0 spec copy is idempotent and leaves the umbrella spec alone

_For any_ starting state of `.kiro/specs` that already contains `ossuary-full-build`, and _for any_ number of times the M0 copy step is run (once, or repeated after an interruption), the result holds exactly the six Component_Specs plus `ossuary-full-build`, and `ossuary-full-build`'s own files are byte-identical to before every run.

**Validates: Requirements 1.4, 1.5**

### Property 2: Verify's exit code is the aggregation of its own step results

_For any_ vector of per-step outcomes (`pass`, `fail`, or `skip`) that `scripts/verify.ts` records across its steps, the script's own exit code is `0` if and only if no step's outcome is `fail`.

**Validates: Requirements 9.3, 9.4, 9.5**

### Property 3: The frozen-wire guard rejects any content, from any caller

_For any_ byte content and _for any_ tool or agent attempting to write it to `packages/core/src/wire.ts` while that file exists and `.kiro/unfreeze` does not, the file's content is unchanged afterward (enforced redundantly by the `PreToolUse` hook when it fires, and unconditionally by `check-wire-frozen.ts` on the next verify run).

**Validates: Requirements 5.1, 5.5, 29.13, 29.14**

### Property 4: Exchanging through any one of the three transports converges two replicas

_For any_ two replicas and _for any_ one of the three Transports (QR, File, SMS text) used as the sole carrier for a full request/response exchange, both replicas hold the same digest afterward. This is stated as a composition of already-proven component properties — `sync-core` Property 8 (Delta completeness) together with `transport-and-kit` Properties 3-4 (QR), 6 (File), and 7-8 (SMS) — rather than new independent logic; see Testing Strategy for why it is realized as one integration example per transport rather than a fresh 100-iteration test.

**Validates: Requirements 19.1, 19.2, 19.3, 19.6**

### Repository invariants (checked by assertion, not by generated input)

| Invariant                                                                                                   | Checked by                                          | Requirement |
| ----------------------------------------------------------------------------------------------------------- | --------------------------------------------------- | ----------- |
| No line in `.gitignore` matches `.kiro` or any path under it                                                | `git check-ignore .kiro/progress.md` prints nothing | 3.7, 28.3   |
| No commit predates 30 Oct 2026                                                                              | scan of `git log --format=%cI`                      | 28.5        |
| `LICENSE` present, MIT, correct holder and year                                                             | file read                                           | 8.9, 28.2   |
| Two independent app folders exist                                                                           | directory check                                     | 28.4        |
| `.kiro/unfreeze` absent at the moment any Gate is marked passed                                             | file-absence check                                  | 5.5         |
| `THIRD_PARTY.md` lists every runtime dependency, the starter template, and the copied shadcn-svelte sources | generated-and-diffed against `package.json`s        | 18.5        |

---

## Error Handling

| Situation                                                                            | Handling                                                                                                                                                                                                                                                                                                                     |
| ------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A Gate's checks fail                                                                 | Fix and re-run within the same milestone; the next milestone cannot start regardless (Requirement 1.3) — there is no skip-ahead path. Log the fix in the Evidence_File (Requirement 2.3). If stuck, `HUMAN NEEDED:` naming the failing check, while continuing any other work the strict Gate order still allows.            |
| A device-dependent Unknown_Item (J5 SMS-link-from-installed-PWA; J6 QR capture rate) | Not automatable by design — these are Requirement 25's Owner-run Journey steps, outside every Gate M0-M8. The README/Write_Up mark the figure "to be measured" until the Journey records it (Requirement 22.1, 25.10).                                                                                                       |
| A pinned tool version drifts                                                         | Requirement 1 criterion 6's starting-state check already catches a Bun mismatch before M0 starts. TypeScript stays pinned at `^6.0.3` in `package.json`; `verify.ts` can grep `bun.lock` for a stray `7.` and fail if found, but the version range itself is the primary guard — no separate check is warranted beyond that. |
| A hook never fires, or is skipped for a Sub_Agent's call                             | Record it in the Evidence_File and run `bun run verify` by hand (Requirement 8.10) — already covered, additionally, by `check-wire-frozen.ts` for the one case that matters most (the frozen file).                                                                                                                          |
| A Sub_Agent cannot be confirmed on Haiku                                             | The fallback ladder above (CLI rung, then HUMAN NEEDED); never a silent switch to another model (Requirement 29.7-29.8).                                                                                                                                                                                                     |
| `.kiro/agents/*` or `.kiro/hooks/*` write is denied or stalls with no one present    | The Builder cannot resolve this itself (Finding above); it writes `HUMAN NEEDED:` naming the exact file and continues whatever M0 sub-steps do not depend on it (steering, docs, app scaffolds).                                                                                                                             |
| `@vite-pwa/sveltekit` 2.0.4 fails to build with SvelteKit 3.4.0                      | Switch to the built-in `src/service-worker.ts` with the `$service-worker` module and a hand-written precache list; record the change in `docs/` and the Evidence_File (Requirement 17.10) — mechanics owned by `release-finish`'s design.                                                                                    |

---

## Testing Strategy

**Dual approach, same as every Component_Spec:** unit/example tests for specific scenarios and edge cases; property tests for universal behavior; manual checks for anything only a person or a real device can verify. At the umbrella level:

| Kind                             | What                                                                                                                                                                             | Realized as                                                                                                                                                                                                                                                                    |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Property (umbrella, this design) | Properties 1-4 above                                                                                                                                                             | `fast-check`, `bun test scripts` (Properties 1-2), a small harness around `check-wire-frozen.ts` with random byte content (Property 3), one integration example per transport rather than a full generated suite for Property 4, for the cost-effectiveness reason given there |
| Property (component-owned)       | `sync-core` 1-14, `transport-and-kit` 1-8, `visits-app` 1-5, `tally-app` 1-5, `garage-and-lab` 1-5, `release-finish` 1-3                                                         | Each Component_Spec's own suite; not restated or renumbered here                                                                                                                                                                                                               |
| Example/edge-case                | 12h-accept / >24h-reject clock drift boundary; the starting-state checks; the Model_Smoke_Test's three fixed read-only commands; the nine suggested-commit-message length checks | One-shot assertions, run once per occurrence, not generated                                                                                                                                                                                                                    |
| Repository invariant             | The six checks in the table above                                                                                                                                                | Run on demand and at M8; not iterated                                                                                                                                                                                                                                          |
| Manual, device-only              | Journey J1-J10; the cold-start timing; the SMS-link-from-installed-PWA check; screenshots, video, posts                                                                          | Requirement 25's human checklist; never a Gate check                                                                                                                                                                                                                           |

**The Model_Smoke_Test and fallback ladder are themselves tests of this design**, not of application code: they exist to determine, empirically and once, which of Rung 0 / Rung 1 / Rung 2 the rest of the build actually uses for each Sub_Agent — a result this design cannot predict from documentation alone, which is exactly why Requirement 29 asks for a smoke test instead of an assumption.
