# First run and sync UX (T2, T7, T8, T11, T12, T13)

Date: 2026-12-02. Commits are local, not pushed.

| Commit | What |
| --- | --- |
| `09dfc3e` | `feat(kit): name sync actions by outcome and add the success card` (T7, T8, T12 source and unit tests) |
| `aee7415` | `test(e2e): cover the sync card, tab hints and the new action names` |
| `8cd19a0` | `feat(kit): add demo mode, the demo leave screen and the first frame helper` (T11 kit part) |
| `1bf4e5b` | `feat: add the welcome card, try it alone and a still first frame` (T2, T11 app part, T13) |
| `1f7c075` | `test(e2e): cover the welcome card, the demo, the first frame and new tokens` |
| `e66689d` | `docs: describe demo mode, the first frame and the sync card` |
| `1e9bee8` | `feat: tidy the demo screens and the sync card after the second look` (screenshot round 2) |
| `b874750` | `docs: add the first run and sync report and screens` |

## What was built, and where each decision sits

**T7 names.** `ASK_LABEL` is "Get records from another device", `ANSWER_LABEL` is "Send my records to another device" (`packages/kit/src/sync-view.ts`). "Ask for updates" and "Answer a request" no longer appear in `packages`, `apps`, `e2e`, `docs` or the `transport-and-kit` spec (the older reports and the brief still quote them as history). `messages.ts` said "Ask for updates again", now "Get the records again". The first button follows `defaultDirection`: Get after joining or with no records, otherwise Send; after one direction inside an hour, the other one. After the first direction the card offers "Now do the other direction". The kit counts records with the new `Ossuary.recordCount()` (bookkeeping collections left out).

**T8 tabs.** A device with no `videoinput` opens on Text (`defaultTab`, checked on mount, and only if the person has not chosen yet). Each tab has a one-line hint under it, outside the button, so the button's name stays "Camera", "File", "Text": "Best when side by side.", "Best when you can pass a file.", "Best when you only have chat or texts." Code size and speed sit under "More options". The speed slider moved from `QrLoop` to `SyncScreen` (it showed under every code before), and `QrLoop` now takes `fps` as a plain prop.

**T12 sync card** (`SyncSummary.svelte`). This device chip, other device chip, a line with the direction, the direction sentence, "Added N changes. M were already here.", the per collection list, problems in a bordered note, the match line, then the buttons.

- The match line `Both devices have the same records.` shows only when `matchClaim` is true: this direction and the other one both finished within an hour, both clean, and the circle has exactly two devices. One pass never shows it. Clock drift, a schema problem or a damaged part makes that pass not clean, and the line is hidden. Unit tests cover each case (`sync-view.test.ts`), and `sync-card.spec.ts` checks one pass and two passes in both apps.
- **Where the state lives:** the newest finished direction of each kind is written to the store's meta table under `ossuary.exchange` (`Ossuary.noteExchange`), so a reload keeps it and the second pass can say "same". `leave()` clears it with the rest of the store. It is not in local storage.
- **Limit, stated in code and docs:** a response does not name its sender, so with three or more devices a device cannot tell that both directions were with the same one. The match line stays hidden there. A sending device cannot see the other side's problems, so it writes "clean" for its own send. Edits between the two directions are not seen (`shortcut:` comment on `matchClaim`).
- **Sending side:** its card says "Records went from this device to Another device" until the next sync teaches it the other name. It shows the match line after its second direction when the first one it finished was clean.
- **Motion.** In `packages/kit` it is CSS only: the line draws over 600 ms (`stroke-dashoffset`), the arrow head fades in, the text settles once over 250 ms, all inside `@media (prefers-reduced-motion: no-preference)`. Tally passes `calm`, so nothing moves, and its `SyncTotals` snippet shows today's cash in, credit, expenses and net in a row inside the card (no count-up, no colour change). I did **not** use sv-animations: the kit may not import it, and an app side snippet for a beam would add the `motion-sv` dependency to Visits for a 600 ms line that CSS draws. `animated-beam` stays a landing page thing. The first load of Visits is 112.6 KB gzip (budget 200 KB).
- Reduced motion test: `sync-card.spec.ts` emulates `reduce`, finishes the second direction and asserts `document.getAnimations().length === 0`. The same spec asserts that the Visits card does run animations without it, and that Tally runs none.

**T2 welcome.** `apps/*/src/lib/components/Welcome.svelte`, shadcn `Card` and `Button`, max width 28rem. App name as the one `h1`, one sentence, the three lines (words in the kit's `WELCOME`, so both apps agree), "Start a circle" and "Join a circle" as buttons (they call `goto`), and "Try it alone first" as a text button under a rule. The layout of Visits now has no patient list column while there is no circle (the list showed the same message again), and its demo banner is off before a circle exists (it showed "Demo data only" on the welcome card).

**T11 try it alone.** Ruling: *demo mode is not a circle.*

- The demo records live in a second IndexedDB named like the real one plus `-demo`. A per app flag in local storage (`ossuary-visits.mode`) picks which store the page opens (`initOssuary`). The real store is never opened in demo mode, so it stays empty and has no circle.
- Inside the demo store a one-device circle named `Demo` lets the existing screens run. That store refuses to join another circle like any store (test: `demo-mode.test.ts`, "a demo device is in a circle, so it still refuses to join another one"), so the rule in `docs/protocol.md` section 7 stays true. The real store has no circle until the person makes or joins one.
- "Start a circle", "Join a circle" and a join link opened in demo mode all show `LeaveDemo`: the type-the-word screen. Typing `demo` empties the demo store (`Ossuary.leave('Demo')`), clears the flag and the demo key list, and reloads on the real store, keeping the link's fragment. The real store is not read or written at any step (test: a second store with a circle and a record is unchanged).
- **Difference from the brief, on purpose:** the brief says the confirmation "deletes only the demo records". The demo store also holds anything the person typed while trying the app, and that goes with it, because those records live in the same throwaway store. The screen says so and shows the count ("everything on this device ... N records in all"). The real store, the only place real records can be, is not touched. If you want the person's own demo-time records kept, that needs a copy into the real store and would put demo records next to real ones, so I did not do it.
- Settings, Sync, Circle and Join all lead to the same `LeaveDemo` while in demo mode. The status badge is hidden in demo mode (it said "Demo circle, 1 device, Never synced").
- Old "Load demo data" inside a real circle is unchanged.
- `docs/protocol.md` section 7 and `docs/ux.md` section 2.1 state this.

**T13 first frame and duplicate message.** Each `app.html` draws `#boot` (icon, app name, a rule) in the theme colours, with a matching `prefers-color-scheme` block for when scripts are off (the `.dark` class is added by a script). The layout removes it as soon as the store is open (and the demo store is ready), or after 6 seconds. With scripts off the page shows the name, and `<noscript>` says "needs JavaScript". `apps/*/test/boot-frame.test.ts` compares the frame's colours with `layout.css` (light, dark, and the system dark block), so a changed token fails a test. On a wide screen `/sync` without a circle now shows "This device is not in a circle yet" once (checked: count 1 at 1280 px). The duplicate came from Visits' list column; it is gone. `offline.spec.ts` passes.

**Not part of the brief, fixed on the way:** `e2e/contrast.spec.ts` had ports 5181 and 5182 written in; it now uses the helper, so the port override works. A layout with two trees lost "Your circle is ready." when the circle started, so Visits now uses one `main` for both states.

## Tests (all seen in this session)

- `bun test packages/kit`: 212 pass, 0 fail (was 180). New: `sync-view.test.ts` (direction names, defaults, `matchClaim`), `sync-session.test.ts` (match line across two directions, reload keeps the log, leaving forgets it, `recordCount`), `demo-mode.test.ts` (flag, typed word, join refused, only the demo store emptied, boot frame), `plain-words.test.ts` (new strings).
- `bun test apps/visits/test/boot-frame.test.ts apps/tally/test/boot-frame.test.ts`: 8 pass.
- `bun run e2e` on ports 5191 and 5192 (5181 and 5182 were in use): **29 passed, 0 failed, exit 0** (was 19). New: `sync-card.spec.ts` (3), `first-run.spec.ts` (8), demo states in `a11y-names.spec.ts` (2), and two token pairs in `contrast.spec.ts` (`--primary` on `--card` and on `--background`; both pass in light and dark). The console error, other origin and cookie assertions were not loosened and the new specs repeat them.
- `bun scripts/verify.ts --fast`: exit 0 (wire-freeze, format, lint, types, unit tests pass; builds and e2e are skipped in fast mode), run on the final tree.
- `bun scripts/sizes.ts`: Visits first load 112.6 KB gzip, Tally 88.9 KB, landing 59.8 KB; precache 581.4 KB and 580.1 KB. No budget missed. I did not measure the size before my first commit, so I cannot give the exact growth (the earlier report from 2026-11-27 had 100.8 and 77.6 KB before the join flow).
- `bun scripts/check-repo.ts`: 9 of 10. `no-em-or-en-dash` fails on two generated, untracked files under `apps/*/android/app/src/main/assets`. Not mine.
- `svelte-check` in Visits and Tally: 0 errors, 0 warnings.
- The first `verify --fast` runs failed once on a lint rule (`no-floating-promises`), once on `no-unsafe-argument` (typed `(i: LeaveIntent)` fixed it), once on screenshot scripts inside `.kiro` (moved to `e2e/shots/`), and once on `Property 1: a seeded run replays exactly` timing out at 5000 ms while a second job loaded the machine. It passed on the rerun when nothing else ran.

## Screenshots and what each round changed

Files: `.kiro/reports/screens/first-run-r1-*` and `first-run-r2-*`, 8 screens per app at 390 and 1280 px, light and dark (64 per round): `boot` (scripts off), `welcome`, `demo-list`, `demo-leave`, `sync-idle` (after joining), `sync-tabs`, `card-one` (after one direction), `card-two` (after the second). Made by `SHOT_ROUND=r1 E2E_VISITS_PORT=5191 E2E_TALLY_PORT=5192 bunx playwright test -c e2e/shots/shots.config.ts`. I opened these at 390 light (Visits welcome, card-one, sync-tabs; Tally card-two, demo-leave), and 1280 dark (Visits welcome, card-two), plus the Tally boot picture dark in both rounds. I did not open every one of the 128.

Round 1 showed:
1. The Tally first frame in dark mode drew light colours when scripts were off (no `.dark` class without a script).
2. In demo mode the status badge said "Demo circle, 2 devices, Last synced just now" and "Demo, 1 device, Never synced". A demo has no devices to count.
3. The leave screen said "anything you added while trying the app, 39 records in all", which read as if the person had added 39.
4. Tab hints wrapped to three lines at 390 px.
5. The two chips on the success card looked the same, so "this device" did not stand out. The line between them was short at 1280 px.

Round 2 changed: a system dark block in the first frame; the status badge hidden in demo mode (header and side nav); the leave warning now reads "This removes everything on this device: the demo data and anything you added while trying the app. N records in all."; hints cut to one or two lines ("Best when side by side."); this device chip tinted with the secondary colour and a primary border; the line grows to 7rem on wide screens. Round 2 pictures show these. Seen but left alone: the list "device details: 2 added" under the counts is an existing copy line for bookkeeping records; Visits still shows its old "Demo data only" banner on a real circle that holds no patients (existing behaviour, kept).

## Not tested

- A real phone, its camera, a real QR scan, the Android app itself, Safari and Firefox. All of the above ran in Playwright's Chromium (a cached build 1248) only.
- Keyboard order was not walked by hand, and no screen reader was used. Names are checked by the DOM walk in `a11y-names.spec.ts`; axe is not installed. The new screens are in that walk (welcome on `/`, the demo states `/`, `/settings`, `/sync`, `/circle`, `/join`).
- The loading state after 200 ms for the demo start (the page reloads on a still first frame, so the old "Loading" text shows only if the store takes longer than a moment) was not slowed down to look at.
- The 200 percent zoom check of the brief (T17) was not done.
- Three or more devices in a circle: the match line stays hidden by design, and only a unit test covers it (`devices: 3`), no browser run.
- Edits made between the two directions are not noticed, so "same records" could be wrong then (named in the code).
- An older browser that blocks local storage: "Try it alone first" shows its error line (`WELCOME.aloneFailed`), covered by the flag unit test, not by a browser run.
- `e2e/first-run.spec.ts` uses ports from the override. The default ports were not tried because other processes held 5181 and 5182.
