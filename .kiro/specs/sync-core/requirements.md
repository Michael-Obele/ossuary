# Requirements Document

## Introduction

The sync engine in `packages/core`. It records changes as small ops, merges ops from other devices, and turns the difference between two devices into sealed packets. It has no DOM and no framework. Wire details are in `docs/protocol.md` and record rules in `docs/data-model.md`.

Terms: Op, Stamp, Replica, Record, Version vector (VV), Chunk, Circle. See `docs/protocol.md` section 1.

## Requirements

### Requirement 1: Hybrid logical clock

**User Story:** As a device, I want a clock that never goes backwards and orders my writes after everything I have seen, so that last-writer-wins is fair even when phone clocks differ.

#### Acceptance Criteria

1. WHEN the clock ticks, THE Clock SHALL return a stamp strictly greater than every stamp it returned before.
2. WHEN the clock receives a remote stamp within the drift limit, THE Clock SHALL return a state strictly greater than both its previous state and the remote stamp.
3. IF a remote stamp's wall time is more than 24 hours ahead of the local time, THEN THE Clock SHALL refuse it and report `clock-drift`.
4. WHEN the clock starts with saved state, THE Clock SHALL begin at the greater of the saved wall time and the current time.
5. THE Clock SHALL accept an injected `now()` so tests control time.

### Requirement 2: Op shape and limits

**User Story:** As a developer, I want ops to have one strict shape and size, so that every op fits every transport.

#### Acceptance Criteria

1. THE Op SHALL carry `dev`, `seq`, `wall`, `counter`, `c`, `k`, `f`, `v` as defined in `docs/protocol.md` section 2.
2. WHEN an op's JSON form exceeds 300 bytes, THE Replica SHALL throw `OpTooLarge` on a local write.
3. WHEN a received op has a malformed shape, an invalid collection or field name, or a record key outside the alphabet, THE Replica SHALL reject it as `malformed` and store nothing.
4. THE system SHALL generate record keys of 12 characters from the alphabet `0123456789abcdefghjkmnpqrstvwxyz` using `crypto.getRandomValues`.
5. THE system SHALL treat field names beginning with `$` as reserved, and only `$del` SHALL be accepted.

### Requirement 3: Merge

**User Story:** As a device, I want every device to reach the same state from the same ops, in any order, so that nobody needs a server to decide.

#### Acceptance Criteria

1. WHEN two ops write the same `(c, k, f)`, THE Replica SHALL keep the op with the greater stamp (wall, then counter, then `dev` as a string).
2. WHEN an op already stored is applied again, THE Replica SHALL change nothing and count it as `duplicate`.
3. WHEN the same set of ops is applied in any order, THE Replica SHALL reach an identical materialised state.
4. WHEN a record's latest `$del` is `true`, THE Replica SHALL omit the record from `records()` until a later `$del` of `false` or a later write that is greater than the deletion.
5. WHEN an op is applied, THE Replica SHALL store it in the log before it changes any field.

### Requirement 4: Local writes

**User Story:** As an app, I want to write records and fields with one call, so that screens stay simple.

#### Acceptance Criteria

1. WHEN `write(c, k, f, v)` is called, THE Replica SHALL create an op with the next `seq` for this device and the next clock stamp, and apply it.
2. WHEN `writeRecord(c, k, fields)` is called, THE Replica SHALL validate and size-check every field before writing any, write every field with the same stamp and consecutive `seq` values, and write nothing if any field is invalid. (A crash part-way can leave a record with missing fields; apps hide such records, see `docs/data-model.md`.)
3. WHEN `remove(c, k)` is called, THE Replica SHALL write `$del = true`. WHEN `restore(c, k)` is called, THE Replica SHALL write `$del = false`.
4. WHEN a collection has a schema, THE Replica SHALL validate local writes against it and throw `SchemaError` on an invalid value.
5. WHERE a collection is marked immutable, THE Replica SHALL reject a second write to any field except `voided` and `$del` with `ImmutableError`.

### Requirement 5: Applying remote ops

**User Story:** As a device, I want to apply a bundle from another device and learn what happened, so that I can tell the user.

#### Acceptance Criteria

1. WHEN `apply(ops)` is called, THE Replica SHALL return a report with counts of `applied`, `duplicate` and `rejected` by reason (`clock-drift`, `schema`, `malformed`), and the device ids whose clocks were rejected.
2. THE Replica SHALL never throw because of the content of `ops`.
3. WHEN an op names an unknown collection or field, THE Replica SHALL store it in the log and not apply it to any view.
4. WHEN a known field has an invalid value, THE Replica SHALL reject the op as `schema` and not store it.
5. THE report SHALL also give the number of applied ops per collection for the sync summary.

### Requirement 6: Version vectors and deltas

**User Story:** As a device, I want to ask another device only for what I am missing.

#### Acceptance Criteria

1. THE Replica SHALL report a VV where each entry is the largest `n` such that ops `dev:1` to `dev:n` are all stored.
2. WHEN ops arrive past a gap, THE Replica SHALL store and apply them and SHALL NOT advance the VV entry past the gap.
3. WHEN `opsSince(vv)` is called, THE Replica SHALL return every stored op whose `seq` is above the VV entry for its device, or all ops of a device the VV does not list, sorted by `dev` then `seq`.
4. WHEN `opsSince` is called with an empty VV, THE Replica SHALL return every stored op.

### Requirement 7: Envelope

**User Story:** As a device, I want packets nobody else can read or change.

#### Acceptance Criteria

1. THE `seal` function SHALL produce the envelope in `docs/protocol.md` section 5 using AES-256-GCM, a fresh 12-byte random nonce, and bytes 0 to 7 as associated data.
2. WHEN `open` receives an envelope with a wrong magic, version, kind, circle tag, or a failed tag check, THE function SHALL return a typed error (`BadMagic`, `UnsupportedVersion`, `UnknownKind`, `WrongCircle`, `Tampered`) and no data.
3. THE `seal` function SHALL compress the body with `deflate-raw` only when the result is smaller, and set flag bit 0 to match.
4. WHEN any single bit of a sealed envelope changes, THE `open` function SHALL fail.
5. WHEN `open` receives fewer bytes than the header and tag need, THE function SHALL return `Tampered`.

### Requirement 8: Codec and chunking

**User Story:** As a transport, I want bundles cut to my byte budget, with every chunk usable alone.

#### Acceptance Criteria

1. WHEN `chunkOps(ops, budget)` is called, THE codec SHALL return chunks whose sealed size is at most `budget` bytes, together containing every op exactly once, in `dev` then `seq` order.
2. WHEN a single op cannot fit in the budget, THE codec SHALL throw `BudgetTooSmall`. (An op within 300 bytes always fits a budget of 300 or more.)
3. WHEN any subset of chunks is applied, THE Replica SHALL accept it and report only on ops present.
4. THE codec SHALL decode what it encodes for any list of valid ops.
5. THE codec SHALL give every chunk of one response the same `bundleId`, its own `i`, and the same total `n`.

### Requirement 9: Packets

**User Story:** As an app, I want one call to make a request and one call to answer it.

#### Acceptance Criteria

1. WHEN `makeRequest(replica, circle)` is called, THE function SHALL return one sealed envelope that carries the sender id and VV.
2. WHEN `makeResponse(replica, circle, request, budget)` is called, THE function SHALL return sealed chunks for `opsSince(request.vv)`.
3. WHEN `readPacket(circle, bytes)` is called, THE function SHALL return a typed result: a request, a response chunk, or a typed error.
4. WHEN device B sends a request to A, A answers, and B applies all chunks, THE state of B SHALL include every op A held that B lacked.

### Requirement 10: Circle and pairing

**User Story:** As a user, I want to join a group of devices by scanning one code.

#### Acceptance Criteria

1. WHEN `createCircle(name, deviceId)` is called, THE function SHALL generate an 8-byte `circleId` and 32-byte key with `crypto.getRandomValues`.
2. WHEN `pairingLink(circle, origin)` is called, THE function SHALL return `<origin>/join#v1.<base64url>` as in `docs/protocol.md` section 7.
3. WHEN `parsePairingLink` receives a link, a bare fragment, or pasted text containing one, THE function SHALL return the circle or a typed error (`BadLink`, `UnsupportedVersion`).
4. THE circle name SHALL be at most 24 UTF-8 bytes.

### Requirement 11: Storage

**User Story:** As a developer, I want the engine tested without a browser.

#### Acceptance Criteria

1. THE `StoragePort` interface SHALL be the only persistence dependency of `core`.
2. THE `MemoryStore` SHALL implement it fully for tests and the garage server.
3. WHEN the log holds ops that are missing from `fields`, THE `rebuild()` method SHALL restore `fields` to the state `apply` would have produced.
4. WHEN `rebuild()` runs on a consistent store, THE Replica SHALL change nothing.

### Requirement 12: Digest

**User Story:** As a tester, I want one short value that says two replicas agree.

#### Acceptance Criteria

1. THE `digest()` method SHALL return the SHA-256 of the canonical list of every field entry (`c/k/f`, stamp, value) sorted by `c/k/f`, as lower-case hex.
2. WHEN two replicas hold the same materialised state, THE digests SHALL be equal.
3. WHEN any entry differs, THE digests SHALL differ.
