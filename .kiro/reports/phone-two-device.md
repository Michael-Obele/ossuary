# Two-device join and sync on the Pixel (T18)

Date 2026-12-02. Phone: Pixel 10 Pro XL, adb serial `57041FDCQ006HS`, connected by USB.
Demo data only. Nothing committed, pushed or deleted on the phone. `wire.ts`, `apps/landing`,
`.github` were not touched. Product code was not changed.

## Result

| Check | Visits | Tally |
| --- | --- | --- |
| Rebuild web assets and debug APK, reinstall with `install -r` | Pass | Pass |
| a. Join by pasted link (phone shows link, desktop pastes it) | Pass (desktop side, see note 1) | Not tested on the phone. Desktop to desktop pass (note 6) |
| b. Join by typed code (6 lines) | Pass (fresh desktop profile, see note 2) | Not tested |
| c. Guided sync, both directions | Pass, both directions, two rounds (see note 3) | Pass desktop to desktop, both directions (note 6). Not on the phone |
| d. A record added on one device appears on the other | Pass: a patient added on the desktop reached the phone | Not tested |
| d. Real QR read with the camera | Not tested (note 4) | Not tested |
| e. Phone screenshots of each step | Pass, see the list below | Partly (circle screens only) |

Phone camera: the scanner opened on the phone with the preview black. No code was read.

## Commands

Build and install (run from the repo root):

```
cd apps/visits && bun run build:native && bunx cap sync android
cd apps/visits/android && JAVA_HOME=/opt/android-studio/jbr ANDROID_HOME=/home/node/Android/Sdk GRADLE_USER_HOME=/home/node/.gradle-ossuary TMPDIR=/home/node/tmp-ossuary ./gradlew assembleDebug --console=plain
cd apps/tally && bun run build:native && bunx cap sync android
cd apps/tally/android && (same env) ./gradlew assembleDebug --console=plain
adb -s 57041FDCQ006HS install -r apps/visits/android/app/build/outputs/apk/debug/app-debug.apk
adb -s 57041FDCQ006HS install -r apps/tally/android/app/build/outputs/apk/debug/app-debug.apk
```

Results: Visits APK 4,959,745 bytes, Tally APK 4,963,739 bytes. Both gradle builds exited 0 and both
installs printed `Success`. Logs are in `/home/node/tmp-ossuary/t18-*.log`.

Phone driving: `adb shell input tap`, `adb shell input text`, `adb shell uiautomator dump`, and
`adb exec-out screencap -p`. There is no OS clipboard path into the phone, so pasted text was typed
with `adb shell input text`.

Desktop second device: Playwright (Chromium) with a request route that serves `apps/<app>/build`
from disk for `http://localhost:5181` and `http://localhost:5182`. Ports 5181 and 5182 were already
held by processes I do not own, so I did not start a server and did not stop theirs. Port 5183 is
also held. Desktop profiles are in `/home/node/tmp-ossuary/t18-profile-*`.

## Visits, the steps that ran

1. Phone: Circle tab, Add another device, Send a link. The phone showed the join text
   `v1.53YYWvWUJf0eT7...`. The text was read with uiautomator.
2. Desktop: Join a circle, Paste a link instead, paste the join text, Continue. The screen said
   "You are joining Demo Circle." Name "Desk Browser", Join this circle.
3. Sync round 1 (desktop asks, phone answers): desktop shows "Records came from Pixel Phone to Desk
   Browser. Added 6 changes." Phone Send my records, Text, paste the request, Use this text.
4. Sync round 2 (phone asks, desktop answers): phone shows "Records came from Desk Browser to Pixel
   Phone. Added 2 changes."
5. Added "Ngozi Demo" (Female, 52 y 3 m, Demo Ward) on the desktop. Sync round 3 (phone asks,
   desktop answers): phone shows "Added 4 changes", and the phone list shows 2 patients.
6. Typed code: phone Add another device, Read it out, six lines read with uiautomator. A new
   desktop profile chose Join a circle, Type a code, entered the six lines, Check the code, and
   got "You are joining Demo Circle." Name "Desk Typed", Join this circle. The circle header
   then said "Joined, 1 of 3". The sync of this third device was not run.

Patient lists after round 3: phone and desktop both list "Adaeze Okoro" and the phone lists
"Ngozi Demo". The exact message "Both devices have the same records" was not captured on screen.

## Tally, the steps that ran

- The phone Tally is already in its own circle, "Demo Market" (from the earlier APK run). Its
  Today, Customers, Sync and Settings screens have no link to add a second device. Once a circle
  exists, the join and add-device screens are not reachable (note 5).
- Desktop A: started "Desk Market" as "Desk A" (Start a circle). Desktop B: joined by pasted link
  (Add another device, Send a link, the join link is the value of a read-only input, Join a circle,
  Paste a link instead, Continue, name "Desk B", Join this circle). Result "You are joining Desk
  Market." Header "Joined, 1 of 3".
- Sync round, B asks and A answers: "Records came from Desk A to Desk B. Added 2 changes." Then A
  asks and B answers: "Records came from Desk B to Desk A. Added 2 changes."

## Findings (not fixed, product code not changed)

1. Paste needs the final period. The desktop's request and answer text ends with a period
   (`OSS1.` ... `.`). When the period was missing, the phone showed "No parts found. Paste the whole
   message, starting at "OSS1."". Adding the period fixed it. Steps: copy the text from the desktop
   without the last character, paste on the phone, tap Use this text. Screenshot:
   `.kiro/reports/phone-two-device/12-visits-phone-after-use-text.png` (the earlier error is in
   `11-visits-phone-answer.png`). Suggestion: say the text must be copied in full, with its last
   character. Wording issue, not a crash.
2. Phone Tally has no circle join path after the phone is in a circle. Visits has Circle, then Add
   another device. Tally's native screens show no link to `/circle` or `/join` once a circle exists
   (`apps/tally/src/lib/components/NoCircle.svelte` and `Welcome.svelte` are the only entries). This
   blocks the phone-to-desktop Tally test. Screenshots: `23-tally-phone-start.png`, `24-tally-phone-sync.png`,
   `25-tally-phone-settings.png`, `26-tally-phone-after-header-tap.png`.
3. Desktop join and sync views need a second tap to reveal the code and text fields (for example
   "Paste a link instead" before the field appears). Not a bug, but the first screen does not say so.
4. Camera: on the phone the scanner opened and showed a black preview with the text "Point the camera
   at the code and hold still.". Earlier a status line read "Unable to play media." in the phone's
   accessibility tree. Not reproduced in the picture. No QR was read, because the desktop has no screen
   the phone can see over USB in this sandbox. Real QR read: not tested.
5. The Visits phone Circle tab "Danger zone" is open when the tab first loads, with the Leave circle
   confirm field visible. The button is disabled until the circle name is typed. Nothing was typed
   or confirmed. Screenshot: `02-visits-add-device.png`.
6. Chrome took focus on the phone once during a tap, and Visits was brought back with `am start`.
   The cause was not found.

## Not tested

- Phone-side Tally join, sync and record check (finding 2).
- Real camera QR read on either app, and "Only this time" and "While using the app" permission paths.
- Tally record added on one device and seen on the other.
- Sync of the typed-code device (Desk Typed).
- File and Text tabs with a real share sheet.
- Whether "Both devices have the same records" appears on screen (not seen).

## Screenshots

All in `.kiro/reports/phone-two-device/`:
`00` to `04` Visits circle, add device, send a link. `05` and `06` desktop pasted link and join.
`07` desktop request. `08` to `12` phone send and text answer. `13` and `14` desktop answer.
`15` and `16` second round. `17` and `18` patient lists. `19` and `20` added patient and second sync.
`21` read it out. `22` desktop typed code. `23` to `26` Tally phone. `27` to `29` Tally desktop.
Desktop screenshots are from Playwright and show the 390 px layout.

## Git

Nothing committed, nothing pushed. `.kiro/steering/product.md` (modified by another process) was not
staged. This report is untracked like the other reports in `.kiro/reports/`.
