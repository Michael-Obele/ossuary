# Gate M7 review (read-only)

Date: 2026-11-27. Reviewer: kirocrew-worker, review item it_50cad8de.
Scope: `.kiro/specs/release-finish/requirements.md` Requirements 1 to 3, and `.kiro/specs/ossuary-full-build/tasks.md` tasks 23.1 to 23.7.
Requirements 4 and 5 of release-finish are outside this review. Tasks 23.8 to 23.10 are outside this review.

What I ran (read-only, no source edits, no commits, no pushes):
- `bun run e2e` from the repo root: exit 0, 8 of 8 passed, 0 skipped (log at `/tmp/m7-review-e2e.log`). Ports 5181 and 5182 were free afterwards.
- `bun scripts/sizes.ts`: exit 0, no miss. Visits first load 100.8 KB gzip, Tally 77.6 KB.
- Read the code, the e2e specs, the build output and the reports listed in each row.

Not run: `bun run verify` (the M7 reports say it passed; I did not rerun it), device tests, and any browser check of the About page or the icons on a phone.

Blocker count: 0. High count: 3. Medium count: 9.

## Requirement rows

| Row | Verdict | Evidence |
| --- | --- | --- |
| 1.1 Manifest fields, icons 192 and 512 in any and maskable | pass (both apps) | `apps/visits/build/manifest.webmanifest` and `apps/tally/build/manifest.webmanifest` hold name, short_name, start_url `/`, scope `/`, display `standalone`, lang `en`, theme_color, background_color and four icons. Source: `apps/visits/vite.config.ts` lines 36 to 62, `apps/tally/vite.config.ts` lines 37 to 63. Both `app.html` files link the manifest (line 7). |
| 1.2 Service worker, autoUpdate, precache, navigations to index | pass, docs stale (see M5) | `registerType: 'autoUpdate'` in both configs (line 33). `navigateFallback: '/'` and `fallbackMapping: '/'` in both (`vite.config.ts` lines 30 and 64). Registration at `/sw.js` with scope `/`: `apps/visits/src/routes/+layout.svelte` line 32, `apps/tally/src/routes/+layout.svelte` line 24. `apps/*/build/sw.js` exists. |
| 1.3 Offline after first visit, every route renders | pass for the listed routes, gaps (H2, M1, M2) | `e2e/offline.spec.ts` ran and passed for both apps (log lines for tests 5 and 6). Visits list: 9 routes plus one real patient detail (lines 10 to 22). Tally list: 9 routes plus `/customers/unknown-customer` only (lines 27 to 39, line 85). The check is an `h1` attached in the DOM (`toBeAttached`), not a visible heading. |
| 1.4 Build id on About, changes every build | unverified | Code only: `apps/visits/src/routes/about/+page.svelte` line 7 and the Tally twin read `__BUILD_ID__`. `buildId` in both configs uses the minute plus a random suffix (line 7). No test builds twice or reads the About text (M8). |
| 1.5 `_redirects` holds `/*  /index.html  200` | pass (both apps) | `apps/visits/static/_redirects` and `apps/tally/static/_redirects`, 21 bytes each, same text. Copied into both `build/` folders. |
| 2.1 Icons from one SVG per app, 192 and 512 any and maskable, 180 touch, favicon | pass for presence and sizes; safe zone not re-measured | `scripts/make-icons.ts` exists. `file` on each `static/*.png` shows 192, 512, 180 and 32 px. `apple-touch-icon` and `favicon-32` linked in `apps/visits/src/app.html` lines 8 and 9. Tally `app.html` does not link the 180 px touch icon or the 32 px favicon (see L1). The 10 percent safe zone rests on the worker's pixel reading (mark from x 130 to 382 of 512, `m7-gate-recheck.md`). I did not measure it. |
| 2.2 Visits teal, Tally amber, from tokens | pass | `apps/visits/static/icon.svg` fill `#006768`. `apps/tally/static/icon.svg` rect fill `#915200` (line 2). Both match the light `--primary` tokens in each `layout.css` as the worker converted them. |
| 3.1 Two isolated contexts on a served build | pass | `e2e/two-devices.spec.ts` line 8 and `e2e/two-devices-tally.spec.ts` line 8 call `browser.newContext()` for each device. Builds are served by `vite preview` (`playwright.config.ts` lines 20 to 37). The e2e script does not build first (H3). |
| 3.2 Circle, join, add record, Ask and Answer via Text tab, record in B | pass (both apps) | Test passed in the run. Visits: `e2e/two-devices.spec.ts` lines 56 to 95. Tally: `e2e/two-devices-tally.spec.ts` lines 59 to 98. |
| 3.3 Reverse direction, lists equal | pass (both apps) | Visits direction 2 at `e2e/two-devices.spec.ts` lines 97 to 119 (`expect(namesB).toEqual(namesA)` at line 119). Tally direction 2 at `e2e/two-devices-tally.spec.ts` lines 100 to 122. |
| 3.4 Test fails on console error | pass (both apps) | Console listener at `e2e/two-devices.spec.ts` lines 11 to 13, asserted at lines 121 and 122. Tally: lines 124 and 125. The offline and a11y tests do not check console errors (H2). |
| 3.5 `bun run e2e` starts and stops previews on 5181 and 5182 | pass | `playwright.config.ts` webServer entries on 5181 and 5182 with `reuseExistingServer: false`. Ports were free after the run. The script itself is `bunx playwright test` (`package.json` line 18), so it does not build (H3). |

## Task checks (23.1 to 23.7)

| Task | Verdict | Note |
| --- | --- | --- |
| 23.1 manifest, worker, build id, redirects | pass, docs drift | M5 and M8. |
| 23.2 icons and make-icons script | pass | L1, L2. |
| 23.3 Playwright config and two-device test | fail (H1) | The task asks for a network-origin check and a no-cookies check. `grep` finds no `cookies`, no request listener and no `route(` in `e2e/`. |
| 23.4 Offline check, every route, no console error | fail (H2) | Offline test only listens for `pageerror` (`e2e/offline.spec.ts` line 71). |
| 23.5 Accessibility tree checks | partial (M2) | Name check only. No visible-label check. |
| 23.6 Contrast test, light and dark, both apps | pass, coverage gap (M3) | Run passed. Lowest border values from the run: Visits 3.21 light and 3.10 dark, Tally 3.22 light and 3.02 dark. Focus ring is at least 5.9 in light and 9.6 in dark. |
| 23.7 Size report with budgets and misses | pass for the script, gap in the budget (M6) | `bun scripts/sizes.ts` exit 0, no miss. |

## Findings

### Blocker

None.

### High

- H1. Task 23.3 asks for a fail on any request to another origin and a check that the context holds no cookies. Neither exists in `e2e/two-devices.spec.ts` or `e2e/two-devices-tally.spec.ts`. The m7-23-3 report does not claim them, but the task requires them. Fix: add a `request` listener that fails on a foreign origin, and assert `context.cookies()` is empty.
- H2. The offline test (task 23.4) must fail on a console error. `e2e/offline.spec.ts` line 71 only collects `pageerror`. A `console.error` during an offline route load passes the test. Fix: add the same `console` listener the two-device test uses.
- H3. `bun run e2e` (`package.json` line 18) runs `bunx playwright test` and does not build. The webServer serves whatever is in `apps/*/build`. Run alone after a source change, the e2e run can pass on a stale build. `bun run verify` builds first, so the verify path is safe. Fix: add `bun run --filter visits build && bun run --filter tally build` in front of the e2e script, or a Playwright `globalSetup` build.

### Medium

- M1. Route coverage is not every route. Visits a11y (`e2e/a11y-names.spec.ts` lines 10 to 22) skips `/patients/[id]`. Tally offline and a11y skip `/customers/[id]` with a real customer: the offline test only opens the no-circle and not-found branches (`e2e/offline.spec.ts` line 85). Its main branch with a record is never opened offline.
- M2. The a11y test checks accessible names only (`e2e/a11y-names.spec.ts` lines 1 to 5). Requirement 4.3 and task 23.5 require a visible label on every form control. Nothing checks visible labels. The worker disclosed that axe is absent.
- M3. The contrast test uses a fixed pair list (`e2e/contrast.spec.ts` lines 14 to 30) but its title says "every token pair". Pairs used in the kit are not in the list: `text-foreground` on `bg-muted` in `packages/kit/src/components/DemoBanner.svelte` line 14, and `border-border` on `bg-card` cards. The `--warning` token (Visits `layout.css`) is not tested. Fix: rename the test, or add these pairs.
- M4. `.kiro/evidence.md` line 1290 says "Tally still uses index.html". The code says otherwise: `apps/tally/vite.config.ts` lines 31 and 65 use `'/'`. The same section (lines 1287 and 1288) gives Tally lazy chunks of 81.1 KB and precache of 514.2 KB. My run of `bun scripts/sizes.ts` gave 79.3 KB and 509.7 KB. The M7 reports used the later numbers. Fix: update the evidence section.
- M5. `docs/ux.md` line 95 says the navigation fallback is `index.html`. Both configs now use `/` (`vite.config.ts` line 65 in each app). The docs were not updated. The rule that docs match the code applies here.
- M6. The size budget in `docs/ux.md` line 85 is per app route, and task 23.7 says "per route". `scripts/sizes.ts` measures only the start, app and node 0 chunks (lines 66 to 76). Its comment at lines 4 and 5 says route chunks are not counted. The "no miss" result therefore covers the root layout only. Fix: measure each route's static graph, or record the gap in the evidence file as a budget not checked.
- M7. Both layouts swallow service worker registration errors with `.catch(() => {})` (`apps/visits/src/routes/+layout.svelte` line 32, `apps/tally/src/routes/+layout.svelte` line 24). If the worker fails, the user sees no sign. The offline test would fail, but the app would not say why.
- M8. Requirement 1.4 (build id changes on each build) has no test. The check in `m7-gate-recheck.md` is a code read.
- M9. The maskable icons are byte-identical to the "any" icons (`cmp` exit 0 for 192 and 512 in both apps). The 10 percent safe zone is not a separate design. This is allowed only because the mark already sits inside the central 80 percent. Say so in the evidence file.

### Low

- L1. Tally `app.html` has no `apple-touch-icon` or 32 px favicon link. Visits has both (`apps/visits/src/app.html` lines 8 and 9).
- L2. `apps/visits/src/pwa-register.d.ts` is dead after the worker change. Nothing in `apps/visits/src` imports `virtual:pwa-register`.
- L3. `e2e/two-devices-tally.spec.ts` reads the entry list with `ul.flex.flex-col.gap-2 > li .text-sm.text-muted-foreground`. A styling change breaks the test.
- L4. `playwright.config.ts` line 6 hard-codes `/home/node/.cache/ms-playwright/chromium-1248`. It falls back to Playwright's own browser when the path is absent, so it is safe on other machines, but the path is machine-specific.
- L5. The offline test checks `h1` with `toBeAttached`, which passes for a hidden heading.

## Report claims the code does not back

- Evidence line 1290 (Tally uses index.html): contradicted by `apps/tally/vite.config.ts` (M4).
- Evidence lines 1287 and 1288, Tally sizes: differ from the current run (M4).
- `m7-gate-recheck.md` says "2.1 ... the 10 percent safe zone holds": not measured in this review (see the Requirement 2.1 row).
- `m7-gate-checks.md` marked Requirement 3.1 to 3.3 as a Tally fail. `m7-tally-two-device.md` and `e2e/two-devices-tally.spec.ts` fix that. This is superseded, not wrong.

## Not checked

- `bun run verify` (I used the e2e run only).
- Android install, the cold-start budget and a real phone.
- Requirements 4 and 5 and tasks 23.8 to 23.10.

Risk: H3 can give a false pass after a source change if someone runs `bun run e2e` alone.
