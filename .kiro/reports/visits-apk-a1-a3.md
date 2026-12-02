# Visits APK, A1 to A3

HANDOFF sections 3 and 4, items A1 to A3. Nothing was committed or pushed.

## A1 install (apps/visits)

Run in `apps/visits`:

```
bun add @capacitor/core @capacitor/android @capacitor/share @capacitor/filesystem
bun add -d @capacitor/cli
```

Installed: core 9.0.0, android 9.0.0, share 9.0.2, filesystem 9.0.0, cli 9.0.0 (dev). Both exit 0.

## A2 config

`bun run --filter visits build` exited 0 and printed `Wrote site to "build"`. adapter-static
default, so the folder is `apps/visits/build`. `apps/visits/capacitor.config.ts` has
`appId app.ossuary.visits`, `appName Visits`, `webDir 'build'`.

## A3 the four blockers

All native branches sit behind `isNative()` (`window.Capacitor.isNativePlatform()`), which is
false in browsers and tests. Web output is unchanged.

| Blocker | Change |
| --- | --- |
| 3.1 service worker | `apps/visits/src/routes/+layout.svelte`: native registers the file saver and skips the worker. Web path is the same code as before. |
| 3.2 PWA plugin | `apps/visits/vite.config.ts`: `vite build --mode native` uses plain `sveltekit(kitOptions)`; any other mode uses `withPwa(kitOptions, pwaOptions)`. New script `bun run build:native`. The options moved into two consts, so the diff looks large but is a re-indent. |
| 3.3 file save | `packages/kit/src/sync-view.ts`: `fileShareMethod(nav, files, native = isNative())` returns `'native'` first. `FileExchange.svelte` shows a Share button for it and calls the saver the app registered. `apps/visits/src/lib/native-save.ts` writes the file to the cache folder with `@capacitor/filesystem` and opens `@capacitor/share`. The plugins load by dynamic import, only natively. |
| 3.4 pairing | `PairScreen.svelte`: native shows the bare `v1.<payload>` (QR and link box) plus `NATIVE_CODE_NOTE` ("This code works only inside the app..."). Web still shows `<origin>/join#v1...`. |

New kit file: `packages/kit/src/native.ts` (`isNative`, `setNativeSaver`, `getNativeSaver`, `bareFragment`), exported from `index.ts`. The kit imports no Capacitor package.

Also: `capacitor.config.ts` added to `apps/visits/tsconfig.json` `include` so eslint can parse it.

Tests added: `packages/kit/test/native.test.ts`, and one case in `packages/kit/test/sync-view.test.ts`.

## Results seen

| Command | Exit | Result |
| --- | --- | --- |
| `bun test packages apps/visits` | 0 | 263 pass, 0 fail |
| `bunx svelte-check --tsconfig ./tsconfig.json` in apps/visits | 0 | 0 errors, 0 warnings |
| same in apps/tally (shares the kit) | 0 | 0 errors, 0 warnings |
| `bunx eslint . ../../packages/kit/src ../../packages/kit/test` in apps/visits | 0 | no output |
| `bunx prettier --check` on all touched files | 0 | clean |
| `bun run build:native` | 0 | `build/` has no `sw.js`, no `workbox-*.js`, no `manifest.webmanifest` |
| `bun run build` (web) | 0 | `build/` has `sw.js` and `manifest.webmanifest` again |

## Not done or not checked

- No Android build, `cap add android` or `cap sync` (A4 onward). The native save and camera paths are untested on a device.
- `apps/tally` layout still registers its worker unguarded. Out of scope until Tally's turn (A8).
- `src/app.html` still has `<link rel="manifest">`, which 404s inside the native shell. It is harmless.
- `build/` holds the web build now. Run `bun run build:native` before `cap sync`.
- `e2e` was not run.
