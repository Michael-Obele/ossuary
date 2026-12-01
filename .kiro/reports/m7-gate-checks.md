# Gate M7 checks

Run: 2026-11-27, from 13:27 WAT. Repo: /home/node/Documents/GitHub/ossuary.
No source, tasks.md or settings were edited. No commit, push or deploy. No servers were left running (checked on ports 5181 and 5182 at the end).

## 1. `bun run verify` (full)

Command: `bun run verify` (runs `bun scripts/verify.ts`). Exit code: **0**.

```
step          result  seconds
wire-freeze   pass       0.01
format        pass       5.94
lint          pass      64.20
types         pass      39.88
unit tests    pass      11.15
build:visits  pass      12.61
build:tally   pass      12.63
e2e           pass      26.57
```

Every step passed. No step was skipped.

## 2. App builds

Command: `bun run build` in each app (`vite build`).

- apps/visits: exit **0**. `built in 168.26ms`, `Wrote site to "build"`.
- apps/tally: exit **0**. `built in 183.20ms`, `Wrote site to "build"`.

## 3. svelte-check

Command: `bunx svelte-check --tsconfig ./tsconfig.json` in each app.

- apps/visits: exit **0**. `svelte-check found 0 errors and 0 warnings`.
- apps/tally: exit **0**. `svelte-check found 0 errors and 0 warnings`.

## 4. e2e

Command: `bun run e2e` (`bunx playwright test`). Exit code: **0**.

```
Running 7 tests using 1 worker
  ✓  1 [chromium] › e2e/a11y-names.spec.ts:94:3 › visits: every reachable control has an accessible name on each route
  ✓  2 [chromium] › e2e/a11y-names.spec.ts:94:3 › tally: every reachable control has an accessible name on each route
  ✓  3 [chromium] › e2e/contrast.spec.ts:62:3 › visits: every token pair meets its contrast target in light and dark
  ✓  4 [chromium] › e2e/contrast.spec.ts:62:3 › tally: every token pair meets its contrast target in light and dark
  ✓  5 [chromium] › e2e/offline.spec.ts:99:1 › visits opens every route offline after one online visit
  ✓  6 [chromium] › e2e/offline.spec.ts:103:1 › tally opens every route offline after one online visit
  ✓  7 [chromium] › e2e/two-devices.spec.ts:56:1 › two Visits devices converge over the Text tab in both directions
  7 passed (25.5s)
```

Pass 7, fail 0, skipped 0.

## 5. Sizes

Command: `bun scripts/sizes.ts`. Exit code: **0**.

```
## visits
- first load JS, gzip: 100.8 KB (budget 200 KB)
- lazy chunks, gzip: 58.0 KB
- precache, raw: 511.1 KB (budget 1.5 MB)
## tally
- first load JS, gzip: 77.6 KB (budget 200 KB)
- lazy chunks, gzip: 79.3 KB
- precache, raw: 509.7 KB (budget 1.5 MB)
```

Budget misses: none.

## 6. release-finish requirements 1 to 3

Checked against `.kiro/specs/release-finish/requirements.md`.

| Row | Result | Evidence |
| --- | --- | --- |
| 1.1 manifest fields | pass (both apps) | name, short_name, start_url `/`, scope `/`, display `standalone`, theme_color, background_color, lang `en` present. Icons 192 and 512 in `any` and `maskable`. |
| 1.2 service worker, autoUpdate | pass | `registerType: 'autoUpdate'` in apps/visits/vite.config.ts line 33. `apps/visits/build/sw.js` exists. The SPA fallback is set. Tally config not separately read. |
| 1.3 offline, every route | pass (both apps) | e2e tests 5 and 6 passed. |
| 1.4 build id on About | pass (code present) | `__BUILD_ID__` is defined in vite config and used in apps/visits/src/routes/about/+page.svelte. Not checked in a browser. |
| 1.5 `_redirects` | pass (both apps) | `/*  /index.html  200` in apps/visits/static/_redirects and apps/tally/static/_redirects. |
| 2.1 icons and make-icons script | partial | PNG icons present in both static folders. The 10 percent safe zone and the 180 px touch icon were not measured. |
| 2.2 teal and amber icons | not checked | Icon colours were not compared with the tokens. |
| 3.1 to 3.3 two-device test | **FAIL for Tally** | `e2e/two-devices.spec.ts` covers Visits only. The requirement says "a patient (Visits) or an entry (Tally)" for each app. No Tally two-device test exists, although tasks.md 2.1 names both apps. |
| 3.4 console errors fail the test | pass | Lines 121 and 122 of two-devices.spec.ts. Visits only. |
| 3.5 e2e starts its own servers | pass | playwright.config.ts `webServer` on 5181 and 5182. No listeners were left after the run. |

Failing row: **3.1 to 3.3 for Tally**. The two-device test does not run against the Tally app.

## Notes

- The e2e run prints console output from the contrast test. These are report lines, not errors.
- Not done: Requirement 4.1 asks for sizes to be recorded in `.kiro/evidence.md`. That file was not edited, as the rules for this item say.
