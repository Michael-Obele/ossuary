# Tally debug APK (HANDOFF A8)

Date 2026-12-02. Demo data only. Nothing was pushed. `plan/` and `.gitignore` were not touched.

## Result

| Item | Result |
| --- | --- |
| 1 Capacitor setup and native branches in `apps/tally` | Pass |
| 2 CAMERA permission in the manifest | Pass |
| 3 Camera wording in the shared kit | Pass, with a unit test |
| 4 Debug APK | Pass |
| 5 Phone smoke test and cold start | Pass |
| 6 Commands in `.kiro/progress.md` | Done, section "Tally debug APK (HANDOFF A8)" |

APK: `/home/node/Documents/GitHub/ossuary/apps/tally/android/app/build/outputs/apk/debug/app-debug.apk`,
4,912,234 bytes (4.7 MB). Package `app.ossuary.tally`, versionName 1.0, minSdk 26, compileSdk 37.
`aapt dump badging` lists `INTERNET` and `CAMERA`, and `uses-feature-not-required: android.hardware.camera`.

## Commits (local, not pushed)

| Hash | Message |
| --- | --- |
| c1767fe | chore: keep generated Android projects out of lint and format |
| 70fedd6 | feat(tally): add Capacitor config and native branches |
| 5922202 | fix(kit): say app settings when the camera is blocked in the app |
| 84b062d | feat(tally): add Android project |
| c1550df | docs: record Tally APK run (this report was edited in a follow-up, see git log) |

`bun scripts/verify.ts --fast` exited 0 before the first three commits (`.kiro/reports/tally-verify1.txt`)
and again before the Android commit (`tally-verify2.txt`): wire-freeze, format, lint, types and unit
tests all pass. Build and e2e steps are skipped by `--fast`.

## 1 Setup in apps/tally

Same as Visits. Installed in `apps/tally`: `@capacitor/core`, `android`, `share`, `filesystem` 9.x and
`@capacitor/cli` (dev). New `capacitor.config.ts` (`app.ossuary.tally`, `Tally`, webDir `build`).
`vite.config.ts` has two option consts and `--mode native` skips the PWA plugin; new script
`build:native`. `src/routes/+layout.svelte` calls `registerNativeSaver()` natively and skips the
service worker. The helpers `isNative`, `setNativeSaver` and the pairing and file branches come from
`packages/kit` and are not copied. `capacitor.config.ts` is in `tsconfig.json` `include`.

One file is a copy: `apps/tally/src/lib/native-save.ts` is the same as the Visits one. It imports
`@capacitor/filesystem` and `@capacitor/share`, which the kit must not import, so it has to live in each app.

`bun run build:native` exited 0 and `build/` had no `sw.js`, `workbox-*.js` or `manifest.webmanifest`.
`bun run build` (web) exited 0 and brought them back.

## 3 Camera wording

`scanReason(error, native)` is new in `packages/kit/src/scanner.ts`. `QrScanner.svelte` calls it with
`isNative()`. Web text is the same word for word. Native says "app settings" for a blocked camera and
"This app cannot read codes" for unsupported. `packages/kit/test/scanner.test.ts` has two new tests: the
web strings are exact, and no native reason contains "browser". `bun test packages apps` gave 312 pass,
0 fail. `svelte-check` gave 0 errors and 0 warnings in both Tally and Visits.

## 4 Build

| Command | Exit | Note |
| --- | --- | --- |
| `bun run build:native` (apps/tally) | 0 | |
| `bunx cap add android` | 0 | |
| `bunx cap sync android` | 0 | 2 plugins: filesystem 9.0.0, share 9.0.2 |
| `./gradlew assembleDebug` | 0 | BUILD SUCCESSFUL in 58s, 119 tasks |

Env: `JAVA_HOME=/opt/android-studio/jbr`, `ANDROID_HOME=/home/node/Android/Sdk`,
`GRADLE_USER_HOME=/home/node/.gradle-ossuary`, `TMPDIR=/home/node/tmp-ossuary`. No download was needed.
The wrapper's https URL maps to a cache folder that only holds a broken `.part` from the Visits try, so
`distributionUrl` was set to the local zip `/home/node/tmp-ossuary/gradle-9.8.2-all.zip` for the build and
restored to the https URL after. The committed file has the https URL.

## 5 Phone (Pixel 10 Pro XL, 57041FDCQ006HS), driven with adb

| Step | Result | Picture |
| --- | --- | --- |
| Install `adb install -r` | exit 0, `Success` | |
| First launch | "No circle yet", "Open Circle" | `screens/tally-01-first-launch.png` |
| Start a circle "Demo Market", device "Pixel Phone" | Header "Demo Market · 1 device · Never synced", pairing code, native note "This code works only inside the app" | `tally-02-circle-form.png`, `tally-03-circle-created.png` |
| Add entry: Cash sale, amount `1500.50` | Saved "Cash sale ₦1,500.50", Cash in ₦1,500.50, Net ₦1,500.50 | `tally-04-entry-form.png`, `tally-05-before-kill.png` |
| `adb shell am force-stop app.ossuary.tally` | exit 0, `pidof` printed nothing | |
| Reopen | New pid 9037. Header still "Demo Market · 1 device", Cash in ₦1,500.50, entry "Cash sale ₦1,500.50" listed | `tally-06-after-cold-start.png` |

The amount is typed in naira with two decimals and shown as ₦1,500.50, which is 150050 kobo. I did not
read the stored integer on the phone, only the formatted text.

## 6 Camera

Sync, Answer a request showed "Allow Tally to take pictures and record video?" (`tally-07-permission-prompt.png`).
I chose "Don't allow". The screen then said "The camera is blocked. Allow it in the app settings, or use one
of the options below." with "Try the camera again" (`tally-08-camera-denied-app-settings.png`). This is the new
native wording, seen on the phone.

Then `adb shell pm grant app.ossuary.tally android.permission.CAMERA` (exit 0) and "Try the camera again".
The scanner opened with a preview square, "Point the camera at the code and hold still.", "Use the front
camera" and "Cancel" (`tally-09-camera-open.png`). The green camera dot showed in the status bar, so the camera
was in use. The preview is dark because the phone was lying down. The process stayed alive (pid 9037) and
`logcat -d` had 0 `FATAL EXCEPTION` lines. Cancel returned to the app and Today still showed ₦1,500.50.

## Other finds

- `bun scripts/verify.ts --fast` failed once the synced web build sat in `apps/visits/android/.../assets/public`:
  lint tried to parse it and format flagged 45 files. Fix in `c1767fe`: `apps/*/android/` in `.prettierignore`
  and `android/**` in each app's `eslint.config.js` (the root config does not apply inside an app folder).
- With the keyboard open the bottom tab bar covers the lower form fields, so a tap on "Item (optional)" hits
  the Sync tab. I filled the amount only and pressed Enter to save. This looks like a real layout bug on a
  phone, not only a test-script problem. I did not fix it.
- Android Back with no history closes the app. Nothing was lost.

## Not tested

- Reading a real QR code, pairing with a second device, any sync, Join a circle.
- The permission prompt buttons "While using the app" and "Only this time". Permission was granted with `pm grant`.
- The front camera, the File and Text tabs, the native file saver and the share sheet.
- The Item field of the entry form (blocked by the keyboard issue above), Credit sale, Payment received, Expense.
- Release signing and release builds, other devices, e2e (`bun run e2e` was not run; no web flow changed).
- Full `bun scripts/verify.ts` with app builds. Only `--fast` ran, plus both app builds by hand.
