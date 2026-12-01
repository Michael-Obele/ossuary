# Design Document

## Overview

`@ossuary/transport` turns sealed envelopes into the three text and byte forms and back. `@ossuary/kit` wires the engine to a browser: storage, camera, screens.

#[[file:docs/protocol.md]]

#[[file:docs/architecture.md]]

## Components and interfaces

Module lists are in `docs/architecture.md` section 2. Extra decisions for the builder:

- `QrLoop` is a plain class with `next()`, `index`, `total`, `reset(chunks)`. The Svelte `QrLoop` component owns the timer, draws the matrix to an SVG with `shape-rendering="crispEdges"`, a white quiet zone of 4 modules, and scales to the smaller screen side. Brightness hint text: "Turn the screen brightness up".
- `ChunkTracker` is keyed by `bundleId`; a new `bundleId` resets it.
- `Ossuary` keeps the replica in a plain field; runes state is only for what the UI shows. `live(collection)` returns an object with a reactive `.current` array, built from `db.fields.liveAll()` and a `$derived` that groups by record key, drops deleted records, and drops records missing any `required` field named in the collection definition.
- The request QR and the response loop never show at the same time on one screen. Sequence for one direction: the asker shows the request; the answerer scans it; the answerer shows the response loop; the asker scans.
- `SyncScreen` keeps a small state machine: `idle`, `showingRequest`, `scanningRequest`, `showingResponse`, `scanningResponse`, `done`, `failed`. Each state has one heading and one primary button.
- File and Text tabs reuse the same chunks as the Camera tab; only the carrier differs.
- The `NetworkWeather` component is specified in the `garage-and-lab` spec.

## Data models

`Profile`: `{ name, maxSealedBytes, ecc, fps }`. `FrameError`, `FileError`, `SmsError` are typed unions. `SyncProgress`: `{ bundleId, seen, total, complete }`. `SyncResult`: the replica's `ApplyReport` plus `totalChunks`.

## Error handling

Transport functions return `{ ok: true, value } | { ok: false, error }` for external input and throw only for programmer mistakes (negative budget). The UI maps each error code to a plain sentence kept in one `messages.ts` so copy can be reviewed in one place.

## Testing strategy

fast-check for encodings and parsers. A jsqr round trip test for QR frames (draw the matrix into an RGBA buffer at 4 pixels per module with a 4 module quiet zone, decode, compare). A contract test suite run against `MemoryStore` and, in the browser project of Playwright, `IdbStore`. Components are checked by `svelte-check` and exercised in the apps and the e2e test.

## Correctness Properties

### Property 1: Base45 round trip and alphabet

*For any* byte array, `decodeBase45(encodeBase45(bytes))` equals the bytes and the output uses only the 45 QR alphanumeric characters.

**Validates: Requirements 1.1, 1.2**

### Property 2: Base64url round trip and GSM-7 safety

*For any* byte array, `decodeB64u(encodeB64u(bytes))` equals the bytes, and every character of the encoding is in the GSM-7 basic set.

**Validates: Requirements 1.3, 5.1**

### Property 3: QR frame fits

*For any* envelope of at most 600 bytes, the frame text uses alphanumeric mode and renders at QR version 20 or lower at ECC M; *for any* frame text, `parseFrameText(frameText(e))` equals `e`.

**Validates: Requirements 3.1, 3.2**

### Property 4: QR decode round trip

*For any* frame text up to the `qr` profile maximum (a small number of runs, because rendering is slow), rendering and decoding with `jsqr` returns the same text.

**Validates: Requirements 3.5**

### Property 5: Chunk tracker

*For any* sequence of `(bundleId, i)` pairs for one bundle of `n` parts, in any order with repeats, `complete` is true if and only if all `n` distinct indices have been seen.

**Validates: Requirements 3.4**

### Property 6: File container

*For any* list of envelopes, `unpackFile(packFile(list))` equals the list; *for any* byte array cut at a random point, `unpackFile` returns an error and never throws.

**Validates: Requirements 4.1, 4.2**

### Property 7: SMS parse tolerance

*For any* list of envelopes, text made by joining `smsText` of each with random whitespace and random unrelated words, parsed with `parseSmsText`, returns the same envelopes in order.

**Validates: Requirements 5.3**

### Property 8: SMS part count

*For any* text, `smsParts` equals 1 when the length is at most 160 and `ceil(length / 153)` otherwise; *for any* envelope within the `sms` budget the text is at most 10 parts.

**Validates: Requirements 5.2**
