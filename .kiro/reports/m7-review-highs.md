# M7 review highs: H1, H2, H3

Date: 2026-11-27. Worker: kirocrew-worker, item it_7078aa26. Source: `.kiro/reports/m7-review.md`, highs H1 to H3.
No commits, pushes or deploys. No edits to tasks.md, mcp.json, plan/ or product code. No pkill.

## Changes

- H1: `e2e/two-devices.spec.ts` and `e2e/two-devices-tally.spec.ts`. The device helper adds a `context.on('request')` listener that records any request whose protocol is not data or blob and whose origin is not the app origin. The test then asserts the foreign list is empty and `context.cookies()` is empty for both devices.
- H2: `e2e/offline.spec.ts`. The page gets a `console` listener for `error` messages, next to the existing `pageerror` listener. The final assertion covers both lists.
- H3: `package.json` script `e2e` now runs `bun run --filter visits build && bun run --filter tally build && bunx playwright test`. This is the smaller change. It needs no globalSetup file.
- Prettier ran on the three touched spec files.

## Commands

| Command | Exit | Key output |
| --- | --- | --- |
| `bunx prettier --write` on the 3 spec files | 0 | two changed, offline unchanged |
| `ss -ltn` for 5181 and 5182, before run | n/a | both free |
| `bun run e2e` (`/tmp/m7-highs-e2e.log`) | 0 | visits and tally build run first, both exit 0. "8 passed (36.7s)". Tests 1 to 8 all ✓ (a11y x2, contrast x2, offline x2, two-device x2). |
| `bun scripts/verify.ts --fast` (`/tmp/m7-highs-verify.log`) | 0 | wire-freeze, format, lint, types, unit tests all pass. build and e2e skipped by `--fast`. |
| `bun run --filter visits build` | 0 | build exit 0 |
| `bun run --filter tally build` | 0 | build exit 0 |
| `ss -ltn` for 5181 and 5182, after run | n/a | both closed |

The Vite PWA warning "prerendered/**/*.{html,json} doesn't match" appears in the tally build log. It was there before this change and does not fail the build.

## Results

- All 8 e2e tests passed with the new checks in place. No new check failed, so nothing was blocked and no product code changed.
- The foreign-origin and cookie checks passed for both two-device tests. The offline console-error check passed for both apps.

## Not checked

- The new checks were not run against a deliberately broken build, so it is not shown that they fail on a real violation.
- `bun run verify` (full) was not run. Only `--fast` and the two builds.

Risk: none found. The e2e script now builds both apps on every run, so each run takes longer than before by the build time.
