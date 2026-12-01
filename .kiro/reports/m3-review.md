# M3 review (task 15.8)

Reviewer: read only. Only this file was written. No box ticked, no commit, nothing fixed.

## Checks run

| Check | Command | Exit |
| --- | --- | --- |
| Kit tests | `bun test packages/kit` | 0 (94 pass, 0 fail, 8 files) |
| Kit type check | `bun run check` in `packages/kit` | 0 (0 errors, 0 warnings) |
| Shadcn imports | grep `shadcn`, `components/ui`, `$lib` in `packages/kit/src` | 0 matches |
| Jargon in kit source | grep `CRDT`, `HLC`, `vector`, `op(s)` in `messages.ts` and `components/` | none in any user sentence (only code identifiers and comments) |

Not re-run (they write): the Playwright IdbStore test, the app builds. I rely on `m3-15-6-7.md` for those (Playwright 1 passed, builds exit 0) and did not verify them.

## Table

Proof: yes = a test or a rendered screen shows it. partly = logic is tested but the screen is not. no = nothing shows it.
No kit component has a component test. The only render check (`m3-15-6-7.md`) loaded `PairScreen` and `SyncScreen` once, with no clicks. So "screen" rows below are at most "partly".

| Req | Behaviour | Proof | Where |
| --- | --- | --- | --- |
| R13.1 | K1 to K10 all built | yes | all files in `packages/kit/src`, 12 components |
| R13.2 | IdbStore passes the MemoryStore contract | yes | `test/store.test.ts:5`, `test/browser/idb-store.pw.ts:9` (browser run only from the report) |
| R13.3 | No shadcn import | yes | grep, 0 matches |
| R13.4 | svelte-idb fallback | yes (not needed) | `m3-k1-k3.md`; no `docs/svelte-idb-notes.md`, correct |
| R13.5 | svelte-check clean; throwaway route renders; build passes | partly | `m3-15-6-7.md`, `m3-k10.md`; first render only, route removed |
| R13.6 | Lazy scanner chunk size recorded | yes | `m3-15-6-7.md` (42,157 B raw, 14,181 B gzip) |
| K6.1 | IdbStore stores `ops`, `fields`, `meta`; same data after reload | yes | `src/idb-store.ts:17`, `test/store.test.ts:8`, `idb-store.pw.ts:9` |
| K6.3 | Same contract as MemoryStore | yes | `store-contract.ts`, `store.test.ts:5` |
| K7.1 | Store fields (status, circle, devices, lastSyncAt, live) | yes | `test/ossuary.test.ts:42`, `:98` |
| K7.2 | create and join write `_device`, status ready | yes | `ossuary.test.ts:42`, `:51` |
| K7.3 | Second join refused `AlreadyInCircle` | yes | `ossuary.test.ts:51` |
| K7.4 | leave needs exact name, clears data | yes | `ossuary.test.ts:71`, `pair-view.test.ts:5` |
| K7.5 | live hides deleted and incomplete, follows writes | yes | `ossuary.test.ts:98` |
| K7.6 | Changed keys exposed; "Updated on another device" shown | partly | store: `ossuary.test.ts:118`, `ossuary.svelte.ts:168`. The words "Updated on another device" are in no kit file. Apps must show them. |
| K8.1 | Native detector, else lazy ponyfill | yes | `scanner.test.ts:98`, `:103` |
| K8.2 | Rear camera default, front toggle | partly | `scanner.ts:127,195`, `QrScanner.svelte:109`. Toggle not tested. |
| K8.3 | denied, no-camera, insecure; paste and file fallbacks | yes | `scanner.test.ts:32`, `:44`, `:60` |
| K8.4 | Camera stops on destroy or finish | partly | `scanner.test.ts:146`, `:171`; `QrScanner.svelte` `onDestroy` is not tested |
| K8.5 | Identical consecutive reads ignored | yes | `scanner.test.ts:121`, `:146` |
| K9.1 | Start a circle, Join a circle, scan or paste | partly | `PairScreen.svelte:80,88,126`; first render in `m3-15-6-7.md` |
| K9.2 | Pairing QR, circle name, face-to-face warning, typed leave | partly | `pair-view.ts:5`, `pair-view.test.ts:5,26`; `PairScreen.svelte:139,161`. Circle-ready view never rendered. |
| K9.3 | JoinHandler: name, device name, already-in-circle | partly | `JoinHandler.svelte:34 to 58`; no test, no render |
| K9.4 | DeviceList: name, "This device", latest op time | partly | `pair-view.test.ts:14`, `ossuary.test.ts:176`; `DeviceList.svelte:59`; no render |
| K10.1 | Two actions, three tabs | partly | `SyncScreen.svelte:58,59,82`; idle render only. Tabs are toggle buttons, not a tab list. |
| K10.2 | Ask on Camera: request QR and "Scan the answer" | partly | `sync-view.test.ts:21`, `sync-session.test.ts:73`; `SyncScreen.svelte:151` |
| K10.3 | Answer: scanner, looping QR, "Part k of N", profile picker, fps | partly | `loop-view.test.ts:38,43,55`, `sync-session.test.ts:114`; `SyncScreen.svelte:110,124`, `QrLoop.svelte:111` |
| K10.4 | Part grid; "Got s of N. Keep the camera on the code." | yes | `loop-view.ts:64 to 66`, `loop-view.test.ts:48,69`, `sync-session.test.ts:89` |
| K10.5 | Summary per collection, already here, rejected, drift by device name, "Do the other direction" | yes | `messages.test.ts:76 to 137`, `SyncSummary.svelte:35`, `SyncScreen.svelte:68` |
| K10.6 | File tab: share or download, import many | partly | `sync-view.test.ts:64,104`; `FileExchange.svelte`. Not rendered. |
| K10.7 | Text tab: SMS cost, Open Messages, Share, Copy, paste a thread | partly | `sync-view.test.ts:92,121`; `TextExchange.svelte:89,98,107`. Not rendered. |
| K10.8 | Failures: what happened, what is safe, what to do; nothing changes | yes | `messages.test.ts:32 to 75`, `sync-session.test.ts:139,156,168`, `sync-view.test.ts:134` |
| K10.9 | Polite live region; QR text alternative | partly | `ChunkGrid.svelte:31`, `QrLoop.svelte:71,83`, `SyncScreen.svelte:146`. No test, no screen reader or axe check. |
| K11.1 | StatusBadge text | partly | `messages.test.ts:164`; `StatusBadge.svelte:21`; no render |
| K11.2 | DemoBanner "Demo data only" | partly | `messages.test.ts:171`; `DemoBanner.svelte`; no render |
| K11.3 | Theme tokens, no shadcn, accessibility floor | partly | no shadcn: yes. Tokens only: grep not run for raw colours. Accessibility floor: not measured. |

## Plain words, drift and shadcn

- Plain words: `messages.ts` and every component sentence use no "CRDT", "HLC", "vector" or "op". `messages.test.ts:23` also bans envelope, packet, payload, tamper, schema, malformed and rejected, and checks failures, file problems and the summary (`:54`, `:143`). The jargon check covers `messages.ts` only. Strings inside `.svelte` files and `pair-view.ts` are not covered by it.
- Clock drift names the device: yes. `messages.ts:118` builds "the date or time on {who} is far off. Set the right date and time on {who}". `SyncScreen.svelte:68` passes names from `ossuary.devices`. Test at `messages.test.ts:94`. An unknown id falls back to "another device" (`:109`, `:120`).
- No component imports shadcn-svelte: confirmed.

## Findings

### Blocker

None.

### High

1. No component has a test. `PairScreen`, `JoinHandler`, `DeviceList`, `StatusBadge`, `DemoBanner`, `QrScanner`, `QrLoop`, `ChunkGrid`, `FileExchange`, `TextExchange`, `SyncSummary` are shown only by type checks and the logic helpers behind them. R13.5 and 15.8 ask for "a test or screen proves it". For 17 of 29 rows the proof is "partly". Suggested fix: render each state once in a browser and screenshot it, or add Svelte component tests.
2. The render check in `m3-15-6-7.md` loaded the idle `PairScreen` and idle `SyncScreen` and clicked nothing. Circle-ready pairing, join, the three tabs, the summary and the failure views were never seen. The camera was not tested on a real device. `m3-k4-k5.md` says the same.

### Medium

3. K7.6: "Updated on another device" appears in no kit file. The store exposes `changed` (`ossuary.svelte.ts:168`, `:329`). If the apps do not show it, the requirement is unmet. Confirm in M4 or state that the apps own it.
4. K10.1 says "three tabs". `SyncScreen.svelte:82` uses a button group with `aria-pressed`, not `role="tablist"`. It works, but is not a tab pattern and has no arrow-key handling.
5. K10.9 and K11.3: the accessibility floor in `docs/ux.md` section 6 (contrast, focus, 44 px targets, reduced motion) has no automated check. `m3-k4-k5.md` notes reduced motion starts the loop paused, which is good, but untested in a browser.
6. `pairErrorText` (`pair-view.ts:22`) says "Use a name between 1 and 24 bytes." Plain users do not count bytes. Say "Use a shorter name" and show the limit in letters. Also `messages.ts:131` says "Ask for updates again" which is fine.
7. Jargon test scope: the ban list is applied to `messages.ts` output only. Sentences written directly in `.svelte` files and `pair-view.ts` could drift unnoticed.

### Low

8. `StatusBadge` text is not a live region, so a sync time change is not announced. Probably fine.
9. R13.2 depends on the Playwright result in `m3-15-6-7.md`. I did not re-run it (it writes `test-results`).
10. The Gate M3 summary (15.9) and the transport spec's own tasks are outside this review.
11. No jsQR round trip exists in the kit tests; it is in `packages/transport/test/qr-frame.test.ts` (R3.5), which is outside the kit.

## Verdict

Logic and wording are well covered (94 tests, jargon and drift tests pass). Screens are only weakly proven. No blocker. Two high items are about missing screen proof.
