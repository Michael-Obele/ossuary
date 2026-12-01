# M7 task 23.3: Playwright config and two-device test (release-finish 2.1)

Result: the test passes. `bun run e2e` exit code 0, 1 of 1 passed. Two runs in a row gave the same result (run 1 at 7.9 s, run 2 at 9.0 s).
The Visits build exit code is 0.

## Cause of the earlier failure

The bundled service worker registration (`@vite-pwa/sveltekit` 2.0.4) calls `register('./sw.js', { scope: './' })`. The URL is relative to the page.
On `/patients/new` it resolves to `/patients/sw.js`. The static server returns the HTML fallback for that path, and Chrome reports the registration as `The script has an unsupported MIME type ('text/html')`.
Device B did not show it because its join link loads `/join`, and the relative URL resolves to `/sw.js` there. Device A loaded `/patients/new` directly.

## Fix

`apps/visits/src/routes/+layout.svelte`: the root layout now calls `navigator.serviceWorker.register('/sw.js', { scope: '/' })` in `onMount`. The call is skipped in dev with `import.meta.env.DEV`, because `sw.js` only exists in the build.
The `virtual:pwa-register` import was removed from this layout. `src/pwa-register.d.ts` is now unused and was left in place.
The console check in the spec was not changed.

## Files

- `/home/node/Documents/GitHub/ossuary/playwright.config.ts` (new). Two `webServer` entries: `vite preview` for Visits on 5181 and Tally on 5182, both `--strictPort`. Uses the cached Chromium 1248 path when it exists, or `CHROMIUM_PATH` when set.
- `/home/node/Documents/GitHub/ossuary/e2e/two-devices.spec.ts` (new). Visits only, with demo names. Console and page errors fail the test on both devices.
- `/home/node/Documents/GitHub/ossuary/apps/visits/src/app.html` (changed). Added `apple-touch-icon` and a 32 px `icon` link after the manifest link.
- `/home/node/Documents/GitHub/ossuary/apps/visits/src/routes/+layout.svelte` (changed). Service worker registration fix described above.
- Build output, not tracked: `apps/visits/build`, `apps/tally/build`, `test-results/`.

## Commands and exit codes

- `bun run --filter visits build`: exit 0 (after the fix; the build used Vite 8 and wrote `apps/visits/build`).
- `bunx svelte-check --tsconfig ./tsconfig.json` in `apps/visits`: 0 errors, 0 warnings, exit 0.
- `bun run e2e`: exit 0, 1 passed. Repeated: exit 0, 1 passed.

Browser: Chromium 156 (`chromium-1248` in the Playwright cache), passed to Playwright through `executablePath`. Playwright 1.65.1 expects chromium-1255, which is not cached. Nothing was downloaded.

## What the test covers

1. Device A starts the circle and reads the join link.
2. Device B opens the link and joins.
3. A adds "Demo Patient One". B asks on the Text tab, A answers, B brings in the answer. Both lists show the patient.
4. B adds "Demo Patient Two". A asks, B answers, A brings in the answer. Both lists show both patients.
5. No console or page errors on either device.

## Not checked

- Tally. The config starts its preview server, but no test covers Tally.
- Tally has the same bundled registration in `apps/tally/src/routes/+layout.svelte` (line 21). It will likely show the same MIME error on deep links. It was not changed, because this task scoped the fix to Visits.
- Offline behaviour, the accessibility tree and contrast checks (tasks 1.3, 2.2, 3.1).
- Real phones, the camera, and the File tab.
- `bun run verify` (task 5.1). Not run in this session.
- Both runs were headless Chromium on one machine.

## Other notes

- The registration code no longer uses `workbox-window`, so the update prompt is gone. `sw.js` calls `skipWaiting`, so a new worker takes over on the next navigation. The About page text says the worker updates on the next visit, which still matches.
- Nothing was committed or pushed. `tasks.md`, `evidence.md` and `progress.md` are unchanged.
- Preview servers were stopped by Playwright. Ports 5181 and 5182 refuse connections, and no `vite preview` process remains.
- `packages/kit/playwright.config.ts` and `apps/tally/src/app.html` are untracked in git. They were not created in this task and were not touched.

## Suggested commit message (for Michael)

`fix(visits): register the service worker at the root; add e2e two-device test`
