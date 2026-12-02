# Visits debug APK, A4 to A7

Date 2026-12-02, apps/visits only. Nothing was committed, pushed or reset. `plan/` and
`.gitignore` were not touched. Demo data only.

## Result

| Item | Result |
| --- | --- |
| A4 build | Pass. Debug APK built. |
| A5 smoke test | Pass. The patient survived a force-stop and a reopen. |
| A6 camera | Pass after one fix. The camera opens and nothing crashes. No QR was read. |
| A7 commands | Written to `.kiro/progress.md`, section "Visits debug APK (HANDOFF A4 to A7)". |

APK: `/home/node/Documents/GitHub/ossuary/apps/visits/android/app/build/outputs/apk/debug/app-debug.apk`,
4,907,666 bytes (4.7 MB). Package `app.ossuary.visits`, versionName 1.0, minSdk 26, compileSdk 37.

## A4 commands and exit codes

| Command | Exit | Note |
| --- | --- | --- |
| `bun run build:native` (apps/visits) | 0 | `build/` has no `sw.js`, no `workbox-*.js`, no `manifest.webmanifest` |
| `bunx cap add android` | 0 | `android/` was missing, so it was created |
| `bunx cap sync android` | 0 | 2 plugins found: filesystem 9.0.0, share 9.0.2 |
| `./gradlew assembleDebug` try 1 | 1 | Wrapper download of `gradle-9.8.2-all.zip` (264,652,692 bytes) reset the connection at 10% |
| `curl -L -C -` of the same zip into `/home/node/tmp-ossuary/` | 0 | Two tries. Under 300 MB, so no fallback needed beyond this |
| `./gradlew assembleDebug` try 2, wrapper pointed at the local zip | 0 | BUILD SUCCESSFUL in 7m 3s, 119 tasks |
| `./gradlew assembleDebug` after the manifest fix | 0 | BUILD SUCCESSFUL in 25s |

Environment used: `JAVA_HOME=/opt/android-studio/jbr`, `ANDROID_HOME=/home/node/Android/Sdk`,
`GRADLE_USER_HOME=/home/node/.gradle-ossuary` (1.1 GB after the first build), `TMPDIR=/home/node/tmp-ossuary`.

Things to know:

- The wrapper `distributionUrl` in `android/gradle/wrapper/gradle-wrapper.properties` was set to a
  `file:` URL for the second try only. It is restored to the https URL. A first attempt to also
  delete the wrapper cache folder was blocked by the host safety policy and was not run; it was not needed.
- Gradle downloaded `platforms;android-37.0` into the SDK by itself, because `compileSdkVersion` is 37
  and the SDK only had 35, 36 and 36.1.
- Build output is already ignored by `apps/visits/android/.gitignore` (`build/`, `.gradle/`,
  `local.properties`, `app/src/main/assets/public`). The root `.gitignore` needs no change.
- `git status` shows only `.kiro/reports/screens/` and `apps/visits/android/` as new. No tracked file changed.

## A5 on the phone (Pixel 10 Pro XL, 57041FDCQ006HS)

The `mobile_observe` and `mobile_act` tools were not in this session's tool list, so the phone was
driven with `adb` (`uiautomator dump` to read the screen, `input tap` and `input text`, `screencap`
for pictures). That is the same observe-then-act order.

| Step | Command or action | Exit or result |
| --- | --- | --- |
| Install | `adb install -r app-debug.apk` | exit 0, `Success` |
| Launch | `adb shell am start -n app.ossuary.visits/.MainActivity` | exit 0 |
| First screen | Banner "Demo data only. Not for real patients." Patients tab says "No circle yet" and has "Open Circle" | `screens/a5-01-first-launch.png` |
| Create circle | Start a circle, name "Demo Circle", device "Pixel Phone", "Start this circle" | Header "Demo Circle · 1 device · Never synced", pairing code shown, device list shows "Pixel Phone This device". `screens/a5-02-circle-form.png`, `a5-03-circle-created.png` |
| Add patient | Add patient, name "Adaeze Okoro", Female, 34 y 2 m, village "Demo Village", Save | Detail page "Female · 34 y 2 m". `screens/a5-04-patient-form.png`, `a5-05-patient-saved.png` |
| List before kill | Patients tab | 1 patient, "Adaeze Okoro 34 y 2 m · Demo Village · No visits yet". `screens/a5-06-before-kill.png` |
| Kill | `adb shell am force-stop app.ossuary.visits` | exit 0, `pidof` printed nothing (exit 1) so the process was gone |
| Reopen | `am start ...`, wait 4 s | New pid 32352 |
| After cold start | Patients tab opens with "Demo Circle · 1 device", "1 patient", and "Adaeze Okoro 34 y 2 m · Demo Village · No visits yet" | The patient is still there. `screens/a5-07-after-cold-start.png` |

The patient was also still there after the reinstall in A6 (`install -r` keeps app data).

Two small finds, not fixed (out of scope):

- When the keyboard opens on the patient form the layout shifts. My first scripted taps hit the wrong
  controls (they landed on the bottom tabs). I redid the form one field at a time. That is a test
  script problem, not proof of a bug.
- The blocked camera text says "Allow it in the browser settings". Inside the app there is no browser,
  so the words are wrong there.

## A6 camera

First run, before any change: Sync, Answer a request showed "The camera is blocked. Allow it in the
browser settings, or use one of the options below." (`screens/a6-01-camera-blocked-no-permission.png`).
Cause: `aapt dump badging` and `dumpsys package` showed only `INTERNET`. `cap add android` does not add
`CAMERA`, so the WebView refused `getUserMedia`.

Fix (the smallest one, in the generated Android project, not in product source): in
`apps/visits/android/app/src/main/AndroidManifest.xml` added

```
<uses-permission android:name="android.permission.CAMERA" />
<uses-feature android:name="android.hardware.camera" android:required="false" />
```

Rebuilt (exit 0, 25s), `aapt` now lists `CAMERA` and `uses-feature-not-required: android.hardware.camera`.
Reinstalled with `install -r` (exit 0, `Success`).

Second run: Sync, Answer a request showed the Android prompt "Allow Visits to take pictures and record
video?" with "While using the app", "Only this time", "Don't allow" (`screens/a6-02-permission-prompt.png`).
After "While using the app", `dumpsys package` showed `android.permission.CAMERA: granted=true`, the
scanner opened with a live preview square, the text "Point the camera at the code and hold still.", and
the buttons "Use the front camera" and "Cancel" (`screens/a6-03-camera-open.png`). The preview is dark
because the phone was lying with the back camera covered. The app process stayed alive (pid 837), and
`logcat -d` had no `FATAL EXCEPTION`. Cancel returned to the app and the patient list was intact.

## Not tested

- Reading a real QR code on the phone. The preview was dark, so no code was pointed at it.
- Pairing against the web build. It was optional and not cheap here (needs a second screen with a code).
- A second install, `Join a circle` end to end, and any sync (Ask for updates, Answer a request with data).
- The front camera button, the File and Text tabs, Share and the native file saver.
- "Only this time" and "Don't allow" paths of the permission prompt. A denied permission screen was
  not seen in the new build.
- Release signing, a release build, and any device other than this Pixel.
- Tally. Not started, as the task says.
- Web e2e, unit tests, svelte-check. No product source was changed in this item, so they were not rerun.

## Files

- Report: `.kiro/reports/visits-apk-a4-a7.md`
- Screens: `.kiro/reports/screens/` (10 pictures, names above)
- Commands: `.kiro/progress.md`
- Changed file: `apps/visits/android/app/src/main/AndroidManifest.xml` (CAMERA lines). The whole
  `apps/visits/android/` folder is new and untracked. The owner decides when to commit it.
