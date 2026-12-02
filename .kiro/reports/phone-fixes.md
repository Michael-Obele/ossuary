# Phone fixes: Tally add device, camera, paste text, Danger zone

Date 2026-12-02. Phone: Pixel 10 Pro XL, adb serial `57041FDCQ006HS`, USB. Demo data only.
Screenshots: `.kiro/reports/phone-fixes/`. Source of the findings: `.kiro/reports/phone-two-device.md`.

## Commits (local, not pushed)

| Commit | What |
| --- | --- |
| `513699b` | `feat(tally)`: Circle tab in the Tally nav, same as Visits. Adds the e2e step that opens Circle and finds "Add another device". |
| `231a27f` | `fix(kit)`: the paste message now says to paste "from "OSS1." to the last dot". Test updated. |
| `3000b23` | `test(e2e)`: the Visits Danger zone starts closed. |

`wire.ts`, `apps/landing`, `.github` and `docs/protocol.md` were not changed.

## Finding 2: Tally has no add-device path once a circle exists

Fixed. Tally's nav had Today, Customers, Sync, Settings. It now has Circle too. The Circle page is the kit's `PairScreen`, the same one Visits uses, so the add-device and join paths match.

- E2e: `e2e/two-devices-tally.spec.ts`, test "a Tally device in a circle reaches Add another device from the Circle tab". Passes on the web build (ports 5191/5192).
- Phone: `03-tally-phone-circle-tab.png` shows Circle, "Add another device", and the collapsed Danger zone.

## Finding 4: camera black preview

No code change. The code path works on the phone, and the black preview was the scene.

What I measured, through Chrome DevTools on the Visits WebView (a debug build):
- The video element had no error code, a live back-camera track, 480x640 frames and `readyState` 4.
- At first the frames averaged 5 to 19 out of 255. The on-screen image averaged about 0.4.
- The system camera app, same phone and place, showed a dim scene (viewfinder about 11). Its picture was dark too.
- Later, with the phone pointed at a different scene, the Visits scanner showed a live picture (`01-visits-live-camera.png`, frames averaging 69).

So the black preview was a dark scene. The "Unable to play media." text appeared in the accessibility tree during the dark phase. DevTools showed no error for that element. I did not find a defect in `packages/kit/src/scanner.ts` or the manifest.

Manifest check: CAMERA is declared, and `android.hardware.camera` has `android:required="false"`. The permission is granted for both apps.

Not done: a real QR read. A desktop screen was not visible to the phone camera over USB. The brief limited that step to 20 minutes.

## Finding 1: pasted text needs its final dot

Fixed by wording. The reader was not changed.

- Option A (accept text without the final dot) was rejected. The dot is part of the wire format (`docs/protocol.md` lines 85 and 103). Accepting a copy that lost its end could also decode a cut-off part into wrong bytes.
- The text screens already have a "Copy part N" button that copies the whole part, dot included. The message now says to paste the text "from "OSS1." to the last dot" and points to Copy.
- Proof: the full answer and request text pasted and worked on the phone in both directions (below).

## Finding 5: Danger zone opens expanded

Already collapsed in the source. `PairScreen` renders `<details>` with no `open` attribute, and the phone showed the Danger zone closed. I added e2e checks: `e2e/danger-zone.spec.ts` for Visits, and the Tally test above. Both check that the zone is not open and the leave field is hidden. Screenshot `08-visits-phone-circle-danger-closed.png`.

## Phone proof: Tally joins a desktop circle and syncs both ways

Build and install:
- Visits APK 4,959,765 bytes, Gradle exit 0, `adb install -r` printed `Success`.
- Tally APK 4,963,759 bytes, Gradle exit 0, `adb install -r` printed `Success`.
- Gradle caches stayed in `/home/node/.gradle-ossuary` and `/home/node/tmp-ossuary`.

Steps on the phone:
1. Tally's old demo circle, "Demo Market", was left through its Danger zone. Its records were demo data and were removed from the phone.
2. Desktop (Chromium, Playwright, Tally web build served on `localhost:5192`) started circle "Desk market" as "Desk A". The join link was copied from the desktop.
3. Phone: Join a circle, Paste a link, typed the link, Continue, Join this circle. Screen: "Joined, 1 of 3" and "Done. You joined Desk market."
4. Phone added a Cash sale of ₦1,500.00.
5. Direction 1, desktop asks, phone answers. The phone pasted the desktop request and showed its answer (321 characters, ends with a dot). The desktop took the answer in and showed "This direction is done".
6. Desktop added "Desk yams" ₦2,000.00.
7. Direction 2, phone asks, desktop answers. The desktop answer was pasted on the phone.
8. Phone shows "Both devices match", "Both devices have the same records." and "Records came from Desk A to Android phone. Added 6 changes." Today total ₦3,500.00 (₦1,500 + ₦2,000).

Screenshots: `04` desktop start circle, `05` desktop after direction 1, `06` desktop answer sent, `07` phone "Both devices match" (the on-screen line appeared, so the open question in the earlier report is answered).

Desktop console errors during the run: none.

## Visits short check

The phone Visits app shows the Circle screen with "Add another device" and "Devices in this circle", and the Danger zone closed (`08`). I did not repeat the full Visits sync.

## Checks run

- `bun scripts/verify.ts --fast`: exit 0 after each commit. The replay property test did not time out.
- `bun test packages/kit/test/messages.test.ts packages/kit/test/sync-view.test.ts`: 48 pass, 0 fail.
- Playwright on `E2E_VISITS_PORT=5191 E2E_TALLY_PORT=5192`: `e2e/danger-zone.spec.ts` and `e2e/two-devices-tally.spec.ts`, 3 pass.
- Both app web builds: exit 0.

## What remains

- A real QR read on the camera (not tested).
- Tally nav with five items was checked on the phone and in the e2e run at the phone's width. It was not checked on other widths.
- Visits sync was not repeated on the phone beyond the Circle screen.
- The phone's Tally now belongs to "Desk market". Its old demo records are gone from the phone. The desktop Tally was an automated Playwright session and closed at the end.

Skipped or not checked: a QR read, Visits full sync, other screen widths. Risk: the camera fix is only a finding that the device works in a lit scene. Nothing was changed for the camera.
