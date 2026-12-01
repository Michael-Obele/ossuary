# M3 review fixes (high 1 and 2, medium 6 and 7)

Nothing committed. No box ticked. progress.md, evidence.md, tasks.md, core, transport, wire.ts untouched. No `.kiro/unfreeze`.

## High 1 and 2: every kit state seen once in Chromium

How: a temporary route `apps/visits/src/routes/kit-states/+page.svelte` built two in-memory devices (Amina phone, Bayo phone, circle "Mushin Clinic", 90 demo patients on Bayo) and rendered one state per `?s=` value. A Playwright script clicked through the real screens and pasted real code text where a camera would read it. Chromium 1248, 420 px wide. Visits dev server on port 5181 only, started and stopped by the script. The route and the script are deleted (`ls apps/visits/src/routes` shows `layout.css`, `+layout.svelte`, `+layout.ts`, `+page.svelte`; `kit-states` is gone). Page text per shot is in `.kiro/reports/m3-screens/notes.txt`.

| State | Screenshot (in `/home/node/Documents/GitHub/ossuary/.kiro/reports/m3-screens/`) | Seen |
| --- | --- | --- |
| PairScreen idle | `01-pair-idle.png` | Start form, face-to-face warning. |
| PairScreen join tab | `01b-pair-join-tab.png` | Scanner area in "camera is blocked" mode with paste and picture fallbacks. |
| Circle ready | `02-pair-circle-ready.png` | Pairing QR, circle name, warning, join link, device list, typed leave form. |
| JoinHandler | `03-join-handler.png`, `03b-join-done.png` | "You are joining Mushin Clinic", warning, name field; after joining, the "already in a circle" sentence. |
| DeviceList | `04-device-list.png` | Two devices, "This device", "Last change: Just now". |
| SyncScreen idle | `05a-sync-idle.png` | Two actions. |
| Camera ask | `05-sync-camera-ask.png` | Request QR, "Sending part 1 of 1", "Scan the answer". |
| Camera answer with part grid | `06-sync-camera-answer-part-grid.png` (before: `06a-...`) | Grid of 6 parts, part 1 ticked, "Got 1 of 6. Keep the camera on the code." |
| File tab | `07-sync-file-tab.png` | "Save the file", file name, "Bring in the answer". |
| Text tab | `08-sync-text-tab.png` | "1 text message", part row, Open Messages, Copy. |
| SyncSummary | `09-sync-summary.png` | "Added 182 changes", per-collection lines, "Do the other direction", "Back to start". |
| Failure view | `10-sync-failure.png` | A request from another circle: "This code is from a different circle. Nothing was changed..." plus "Start over". |

Console errors seen across all pages: one, `Failed to load resource: 404` (the known favicon). No page errors after I gave the demo records valid keys (my first run threw "Bad record key" from my own demo page, fixed).

Things the screenshots show that are outside this item (not changed):
- The Camera, File, Text buttons and the Start/Join buttons use `aria-pressed` but show no visible selected state. A sighted user cannot tell which tab is on. Suggest a filled style for `aria-pressed="true"`.
- "device details: 2 added" in the summary reads a little technical.

## Medium 6

`packages/kit/src/pair-view.ts`: `pairErrorText` for a bad name now says "Use a shorter name. Up to 24 letters." (was "Use a name between 1 and 24 bytes. Short names are best."). `docs/ux.md` has no sentence for this error, so nothing to match; the sentence follows its plain-words rule (no jargon, no dash). Test updated in `test/pair-view.test.ts` (exact sentence, no "byte"). Limit: the real rule is 24 UTF-8 bytes, so a name with accents can fail under 24 letters; the form input already caps at 24 characters.

## Medium 7

New `packages/kit/test/plain-words.test.ts`. It uses the `messages.test.ts` ban list plus "byte", and the dash check. It reads all 12 `.svelte` files (template text, shown attributes, quoted sentences in script) and checks the sentences in `pair-view.ts`. Each file must yield some text. No existing sentence broke it. Proof it bites: I planted "packet" in `SyncScreen.svelte`, the test failed on that file, and I restored the file.

## Checks

| Check | Result |
| --- | --- |
| `bun test packages/kit` | 108 pass, 0 fail, 9 files (was 94, 8 files). Exit 0 reported by Bun's tail; fail count 0. |
| `bun run --filter @ossuary/kit check` | exit 0, 0 errors, 0 warnings |
| `bunx prettier --check` (touched files and `apps/visits/src/routes`) | exit 0 |
| `bunx eslint` (touched files) | exit 0 |
| svelte-autofixer | not run: no `.svelte` file was changed (the planted word was reverted) |

## Did not run, and not seen

- No real camera. In headless Chromium the camera is blocked, so the scanner showed its "camera is blocked" fallback in every scan state. Never seen: live video, rear/front switch, a code read from the camera, the QR loop animating on a phone, reduced motion, `QrScanner` stopping the camera on leave. Parts were fed through the paste box instead.
- The QR images were drawn, but I did not decode them back.
- No phone, no screen reader, no axe or contrast run, no 200% zoom check.
- Playwright IdbStore test and app builds were not re-run.

## Mistake to own

To stop a stuck dev server I ran `pkill -f "vite dev"`. That also stopped an unrelated Vite dev server for `/home/node/Documents/GitHub/thrift-and-credit` (it was running before I started). It needs a restart by its owner. The Visits server was stopped by the script.
