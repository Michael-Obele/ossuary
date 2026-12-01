# Gate M7 recheck

Run on 2026-11-27 from about 13:42 WAT. Repo: `/home/node/Documents/GitHub/ossuary`. No source was changed. Nothing was committed, pushed or deployed. No processes were killed.

Note: `git log` fails because `main` has no commits yet. The working tree is untracked, so commit history could not be checked.

## Summary

| Check | Result |
| --- | --- |
| 1. `bun run verify` | exit 0, all 8 steps pass |
| 2. App builds | visits exit 0, tally exit 0 |
| 3. svelte-check | visits 0 errors, 0 warnings; tally 0 errors, 0 warnings |
| 4. `bun run e2e` | 8 passed, 0 failed, 0 skipped; includes `e2e/two-devices-tally.spec.ts` |
| 5. `bun scripts/sizes.ts` | exit 0, no budget miss |
| 6. release-finish Req 1 to 3 | all rows pass; no fail |

## 1. `bun run verify` (full)

Exit code: 0. Log: `/tmp/m7-verify.log`.

```
step          result  seconds
wire-freeze   pass       0.02
format        pass       9.50
lint          pass     101.58
types         pass      48.95
unit tests    pass      12.88
build:visits  pass      15.33
build:tally   pass      14.39
e2e           pass      33.30
EXIT=0
```

## 2. App builds

`bun run --filter visits build`: exit 0. Output ends `✓ built in 207.6860ms`, `Wrote site to "build"`, `Exited with code 0`.

`bun run --filter tally build`: exit 0. Output ends `✓ built in 198.7689ms`, `Wrote site to "build"`, `Exited with code 0`.

Both logs show the same Vite PWA warning: `One of the glob patterns doesn't match any files: prerendered/**/*.{html,json}`. The build passes. The warning is expected for an SPA with no prerendered pages (see the comment in `apps/*/vite.config.ts`).

## 3. svelte-check

`apps/visits`: exit 0. `svelte-check found 0 errors and 0 warnings`

`apps/tally`: exit 0. `svelte-check found 0 errors and 0 warnings`

## 4. `bun run e2e`

Exit code: 0. The Playwright config starts the preview servers on ports 5181 and 5182 itself.

```
  ✓  1 [chromium] › e2e/a11y-names.spec.ts:94:3 › visits: every reachable control has an accessible name on each route (2.6s)
  ✓  2 [chromium] › e2e/a11y-names.spec.ts:94:3 › tally: every reachable control has an accessible name on each route (2.0s)
  ✓  3 [chromium] › e2e/contrast.spec.ts:62:3 › visits: every token pair meets its contrast target in light and dark (686ms)
  ✓  4 [chromium] › e2e/contrast.spec.ts:62:3 › tally: every token pair meets its contrast target in light and dark (676ms)
  ✓  5 [chromium] › e2e/offline.spec.ts:99:1 › visits opens every route offline after one online visit (4.1s)
  ✓  6 [chromium] › e2e/offline.spec.ts:103:1 › tally opens every route offline after one online visit (3.1s)
  ✓  7 [chromium] › e2e/two-devices-tally.spec.ts:59:1 › two Tally devices converge over the Text tab in both directions (6.5s)
  ✓  8 [chromium] › e2e/two-devices.spec.ts:56:1 › two Visits devices converge over the Text tab in both directions (6.9s)
  8 passed (32.1s)
```

Skipped tests: none.

## 5. `bun scripts/sizes.ts`

Exit code: 0. No budget miss.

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

## 6. `.kiro/specs/release-finish/requirements.md`, Requirements 1 to 3

### Requirement 1: Installable and offline

| Row | Result | Proof |
| --- | --- | --- |
| 1.1 manifest fields and icons | pass | `apps/visits/vite.config.ts` and `apps/tally/vite.config.ts`, `manifest` block: name, short_name, start_url `/`, scope `/`, display `standalone`, lang `en`, theme_color, background_color, and four icons (192 and 512, purpose `any` and `maskable`) |
| 1.2 service worker, autoUpdate, index.html fallback | pass | `registerType: 'autoUpdate'` and `navigateFallback: '/'` in both vite configs; `spa.fallbackMapping: '/'` |
| 1.3 offline after first visit | pass | `e2e/offline.spec.ts`, tests 5 and 6 above |
| 1.4 build id changes every build | pass (by code) | `buildId` in both vite configs uses the current minute plus a random suffix; About renders `__BUILD_ID__` in `apps/*/src/routes/about/+page.svelte`. Not checked by building twice. |
| 1.5 `_redirects` | pass | `apps/visits/static/_redirects` and `apps/tally/static/_redirects` both contain `/*  /index.html  200` |

### Requirement 2: Icons

| Row | Result | Proof |
| --- | --- | --- |
| 2.1 PNG icons from one SVG per app | pass | `scripts/make-icons.ts` writes 192, 512, maskable 192 and 512, 180 apple touch and 32 favicon. `file` shows 192x192, 512x512, 180x180 and 32x32 for each app's `static/` PNGs. The mark spans x 130 to 382 of 512, inside the central 80 percent, so the 10 percent safe zone holds. The script itself adds no padding. |
| 2.2 teal for Visits, amber for Tally | pass | `apps/visits/static/icon.svg` fill `#006768`; `apps/tally/static/icon.svg` fill `#915200`. Converting the `--primary` light tokens in `docs/ux.md` (`oklch(0.46 0.09 195)` and `oklch(0.5 0.12 65)`) gives `#006768` and `#915200`. Match. |

### Requirement 3: Two-device browser test

| Row | Result | Proof |
| --- | --- | --- |
| 3.1 two isolated contexts, served build | pass | `e2e/two-devices.spec.ts` line 8 `browser.newContext()`; webServer runs `vite preview` on each app |
| 3.2 circle, join, add record, Ask and Answer through Text tab, expect record in B | pass | `e2e/two-devices.spec.ts` lines 56 to 91; test 8 passed |
| 3.3 reverse direction, lists equal | pass | `e2e/two-devices.spec.ts` lines 101 to 113; test 8 passed |
| 3.4 fail on console error | pass | `expect(a.errors).toEqual([])` and `expect(b.errors).toEqual([])` at lines 121 to 122; `page.on('console')` collects errors |
| 3.5 `bun run e2e` starts and stops preview servers on 5181 and 5182 | pass | `playwright.config.ts` `webServer` entries for both ports, `reuseExistingServer: false` |

Tally has the same test in `e2e/two-devices-tally.spec.ts` (test 7).

Failed rows: none.

## Open items

- The e2e test for Requirement 3.2 was read from the file, not from a step-by-step trace. The test passed, so the flow ran.
- No git history exists to check, because `main` has no commits.
