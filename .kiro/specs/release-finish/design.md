# Design Document

## Overview

Small, mostly configuration and scripts. The PWA uses `@vite-pwa/sveltekit`; the fallback is SvelteKit's own `src/service-worker.ts` with the `$service-worker` module.

#[[file:docs/ux.md]]

## Components and interfaces

| Piece | Where | Job |
| --- | --- | --- |
| PWA config | `apps/*/vite.config.ts` | `SvelteKitPWA({ registerType: 'autoUpdate', manifest, workbox: { navigateFallback: 'index.html' } })`, with the manifest values from `docs/ux.md` section 8 |
| Icons | `apps/*/static/` | Output of `scripts/make-icons.ts` using `sharp` on `apps/*/static/icon.svg` |
| Redirects | `apps/*/static/_redirects` | SPA fallback on Netlify |
| Build id | `apps/*/vite.config.ts` `define` | A constant set from the date and a short random string at build time; never hard-coded |
| e2e | `e2e/two-devices.spec.ts`, `playwright.config.ts` | Two contexts; `webServer` entries start `vite preview` on 5181 and 5182 after a build |
| Contrast test | `apps/*/src/lib/contrast.test.ts` | Parse the token blocks from `layout.css`, convert OKLCH to sRGB, check ratios |
| Size report | `scripts/sizes.ts` | Read each app's `build/` and print gzip sizes for the entry and lazy chunks |
| Third-party list | `scripts/third-party.ts` | Read installed packages' licence fields into `THIRD_PARTY.md` |

Facts that change per build (version, build id, dates) come from the repo or the build, never as literals.

## Error handling

If the PWA plugin fails to build under Kit 3.4, switch to the built-in service worker and record it. If an e2e step is flaky because of timing, wait on visible text, not on timers.

## Testing strategy

The e2e test and the contrast test are the proofs. Offline behaviour is checked in Playwright by switching the context offline after the first load and visiting every route.

## Correctness Properties

### Property 1: Contrast

*For any* token pair listed in the pairs table, the contrast ratio meets the threshold in both themes.

**Validates: Requirements 4.2**

### Property 2: Offline routes

*For any* route in each app's route list, with the context offline after one full load, the page renders its heading and no console error.

**Validates: Requirements 1.3**

### Property 3: Two devices agree

*For any* record added in either context, after one Ask and Answer pass in each direction both contexts show the same list.

**Validates: Requirements 3.2, 3.3**
