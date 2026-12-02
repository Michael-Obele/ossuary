# Requirements Document

## Introduction

Two packages. `@ossuary/transport` is pure TypeScript: text and byte encodings and the three transport formats. `@ossuary/kit` is the Svelte 5 library the two apps share: the IndexedDB adapter, the `Ossuary` store, the camera scanner, and the pairing and sync screens. Wire details are in `docs/protocol.md`, layout in `docs/architecture.md`, screen rules in `docs/ux.md` (summarised in each requirement).

## Requirements

### Requirement 1: Base45 and base64url

**User Story:** As a transport, I want text encodings that survive QR and SMS.

#### Acceptance Criteria

1. THE `encodeBase45` function SHALL implement RFC 9285 and output only characters from `0-9 A-Z space $ % * + - . / :`.
2. WHEN `decodeBase45` receives text that is not valid base45, THE function SHALL throw `BadEncoding`.
3. THE `encodeB64u` function SHALL output only `A-Z a-z 0-9 - _` with no padding, and `decodeB64u` SHALL accept its output.

### Requirement 2: Profiles

**User Story:** As a user, I want sizes that match my camera and my phone plan.

#### Acceptance Criteria

1. THE `PROFILES` table SHALL define `qr` (600 B, ECC M, 8 fps), `qr-small` (300 B, ECC M, 6 fps), `qr-large` (900 B, ECC L, 10 fps), `sms` (700 B) and `file` (65536 B) exactly as in `docs/protocol.md` section 6.
2. THE profile values SHALL be read from `wire.ts` in `@ossuary/core`, not repeated.

### Requirement 3: QR frames

**User Story:** As a sender, I want each chunk as one QR frame a camera can read.

#### Acceptance Criteria

1. THE `frameText` function SHALL return `OS1:` + base45(envelope) + `.`; `parseFrameText` SHALL reverse it and return a typed error for any other text.
2. WHEN a sealed chunk is at most the `qr` budget, THE rendered QR SHALL be version 20 or lower at ECC M, using alphanumeric mode.
3. THE `QrLoop` SHALL yield the chunks in order, forever, and expose `index` and `total`.
4. THE `ChunkTracker` SHALL record each distinct `(bundleId, i)` of `n` seen, report `seen`, `total` and `complete`, and ignore repeats.
5. WHEN a frame decodes from a rendered matrix with `jsqr` in a test, THE text SHALL equal the original.

### Requirement 4: File container

**User Story:** As a user, I want to send the update as a file and open it on another phone.

#### Acceptance Criteria

1. THE `packFile` function SHALL write magic `OSSF`, version `01`, then each envelope with a 4-byte big-endian length.
2. WHEN `unpackFile` receives truncated or foreign bytes, THE function SHALL return a typed error and no partial list.
3. THE `fileName` function SHALL return `ossuary-<slug>-<kind>-<yyyymmdd-hhmm>.ossuary` with the slug limited to `a-z 0-9 -`.

### Requirement 5: SMS text

**User Story:** As a user, I want to send the update as text messages that any phone can carry.

#### Acceptance Criteria

1. THE `smsText` function SHALL return `OSS1.` + base64url(envelope) + `.`, using only characters in the GSM-7 basic set.
2. THE `smsParts` function SHALL return `ceil(length / 153)` for texts over 160 characters and 1 otherwise.
3. WHEN `parseSmsText` receives pasted text with any whitespace and any number of messages joined together, THE function SHALL return every embedded envelope in order and ignore unrelated text.
4. THE `smsLink(number, text)` function SHALL return `sms:<number>?&body=<percent-encoded text>` and, with no number, `sms:?&body=<...>`.

### Requirement 6: IndexedDB adapter

**User Story:** As an app, I want my data to survive restarts, using my own IndexedDB package.

#### Acceptance Criteria

1. THE `IdbStore` SHALL implement `StoragePort` over `svelte-idb` with stores `ops`, `fields` (index `byCollection`) and `meta`.
2. WHEN the page reloads, THE store SHALL return the same ops, fields and meta as before.
3. THE `IdbStore` SHALL pass the same contract test suite as `MemoryStore`.
4. IF `svelte-idb` blocks the build, THEN the fallback in `docs/architecture.md` section 3 SHALL be used and recorded.

### Requirement 7: The Ossuary store

**User Story:** As an app author, I want one object that owns the circle, the replica and the live data.

#### Acceptance Criteria

1. THE `Ossuary` store SHALL expose `status` (`loading`, `no-circle`, `ready`), `circle`, `deviceId`, `deviceName`, `devices`, `lastSyncAt`, and `live(collection)`.
2. WHEN `createCircle(name, deviceName)` or `join(link, deviceName)` succeeds, THE store SHALL write the `_device` record and set `status` to `ready`.
3. IF the device already has a circle and `join` is called, THEN THE store SHALL refuse with `AlreadyInCircle`.
4. WHEN `leave(typedName)` is called with the circle's exact name, THE store SHALL clear all local data and return to `no-circle`; with any other text it SHALL do nothing.
5. THE `live(collection)` list SHALL omit deleted and incomplete records and update when any op is applied.
6. WHEN a field the user is viewing changes through a remote apply, THE store SHALL expose the changed keys so the UI can show "Updated on another device".

### Requirement 8: Scanner

**User Story:** As a user, I want to scan a code with my phone's camera inside the app.

#### Acceptance Criteria

1. WHERE `BarcodeDetector` exists, THE scanner SHALL use it for `qr_code`; otherwise it SHALL lazy-load `barcode-detector/ponyfill`.
2. THE scanner SHALL start the rear camera by default and offer a front camera toggle.
3. WHEN the camera is denied, missing, or the page is not a secure context, THE scanner SHALL report `denied`, `no-camera` or `insecure-context` and the screen SHALL show the paste and file fallbacks.
4. THE scanner SHALL stop the camera when the component is destroyed or the scan finishes.
5. THE scanner SHALL ignore identical consecutive reads.

### Requirement 9: Pairing screens

**User Story:** As a user, I want to start or join a circle without reading a manual.

#### Acceptance Criteria

1. WHEN there is no circle, THE `PairScreen` SHALL offer "Start a circle" (name field, device name field) and "Join a circle" (scan, or paste a link).
2. WHEN a circle exists, THE `PairScreen` SHALL show the pairing QR (a single static code), the circle name, the face-to-face warning from `docs/protocol.md` section 7, and "Leave circle" with a typed confirmation.
3. WHEN `/join#...` opens, THE `JoinHandler` SHALL show the circle name, ask for a device name, and join on confirm; if the device is already in a circle it SHALL say so and offer nothing destructive.
4. THE `DeviceList` SHALL show every `_device` record with its name, "This device", and the time of the latest op seen from it.

### Requirement 10: Sync screen

**User Story:** As a user, I want to bring two devices up to date in a few taps.

#### Acceptance Criteria

1. THE `SyncScreen` SHALL offer two actions: "Get records from another device" and "Send my records to another device", and three tabs: Camera, File, Text.
2. WHEN the user chooses Ask on Camera, THE screen SHALL show the request QR and a "Scan the answer" button that opens the scanner.
3. WHEN the user chooses Answer on Camera, THE screen SHALL open the scanner, and after reading a request SHALL show the response as a looping QR with "Part k of N", a profile picker and an fps control.
4. WHILE receiving, THE screen SHALL show the part grid with each received part filled, and "Got s of N. Keep the camera on the code."
5. WHEN all parts are in, THE `SyncSummary` SHALL show how many changes were added per collection, how many were already here, any rejected, and any clock-drift device by name, then offer "Do the other direction".
6. WHEN the tab is File, THE screen SHALL export the request or response as a `.ossuary` file (Web Share with files when available, otherwise download) and import one or more files.
7. WHEN the tab is Text, THE screen SHALL show each chunk as text with the part count of SMS it will cost, buttons "Open Messages", "Share", "Copy", and a paste box that accepts a whole thread.
8. WHEN anything fails (wrong circle, damaged packet, unsupported version), THE screen SHALL say what happened, what is safe, and what to do, in plain words, and SHALL change nothing.
9. THE screen SHALL announce progress through a polite live region and give the QR loop a text alternative.

### Requirement 11: Shared pieces

**User Story:** As an app author, I want status and demo cues for free.

#### Acceptance Criteria

1. THE `StatusBadge` SHALL show circle name, device count and "Last synced <relative time>" or "Never synced".
2. THE `DemoBanner` SHALL show "Demo data only" when `meta.demo` is true.
3. THE kit components SHALL use only theme tokens and plain Tailwind classes, SHALL import no shadcn component, and SHALL meet the accessibility floor in `docs/ux.md` section 6.
