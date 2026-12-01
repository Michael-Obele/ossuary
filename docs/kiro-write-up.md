# How Ossuary uses Kiro

## What Ossuary is

Ossuary is a local-first app skeleton. Two phones share their records in encrypted packets, carried by an animated QR code, a file or SMS text. There is no server and no account. Two apps run on the same packages: Visits, a visit log for a community health worker with demo data only, and Tally, a market trader's ledger that stores money in whole kobo.

## The honest account

The specs were written ahead of the build, in a planning phase, and copied into `.kiro/specs`. The model that ran each session is not recorded. The Haiku model ID was never provided, so the evidence file cannot name it. The record of this is in `.kiro/evidence.md`, under "Decisions" and each milestone heading.

Most of the build ran in Kiro worker sessions, one session per task group. The milestone summaries in `.kiro/evidence.md` say so for M2 to M7. The three custom agents in `.kiro/agents` were not seen running in any milestone. The Kiro CLI ran once, headless, for the soak in M6.

Each milestone has a written spec, checks that were run, and a summary in the evidence file.

## Feature by feature

| Kiro feature      | What happened                                                                                                                                                                                                                                                                                                                    | Where to check                                                   |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| Specs             | Six spec folders (`sync-core`, `transport-and-kit`, `visits-app`, `tally-app`, `garage-and-lab`, `release-finish`) were copied into `.kiro/specs`. Tasks were ticked in `tasks.md`. The M2 review fix pass redid parts of tasks 13.3 to 13.5.                                                                                    | `.kiro/evidence.md`, "Milestone M2 summary"                      |
| Steering          | Six steering files in `.kiro/steering`, including `svelte-kit-3.md` for the SvelteKit 3 differences. The evidence file does not record a specific mistake that a steering file prevented.                                                                                                                                        | `.kiro/steering/`                                                |
| Hooks             | Hook config in `.kiro/hooks/ossuary.json`, with `freeze-wire.sh` and `green-before-stop.sh`. No hook firing is recorded in the evidence. In M1, a shell append and a write-tool edit to the frozen `wire.ts` were not blocked by the hook. The hash guard `scripts/check-wire-frozen.ts` caught both, and the file was restored. | `.kiro/evidence.md`, "Task 11.2" and "Task 11.3"                 |
| Property tests    | Fourteen properties in the sync core, with fast-check. Task 11.6 found a real counterexample: two operations shared one device sequence number with different content, so the generator was changed to make one operation per sequence number. M4 found that a date rule accepted 2020-02-30, and a calendar check was added.    | `.kiro/evidence.md`, "Milestone M1 entries" and "Milestone M4"   |
| Garage MCP server | `tools/garage` exposes three tools, `cluster`, `chaos` and `sync`, over stdio. Its handler tests pass. A live check from inside Kiro is still open: it waits on the owner to enable the server in `.kiro/settings/mcp.json`.                                                                                                     | `.kiro/evidence.md`, "Gate M6 summary"                           |
| Power             | `powers/ossuary-garage` holds `plugin.json`, `mcp.json` and the `offline-first-sync` skill. The plugin is not checked against the remote schema. Keyword activation is not recorded.                                                                                                                                             | `.kiro/evidence.md`, "Task 6.4"                                  |
| Review workers    | Read-only review passes found real issues. In M2, review finding H1 showed that a file cut on a record boundary is a valid shorter file. In M3, the review found no component tests.                                                                                                                                             | `.kiro/evidence.md`, "Milestone M2 summary" and "Gate M3 review" |

## Three numbers

- 27 of 27 soak tests passed, at 5000 runs each for 18 property test files, in 225.1 seconds.
- 14 properties are covered by property tests in the sync core.
- 0 hook firings are recorded in the evidence file.

## What Kiro made easier

- Property tests found a real generator bug and a real date bug early, with a shrunk case to read.
- The garage server gives the sync engine a simulated cluster to test in code, with no device.

## What Kiro made harder

- No hook firing is recorded, and the hash guard was the control that caught the edits to `wire.ts`.
- Playwright 1.65.1 expected Chromium 1255, which was not cached. The tests ran on the cached Chromium 1248 through `executablePath`.

## What we would do differently

- Confirm that hooks fire in the session that does the work, before relying on them, and log each firing.
- Write the report summary to the cap from the start.
- Record the model ID with each session. The evidence file marks it as not recorded.
