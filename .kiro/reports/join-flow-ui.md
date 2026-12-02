# Join and circle flow UI (T1, T3, T4, T6, T9, T10)

Date: 2026-12-02. Commits are local, not pushed.

| Commit | What |
| --- | --- |
| `5850a21` | `test(e2e): share the two device flow helper`. Step 1, before any copy change. |
| `e415e93` | `feat(kit): add join doors, add device doors and guided first sync`. All screens and unit tests. |
| `b13488f` | `test(e2e): cover typed code, pasted link and join states`. New spec and the a11y state walk. |
| `9fc9435` | `test(e2e): check the bare v1 text in a native build`. |

## Step 1: the helper

`e2e/support/flow.ts` holds `device`, `startCircle`, `joinByLink`, `requestRecords`, `sendRecords`, `getRecords`. The three flow specs use it. The console, origin and cookie assertions stay in each spec, unchanged. `bun run e2e` passed 8 of 8 before any copy change.

Ports 5181, 5182 and 5183 were all held by other processes (two `vite dev` servers in VS Code terminals and the landing preview). I did not stop them. `playwright.config.ts` and the helper now read `E2E_VISITS_PORT` and `E2E_TALLY_PORT`. The defaults are the old ports, so nothing changes for anyone else. I ran every e2e on 5191 and 5192, and nothing of mine is left listening. The rule in `working-rules.md` names three ports, so please say if you want the override removed. The screenshots were taken from the dev server that already runs on 5181 (it serves the working tree). I did not start or stop it.

## What was built

Kit (`packages/kit`, plain Tailwind on theme tokens, no shadcn import):

- `PairScreen`: Start or Join cards, each with a line saying who it is for. The start form opens filled (`defaultCircleName` prop: Visits "Team visits", Tally "My market"; device name from the platform, "Android phone" in the app, else "Chrome on Linux" and the like). `NameField` shows "13 of 24 letters left", computed from UTF-8 bytes. Past the limit it says "2 letters too many", turns red, and the button is disabled with a reason line.
- After Start: "Your circle is ready." and one primary button, "Add another device". No QR yet. "Leave circle" sits in a collapsed "Danger zone".
- `AddDevice` (doors): Show a code (QR), Send a link (Copy, Share when the browser has it, Open Messages), Read it out (the typed code in a code block with line numbers, Copy the code). Each door has its own warning from `JOIN_CHANNEL_WARNINGS`. In the app the link door shows the bare `v1.` text and says it works only inside the app.
- `JoinCircle` (doors for the joiner): with a camera (`enumerateDevices` lists a `videoinput`, or the app) the order is Scan, Paste, Type. Without: Paste first and focused, then Type, then Scan. Scan asks for the camera only after "Turn on the camera", under a line that says why. The paste box takes a link, a bare `v1.` text, a typed code and a message holding one (`readJoinInput` in core). A pasted text is read at once. The page says a web copy and an app copy on one phone are two separate devices.
- `TypeCode`: one row per line, Enter adds a row, a pasted block fills rows, the wrong row is marked and the message sits under it: "Line 2 does not match. Check it again."
- `JoinHandler` now takes a link, text or a circle, with the same name field and counter. `QrScanner` got a `fallbacks` prop (default true, so Sync is unchanged).
- After a join (circle page and `/join`) both apps go to `/sync?joined=1`. `SyncScreen` shows `JoinedSteps`: "Joined, 1 of 3", step 2 "Get records from the device you joined from.", step 3 "Then send your own records back". The button names come from `ASK_LABEL` and `ANSWER_LABEL` in `sync-view.ts`, so T7 changes two constants.
- Core was not changed. `pair-view.ts` holds the view logic (`nameCount`, `startBlockReason`, `defaultDeviceName`, `joinDoorOrder`, `hasCamera`, `readJoinText`, `readTypedLines`, `SHARE_WARNINGS`). `FACE_TO_FACE` was removed because no screen shows it any more.
- Apps: `circle`, `join` and `sync` routes of both apps pass the new props. `/join` without a fragment now shows the doors instead of an error. No shadcn component was added, so `bun.lock` was not touched. App-only parts (welcome card, T2) were not in this item.
- `VisitForm` said "N of 160 bytes". The extended plain-words test caught it. It now says "N of 160 letters used".

## Tests (seen in this session)

- `bun test packages/kit`: 180 pass, 0 fail (21 in `pair-view.test.ts`, up from 6). `bun test packages tools scripts`: 361 pass, 0 fail.
- `plain-words.test.ts` now also reads `apps/*/src/lib/components/*.svelte` (landing excluded) and the new pair-view strings.
- `bun run e2e` (ports 5191 and 5192): 16 passed, exit 0. New: `e2e/join-flow.spec.ts` (6 tests) and a state walk in `e2e/a11y-names.spec.ts` (2 tests) that checks control names on start form, too-long name, circle started, each add door, danger zone, each join door, paste error, type error, join confirm and first sync. The join spec runs a typed code between two browser contexts (one wrong character gives "Line 2 does not match. Check it again." and no join, then the fixed code joins), a pasted message holding a link, a bare `v1.` text, the camera path (camera not asked until the tap, asked once after), the no-camera path (paste focused, no camera error), a not-a-code paste, a native build (bare `v1.`, "Android phone"), and the start form counter in both apps. Console error, other origin and cookie assertions are kept.
- `bun scripts/verify.ts --fast`: exit 0 (wire-freeze, format, lint, types, unit tests pass; builds and e2e are skipped in fast mode).
- `svelte-check` in Visits and Tally: 0 errors, 0 warnings.
- `bun scripts/check-repo.ts`: 9 of 10 pass. `no-em-or-en-dash` fails on two generated, git-ignored Android bundles (`apps/*/android/app/src/main/assets/public/_app/immutable/chunks/*.js`, left by a `cap sync`). Neither is mine and neither is tracked.

## Screenshots and what each round improved

Files: `.kiro/reports/screens/join-r1-*` and `join-r2-*`, 13 screens each (first-run, start, start-over, success, doors-qr, doors-link, doors-code, join-nocam, join-cam, paste, type-error, join-confirm, after-join) at 390 and 1280 px, light and dark (52 per round). I looked at the 390 light set for round 1 and at 390 light, 1280 light and 1280 dark for round 2. I did not open every dark 390 picture.

Round 1 found:
1. The three doors looked like plain rows with no hint they open, and no line saying which fits.
2. The paste door repeated its own name as the field label.
3. Three equal warning boxes stacked on the link door looked heavy.
4. The red "Danger zone" competed with the success message.
5. The typed code error sat below all rows, away from the wrong one.
6. The joined steps were a plain list.

Round 2 changed: a chevron and a "Best when..." line on every door; door named "Paste a link or code" (the field keeps "Paste a join link or code"); link warnings merged into one note; Danger zone in muted text; error message under the wrong row; success card with a check icon; steps with a check, a ring on the current step and a muted ring for the last. Round 2 pictures show these. A third look found no further problem worth a change (the QR sits left in a wide card, which is fine).

## Not tested

- A real phone camera, a real scan of the QR, Share and Open Messages on a phone, and the Android app itself. The camera is a fake that refuses. The native case is only a faked `window.Capacitor`. `navigator.share` is absent in headless Chromium, so the Share button was never shown or pressed.
- Safari lists no camera before permission, so a Safari phone with a camera may get the paste door first. Scan is one tap away.
- The `<details name>` exclusive groups need a recent browser. On an older one two doors can be open at once, and nothing breaks.
- Screen reader behaviour (names are checked by the DOM walk, not with a reader). Keyboard order was not walked by hand.
- Tally screenshots were not taken (Visits only, as asked). Tally has the same kit screens and its e2e passes.
- The `FileExchange` and Sync tabs, T2, T7, T11 to T18 are untouched.
