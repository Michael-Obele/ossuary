# Design Document

## Overview

`@ossuary/core` is pure TypeScript with one persistence seam (`StoragePort`). Everything below is described in prose and tables; read the wire contract and layout first.

#[[file:docs/protocol.md]]

#[[file:docs/architecture.md]]

## Components and interfaces

| Module | Responsibility | Depends on |
| --- | --- | --- |
| `wire.ts` | Frozen constants: magic `0x4F`, version 1, kinds, `MAX_OP_BYTES` 300, `MAX_DRIFT_MS` 24h, ID alphabet, profile budgets | nothing |
| `ids.ts` | Random record keys, device ids, bundle ids | `wire` |
| `hlc.ts` | `Clock`, `compareStamp` | `wire` |
| `ops.ts` | Types, `opId`, `opJsonSize`, `validateOpShape` | `wire` |
| `store.ts` | `StoragePort`, `MemoryStore` | `ops` |
| `schema.ts` | Collection definitions: `name`, per-field Valibot schemas, `required` field names, `immutable` flag; plus the `maxBytes` helper | valibot |
| `replica.ts` | The engine | all above |
| `envelope.ts` | `seal`, `open`, typed errors | `wire` |
| `codec.ts` | Body encode and decode, `chunkOps` | `envelope`, `ops` |
| `packets.ts` | `makeRequest`, `makeResponse`, `readPacket` | `replica`, `codec`, `circle` |
| `circle.ts` | `createCircle`, `pairingLink`, `parsePairingLink` | `ids`, base64url helper |

`Replica` constructor takes `{ store, deviceId, clock, collections? }`. It loads or creates meta (`seq`, clock state) on first use. Methods are async and never share mutable state outside the store.

The base64url helper used by `circle.ts` is a three-line function that lives in `core` too (`b64u.ts`); `@ossuary/transport` re-exports it rather than duplicating it.

## Data models

Op, Stamp, Vv, ApplyReport, Circle (`id`, `key` bytes, `name`, `creator`), Packet result union. Shapes are in `docs/protocol.md`. `ApplyReport` fields: `applied`, `duplicate`, `rejected: { 'clock-drift': n, schema: n, malformed: n }`, `driftDevices: DeviceId[]`, `byCollection: Record<string, number>`.

## Error handling

Typed error classes: `OpTooLarge`, `SchemaError`, `ImmutableError`, `BudgetTooSmall`, `BadLink`, and the envelope errors. Local writes may throw typed errors (the caller made the mistake). Anything that arrives from outside returns a result or a report and never throws.

## Testing strategy

fast-check property tests are the main proof. Generators: ops with random devices, seqs, stamps, collections and small JSON values; random delivery schedules (shuffle, duplicate, drop then redeliver); random byte flips. `FC_NUM_RUNS` sets the run count. Example tests cover envelope errors and the pairing link. A shrunk counterexample goes into `.kiro/evidence.md`.

## Correctness Properties

### Property 1: Convergence

*For any* set of ops generated on N replicas (2 to 5) and *any* delivery schedule in which every op eventually reaches every replica, once all have been applied every replica has an identical digest.

**Validates: Requirements 3.1, 3.3, 12.2**

### Property 2: Idempotence

*For any* op set, applying it twice gives the same state, and the second application reports every op as `duplicate`.

**Validates: Requirements 3.2**

### Property 3: Order independence

*For any* op set and *any* permutation of it, the resulting digests are equal.

**Validates: Requirements 3.3**

### Property 4: Last writer wins per field

*For any* two ops on the same `(c, k, f)`, the stored value is the one with the greater stamp, and two distinct ops never have equal stamps.

**Validates: Requirements 3.1, 2.1**

### Property 5: Deletion and restoration

*For any* record with a deletion op and a write op, the record is visible if and only if the greatest `$del` stamp is `false` or absent; a write older than the deletion does not revive it.

**Validates: Requirements 3.4**

### Property 6: Clock monotonicity

*For any* sequence of local ticks and remote receives within the drift limit, every state returned is strictly greater than the previous one, and a state after receiving a remote stamp is greater than that stamp.

**Validates: Requirements 1.1, 1.2**

### Property 7: Clock drift guard

*For any* remote stamp more than 24 hours ahead of local time, the clock refuses it and the replica stores nothing from that op; *for any* stamp within the limit it is accepted.

**Validates: Requirements 1.3, 5.1**

### Property 8: Delta completeness

*For any* two replicas A and B, applying every chunk of `makeResponse(A, B's request)` to B leaves B holding every op A holds, and B's VV is at least A's VV for each device in the bundle.

**Validates: Requirements 6.3, 9.4**

### Property 9: Gap safety

*For any* op set delivered with some ops missing, the VV never advances past a missing seq, and delivering the missing ops later advances it to the full prefix.

**Validates: Requirements 6.1, 6.2**

### Property 10: Chunk independence and budget

*For any* op list and budget of 300 bytes or more, every chunk's sealed size is at most the budget, the chunks contain every op exactly once, and applying *any* subset in *any* order never throws and never produces a state outside the merge of those ops.

**Validates: Requirements 8.1, 8.3, 8.5**

### Property 11: Codec round trip

*For any* valid op list, `decodeBody(encodeBody(ops))` returns the same ops, with and without compression.

**Validates: Requirements 8.4, 7.3**

### Property 12: Tamper detection

*For any* sealed envelope and *any* single bit flipped, `open` returns a typed error and no data; *for any* envelope opened with the wrong circle key or circle tag it returns `WrongCircle` or `Tampered`.

**Validates: Requirements 7.2, 7.4**

### Property 13: Rebuild equals apply

*For any* op set, a store that holds only the log and is then rebuilt has the same digest as a store that applied the ops live.

**Validates: Requirements 11.3, 3.5**

### Property 14: Bad input never throws

*For any* random byte array or random JSON passed to `readPacket`, `apply` or `parsePairingLink`, the call returns a result and does not throw.

**Validates: Requirements 5.2, 9.3, 10.3**
