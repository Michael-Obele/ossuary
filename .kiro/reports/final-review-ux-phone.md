# Final review: UX, join, phone and release changes

Reviewer session chat-8-1795752042. Read only. No source edited, nothing committed, pushed or started.
Range reviewed: `git log d7f54c6^..HEAD` (11 commits, main). The join code, pairing and phone work
sits earlier (2c5279a to e415e93, b13488f, 9fc9435); those were read too.

## Verdict

Not ready to publish the APK as it stands. The join code, demo leave and landing links are sound.
Two high findings sit in the Android build and release: backup is on, and the shipped APK is a
debug build. The phone test also leaves the QR scan unproven, with a black preview on the Pixel.

## Findings

### High

1. **Backup copies the circle key off the phone.** `allowBackup="true"` in
   `apps/visits/android/app/src/main/AndroidManifest.xml:5` and
   `apps/tally/android/app/src/main/AndroidManifest.xml:5`. Local storage holds the circle key and
   the records. Set `android:allowBackup="false"` in both, or add a backup rules file that excludes
   the WebView data.
2. **The release APK is a debug build.** `.github/workflows/release.yml`, apk job, step "Build the
   debug APK" runs `./gradlew assembleDebug`, and the upload step ships `app-debug.apk` as
   `visits.apk` and `tally.apk`. A debug build is debuggable, so WebView remote debugging is on for
   anyone who uses the release file. The `release` build type in `apps/visits/android/app/build.gradle:25-30`
   is never used. Build `assembleRelease`, sign it, and keep the APK names. Until then, call the
   file a test build.
3. **QR scan is not proven on the phone.** `.kiro/reports/phone-two-device.md` says the scanner
   preview was black on the Pixel and no code was read. Row d "Real QR read" is "Not tested". Tally
   was not tested on the phone for join or sync. T18 is only partly met.

### Medium

4. **Third-party actions pinned by tag, not commit.** `.github/workflows/release.yml`:
   `googleapis/release-please-action@v4`, `oven-sh/setup-bun@v2`, `actions/setup-node@v4`,
   `actions/setup-java@v4`. Pin the third-party ones (release-please, setup-bun) to a full SHA. The
   `publish` job checks only the two APK names (line "Check both APK names"), not the web zips. A failed
   web job still blocks publish through `needs.web.result`, so this is only a gap in the check's scope.
5. **New reduced-motion spec drops the locked assertions on one device.**
   `e2e/reduced-motion.spec.ts:30-32`. The reduced device (`page`) checks only `pageerror`. It has no
   console, origin or cookie check. The rule for these specs is to keep console, origin and cookie
   checks. Add them to the reduced device.
6. **Offline spec has no origin or cookie check.** `e2e/offline.spec.ts:72-92` checks console and
   page errors only. This file is older than d7f54c6. Note it, do not loosen anything.
7. **Already in a circle: no replace path.** `packages/kit/src/components/JoinHandler.svelte:50-54`
   shows "leave this one first". The brief's "replace warning" is not in `docs/ux-brief.md`, so
   nothing was built against it. Owner decision: keep "leave first" (matches `docs/protocol.md:115`)
   or add a replace step.
8. **"200 percent zoom" is an approximation.** `e2e/a11y-axe.spec.ts:24-27` uses a 195 px viewport.
   The T17 claim should say "half-width viewport, a stand-in for 200 percent zoom".
9. **Parser cost on large pastes is not measured.** `packages/core/src/join-code.ts:225-254`
   builds a run for each full-length line that starts with the version character. Input is capped at
   20,000 characters (line 31). Worst case is roughly quadratic in lines, about 1,100 lines. Measure it
   before calling the reader fast. Not a data-loss path.

### Low

10. **T15 is not built.** No 12-character check code exists in `packages/core`. The "Check code" in
    `packages/kit/src/components/NetworkWeather.svelte:168` is a six-character sync print, a different
    thing. The brief marks T15 optional. Say so in the docs.
11. **Routes table is stale.** `docs/ux.md:28-29` lists Visits routes only. Tally's `/circle` tab
    (commit 513699b, `apps/tally/src/lib/components/AppNav.svelte`) is not in the list.
12. **Wording.** `packages/kit/src/pair-view.ts` `BadPadding` text uses a template literal with no
    value. Plain string, same output.

## Checked and fine

- **Join code** (`packages/core/src/join-code.ts`): constants match `docs/protocol.md` 7.1. Reader
  never throws (`parseJoinCode` returns a typed error, input type-checked at line 262). Lower case,
  I, L, O and hyphens or typographic dashes are read. Trailing text is ignored unless it is a
  line. Wrong line and missing line are caught by the line-count term.
- **Demo leave** (`packages/kit/src/demo-mode.ts:49-58`): clears only the `-demo` store. The real
  store is opened under its own name (`apps/*/src/lib/ossuary.ts:14`). `start()` in the demo mode
  flips a flag and reloads, touching no real data. Screenshot `first-run-ui0-tally-demo-leave-1280-light.png`
  shows the typed-word gate with the button disabled.
- **Secrets**: no `console.` calls in packages or apps. The join key sits in the URL fragment
  (`page.url.hash`, `apps/*/src/routes/join/+page.svelte:16-17`), which is not sent to a server.
  Landing has no key (`apps/landing/src/lib/links.ts` holds only public URLs). No outbound fetch
  carries the key.
- **Channel warnings** shown at each door: `AddDevice.svelte:117, 172, 219`, texts from
  `JOIN_CHANNEL_WARNINGS`.
- **Landing**: no placeholder, "Not final" or "link coming" text left (grep empty). Links are the
  live Netlify URLs.
- **Focus**: `focusStep` (`packages/kit/src/focus-step.ts`) used on the start, join and sync headings.
- **Permissions**: INTERNET and CAMERA only, `uses-feature camera required=false`. No cleartext
  setting.
- **E2E locks**: no `skip`, `fixme` or `only` in `e2e/`. Console, origin and cookie checks present in
  `a11y-axe`, `first-run`, `join-flow`, `sync-card`, `two-devices`, `two-devices-tally`, `danger-zone`.
  Only findings 5 and 6 lack them.
- **Dashes**: none in `packages/kit/src`, `apps/*/src`, `apps/landing/src`. Docs not fully scanned.
- **Screenshots**: `visits-welcome-390-light` matches the welcome copy and the two join buttons.
  `tally-demo-leave-1280-light` matches the code (typed word gate). `tally-sync-tabs-390-dark` shows
  the QR and "Sending part 1 of 1" from `SyncScreen.svelte`.

## Not checked

Full dash scan of docs. Running the e2e suite. Benchmark of finding 9. Android build itself.

Risk: findings 1 and 2 expose the circle key on a lost or rooted phone, or to anyone with the APK's
debug interface.
