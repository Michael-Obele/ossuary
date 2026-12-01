# Requirements Document

## Introduction

Three things that let a person or an agent see and test the sync engine under bad network conditions: the Network Weather component and `/lab` route (for people), the garage MCP server (for agents), and the Kiro power and soak script that package them. They run the real `@ossuary/core` and `@ossuary/transport`, not a mock.

## Requirements

### Requirement 1: Simulated cluster

**User Story:** As a tester, I want a few simulated devices I can write to and compare.

#### Acceptance Criteria

1. THE `SimCluster` SHALL hold N replicas (2 to 8) on `MemoryStore`, each with its own device id and an injectable clock, sharing one circle key.
2. THE `SimCluster` SHALL support `write`, `remove` on any replica, `digest` of any replica, and `converged()` which is true when every replica has the same digest.
3. THE `SimCluster` SHALL send requests and responses as real sealed chunks through a `SimNetwork`.
4. THE `SimCluster` and `SimNetwork` SHALL be seedable so a run can be replayed exactly.

### Requirement 2: Simulated network

**User Story:** As a tester, I want to drop, repeat, shuffle and cut packets.

#### Acceptance Criteria

1. THE `SimNetwork` SHALL take `drop`, `duplicate` and `reorder` as percentages from 0 to 100 and apply them to every chunk.
2. THE `SimNetwork` SHALL support `partition(groupA, groupB)` that blocks all chunks between the groups and `heal()` that removes every partition.
3. WHEN a chunk is dropped, THE `SimNetwork` SHALL count it; THE counts of sent, dropped, duplicated and delivered chunks SHALL be readable.
4. WHEN a run uses a fixed seed, THE sequence of drops, duplicates and reorders SHALL be identical on every run.

### Requirement 3: Garage MCP server

**User Story:** As an agent, I want to test the sync engine myself.

#### Acceptance Criteria

1. THE server SHALL be `tools/garage/src/server.ts`, using `tmcp`, `@tmcp/adapter-valibot` and `@tmcp/transport-stdio`, with an `instructions` field that explains the three tools and a standard scenario.
2. THE server SHALL expose exactly three tools, each with an `action` enum: `cluster` (`create`, `reset`, `status`, `write`, `remove`), `chaos` (`set`, `partition`, `heal`, `status`), `sync` (`exchange`, `settle`, `digest`, `assert_converged`).
3. WHEN `sync` is called with `exchange`, THE server SHALL run one request and response between two named replicas through the chaos settings and return the apply report.
4. WHEN `sync` is called with `settle`, THE server SHALL run exchanges between all pairs until no replica changes or a round limit (default 50) is reached, and return the round count.
5. WHEN `sync` is called with `assert_converged`, THE server SHALL return `{ converged, digests, differences }` where `differences` lists up to 10 field entries that differ.
6. THE server SHALL validate every input with Valibot and return a plain error message for bad input, never a stack trace.
7. THE server SHALL answer `tools/list` over stdio within 2 seconds of start.

### Requirement 4: Network Weather component

**User Story:** As a viewer, I want to watch two devices converge while packets misbehave.

#### Acceptance Criteria

1. THE `NetworkWeather` component SHALL show two simulated devices side by side with the host app's collections and its demo generator, and a strip between them where packets travel.
2. THE component SHALL provide sliders for drop, duplicate and reorder (0 to 100), a "Cut the link" toggle (partition), buttons "Add a record on A" and "Add a record on B", a seed field, a Run button and a Reset button.
3. WHEN packets travel, THE component SHALL draw each as a small bone-white tile that fades when dropped, doubles when duplicated, and swaps position when reordered.
4. THE component SHALL show each device's state digest (first 6 hex characters) and a clear "Both devices agree" or "Devices differ" status using words and an icon.
5. WHEN the link is restored and the run finishes, THE devices SHALL agree.
6. THE component SHALL respect `prefers-reduced-motion` by showing counts instead of moving tiles.
7. THE `/lab` route SHALL use a near-black theme with monospace labels in both apps and link to the repo.

### Requirement 5: Power and skill

**User Story:** As a Kiro user, I want to install the testing tools with one folder.

#### Acceptance Criteria

1. THE power SHALL live in `powers/ossuary-garage/` with `plugin.json`, `mcp.json` and `skills/offline-first-sync/SKILL.md`, valid for the Agent Plugins format.
2. THE same skill SHALL be present at `.kiro/skills/offline-first-sync/SKILL.md`.
3. THE `.kiro/settings/mcp.json` entry for `garage` SHALL be enabled once the server passes its tools/list check.

### Requirement 6: Soak (cut-line item)

**User Story:** As the owner, I want to leave a long random test running.

#### Acceptance Criteria

1. THE `scripts/soak.ts` script SHALL run the core properties with `FC_NUM_RUNS` defaulting to 5000 and random partitions through `SimNetwork`, print a summary, and exit 1 on any failure with the shrunk counterexample.
2. WHERE the Kiro CLI is installed, THE owner MAY run it headless with `kiro-cli chat --v3 --no-interactive --trust-all-tools "Run bun run soak and fix any failure in packages/core, then rerun."` and the result SHALL be recorded in `.kiro/evidence.md`.
