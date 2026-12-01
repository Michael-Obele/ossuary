# Implementation Plan

Agents: `sync-engineer` for T tasks, `ui-builder` for K tasks. Property run count from `FC_NUM_RUNS`; Property 4 uses at most 25 runs.

## Transport (milestone M2)

- [ ] T1. Package skeleton: `packages/transport` with `package.json` (`@ossuary/transport`), `src/index.ts`, `test/`. Add `uqr` and dev `jsqr`.
  - _Requirements: 2.2_
- [ ] T2. `base45.ts` and `base64url.ts` (re-export core's helper).
  - _Requirements: 1.1, 1.2, 1.3_
- [ ] T3. Property tests for encodings.
  - **Property 1; Property 2**
  - **Validates: Requirements 1.1, 1.3, 5.1**
- [ ] T4. `profiles.ts` reading constants from core.
  - _Requirements: 2.1, 2.2_
- [ ] T5. `qr.ts`: `frameText`, `parseFrameText`, `renderQr` (matrix, version), `QrLoop`, `ChunkTracker`.
  - _Requirements: 3.1, 3.2, 3.3, 3.4_
- [ ] T6. Tests: frame fit, jsqr round trip (rasterise the matrix to RGBA), chunk tracker.
  - **Property 3; Property 4; Property 5**
  - **Validates: Requirements 3.1 to 3.5**
- [ ] T7. `file.ts` and `sms.ts` with tests.
  - **Property 6; Property 7; Property 8**
  - **Validates: Requirements 4.1 to 4.3, 5.1 to 5.4**
- [x] T8. Gate: `bun test packages/transport`; types; Prettier and ESLint; evidence entry; progress file.

## Kit (milestone M3)

- [x] K1. Package skeleton: `packages/kit` with Svelte library layout, `package.json` (`@ossuary/kit`, `svelte` export condition), deps `svelte-idb`, `barcode-detector`, `valibot`, workspace deps. Add `@source` lines to both apps' `layout.css` if not present.
  - _Requirements: 11.3_
- [x] K2. `idb-store.ts` implementing `StoragePort` on svelte-idb. Contract test suite shared with `MemoryStore` (a function that takes a store factory). Run `MemoryStore` in Bun; run `IdbStore` in the Playwright browser project (a tiny page that imports it).
  - _Requirements: 6.1, 6.2, 6.3, 6.4_
- [x] K3. `ossuary.svelte.ts`: the `Ossuary` store (status, circle, devices, live, create, join, leave, sync helpers `buildRequest`, `answer`, `receive`, `markSynced`, changed-key tracking).
  - _Requirements: 7.1 to 7.6_
- [x] K4. `scanner.ts` and `QrScanner.svelte`: detector selection, camera start and stop, typed errors, fallbacks (paste box and file picker shown whenever the camera is not usable).
  - _Requirements: 8.1 to 8.5_
- [x] K5. `QrLoop.svelte` (draw, fps, size profile, text alternative, brightness hint) and `ChunkGrid.svelte` (part grid with fill animation off under reduced motion).
  - _Requirements: 3.3, 10.3, 10.4, 10.9_
- [x] K6. `PairScreen.svelte`, `JoinHandler.svelte`, `DeviceList.svelte`: create, join by scan or paste, show the single static pairing QR, face-to-face warning, leave with typed confirmation.
  - _Requirements: 9.1 to 9.4_
- [x] K7. `SyncScreen.svelte` state machine with Camera, File, Text tabs; `FileExchange.svelte` (Web Share with files, download fallback, multi-file import); `TextExchange.svelte` (chunk list with SMS part counts, Open Messages, Share, Copy, paste box).
  - _Requirements: 10.1 to 10.7_
- [x] K8. `SyncSummary.svelte` and `messages.ts` (all error and result sentences in plain words; clock-drift names the device).
  - _Requirements: 10.5, 10.8_
- [x] K9. `StatusBadge.svelte`, `DemoBanner.svelte`.
  - _Requirements: 11.1, 11.2_
- [x] K10. Gate: `svelte-check` clean in the kit and both apps; a temporary route in Visits renders `PairScreen` and `SyncScreen` and builds; remove the temporary route; Prettier and ESLint; evidence entry (sizes of the lazy scanner chunk); progress file; suggested commit message.
