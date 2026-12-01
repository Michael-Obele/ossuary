# M7 Tally offline: service worker fix and offline test

Item it_9adcd00e. Scope: apps/tally, e2e/offline.spec.ts. No commits, no pushes, no deploys. tasks.md and mcp.json untouched.

## Changes

- `apps/tally/vite.config.ts`: matched Visits. Added `paths: { relative: false }`, the SPA fallback mapping (`fallbackMapping: '/'`, `fallbackRevision`), and `navigateFallback: '/'` in `generateSW`.
- `apps/tally/src/routes/+layout.svelte`: replaced the bundled `virtual:pwa-register` call with `navigator.serviceWorker.register('/sw.js', { scope: '/' })`, as Visits does. The bundled call used `./sw.js`.
- `apps/tally/src/routes/+page.svelte`: added a screen-reader `h1` "Today". The route had no heading, so the offline test could not find one.
- `apps/tally/src/routes/customers/[id]/+page.svelte`: added an `h1` to the no-circle branch ("Customer") and to the not-found branch ("Customer not found"). Both branches had no heading.
- `e2e/offline.spec.ts`: removed `test.fixme` and its shortcut comment. The Tally test now runs. No check was weakened.

## Commands and exit codes

| Command | Exit code | Result |
| --- | --- | --- |
| `bun run --filter tally build` | 0 | Built. `apps/tally/build/sw.js` and `_redirects` present. |
| `bunx svelte-check --tsconfig ./tsconfig.json` (apps/tally) | 0 | 0 errors, 0 warnings. |
| `bun run e2e` (first run, before the h1 fixes) | 1 | 6 passed, 1 failed: Tally `/` had no h1. |
| `bun run e2e` (second run) | 1 | Failed on `/customers/unknown-customer` (no-circle branch had no h1). |
| `bun run e2e` (final run) | 0 | 7 passed, 0 failed. Includes `tally opens every route offline after one online visit`. |
| `bunx prettier --check` on the 4 touched files plus the spec | 0 | All formatted. |

Final e2e run: a11y-names (visits, tally), contrast (visits, tally), offline (visits, tally), two-devices. All passed.

## Not checked

- Tally's unit tests (`bun test apps/tally`) and ESLint were not run in this item.
- The `loading` branch of the customer detail page still has no heading. The offline test does not hit it.
- Offline install on Android Chrome was not checked.
