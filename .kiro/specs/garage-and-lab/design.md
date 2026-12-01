# Design Document

## Overview

`SimCluster` and `SimNetwork` live in `packages/core/src/sim.ts` (exported from `@ossuary/core`) because both the kit and the garage server need them and they depend only on core. The kit's `NetworkWeather` draws a `SimCluster` of two replicas. The garage server drives a `SimCluster` of 2 to 8.

#[[file:docs/protocol.md]]

## Components and interfaces

| Piece | Where | Job |
| --- | --- | --- |
| `SimNetwork` | `packages/core/src/sim.ts` | A queue of in-flight chunks per directed pair; seeded random for drop, duplicate and reorder; partitions; counters |
| `SimCluster` | same | N replicas, `write`, `remove`, `exchange(a, b)` (request, response, apply, both through the network), `settle(maxRounds)`, `digest(i)`, `converged()` |
| `seededRandom(seed)` | same | Small deterministic generator (mulberry32 or similar) so runs replay |
| `NetworkWeather.svelte` | `packages/kit/src/components/` | Draws two devices and the strip; owns the animation loop; takes `collections`, `demo(seed, now)` and `names` as props |
| `server.ts` | `tools/garage/src/` | tmcp server over stdio; `instructions` string; three tools |
| `tools/*.ts` | `tools/garage/src/tools/` | One file per tool: `cluster.ts`, `chaos.ts`, `sync.ts`, each validating with Valibot and switching on `action` |
| `check-list.ts` | `tools/garage/scripts/` | Starts the server, sends one `tools/list` request over stdio, prints the tool names, exits 1 on failure |
| `plugin.json`, `mcp.json`, `SKILL.md` | `powers/ossuary-garage/` | The power |
| `soak.ts` | `scripts/` | Long random run |

The garage server keeps one cluster in memory per process. `cluster create` takes `{ replicas, seed, demo: 'visits' | 'tally' | 'none' }`. With demo data it writes through the same `writeRecord` path as the apps, using small hand-written fixtures inside the tool (no faker) so the server starts fast. Tool outputs are short JSON text; digests are shortened to 8 hex characters.

`chaos set` takes `{ drop, duplicate, reorder }` as numbers 0 to 100. `chaos partition` takes two arrays of replica indexes. `sync exchange` takes `{ from, to }` and returns the apply report. The `instructions` string includes this standard scenario: create 3 replicas with demo data; partition replica 2 from 0 and 1; write on both sides; set drop 30 and duplicate 30; heal; settle; assert_converged.

## Data models

`SimStats`: `{ sent, dropped, duplicated, delivered }`. Tool results are JSON objects with `ok`, a one-line `message`, and action-specific fields.

## Error handling

Bad input returns `{ ok: false, message }` in plain words (for example "Replica 5 does not exist. There are 3 replicas, numbered 0 to 2."). The server never crashes on bad input; a thrown error in a tool is caught and returned as a message.

## Testing strategy

Unit tests for `SimNetwork` determinism and counters; a property test that a `SimCluster` converges for any seed, drop below 100, any partition schedule that finally heals; the `check-list.ts` script for the server; one scenario test that calls the tool handlers directly (no stdio) and asserts convergence.

## Correctness Properties

### Property 1: Replay

*For any* seed and sequence of cluster actions, running it twice gives identical digests and identical network counters.

**Validates: Requirements 1.4, 2.4**

### Property 2: Convergence under chaos

*For any* seed, drop and duplicate below 100, reorder up to 100, and partition schedule that ends in `heal`, `settle` ends with every replica holding the same digest.

**Validates: Requirements 2.1, 2.2, 1.2**

### Property 3: Partition blocks

*For any* partition between two groups, no chunk from one group is delivered to the other until `heal`.

**Validates: Requirements 2.2**

### Property 4: Counters add up

*For any* run, `delivered` equals `sent - dropped + duplicated` minus the chunks still in flight.

**Validates: Requirements 2.3**

### Property 5: Tool input safety

*For any* random JSON passed to any tool, the handler returns a result with `ok` and never throws.

**Validates: Requirements 3.6**
