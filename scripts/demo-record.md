# Demo runbook: automating the two-device demo

Companion to `scripts/demo-record.ts` and `docs/video-pipeline.md`. Read this before the first run,
because the script needs two browser debugging endpoints that it cannot start itself.

## What the script does, and what it does not

| Step                                       | Automated | Note                                                      |
| ------------------------------------------ | --------- | --------------------------------------------------------- |
| Check phone, ffmpeg, both debug endpoints  | Yes       | Fails fast with the reason                                |
| Wake the phone and hold the screen on      | Yes       | A sleeping phone freezes its tab and every call hangs     |
| Clear both devices back to "no circle"     | Yes       | Uses `Storage.clearDataForOrigin` and `pm clear`          |
| Start both recordings                      | Yes       | Phone via `scrcpy`, laptop via CDP screencast             |
| Laptop: start a circle, name both devices  | Yes       | Real labels: "Name of the circle", "Name for this device" |
| Laptop: open the pairing QR                | Yes       | On `/circle`, behind "Add another device"                 |
| Phone: point at the laptop QR              | **No**    | This is you, holding the phone                            |
| Phone: add a patient                       | Yes       | Name, Sex, Age, Village                                   |
| Both: exchange the packets                 | **No**    | Needs one camera on each side, so it waits for Enter      |
| Stop, pull the phone clip, save the frames | Yes       | Leaves `.demo/` ready for encoding                        |

The two manual steps exist because a camera cannot be scripted. Everything else is driven through
Chrome DevTools Protocol on both devices, so no tap coordinates are involved.

## Start the endpoints

### Laptop

```bash
google-chrome \
  --remote-debugging-port=9333 \
  --user-data-dir=/tmp/ossuary-chrome \
  --use-fake-ui-for-media-stream \
  --no-first-run --no-default-browser-check \
  about:blank
```

`--use-fake-ui-for-media-stream` auto-accepts the camera prompt but still uses the real webcam. It
does not fake the device. Without it, the laptop asks for permission mid-take.

Check it:

```bash
curl -s http://127.0.0.1:9333/json/version | head -3
```

### Phone, Chrome

```bash
adb forward tcp:9444 localabstract:chrome_devtools_remote
curl -s http://127.0.0.1:9444/json/version | head -3
```

Chrome must already be open on the phone. If the socket is missing, start it:

```bash
adb shell am start -n com.android.chrome/com.google.android.apps.chrome.Main
```

### Phone, APK instead

More honest for the video, because it records the Android build rather than the browser.

```bash
adb shell monkey -p app.ossuary.visits -c android.intent.category.LAUNCHER 1
adb shell cat /proc/net/unix | grep -o 'webview_devtools_remote_[0-9]*'
adb forward tcp:9444 localabstract:webview_devtools_remote_<pid from above>
```

Then pass `--phone=apk`.

## Run it

```bash
bun scripts/demo-record.ts --dry            # no recording, checks every selector
bun scripts/demo-record.ts                 # full run, records both screens
bun scripts/demo-record.ts --encode-only    # rebuild the mp4s from the last run
```

Useful flags:

| Flag           | Effect                                                   |
| -------------- | -------------------------------------------------------- |
| `--dry`        | Prints each step, records nothing                        |
| `--no-join`    | Skips the camera step, useful while shaping the rest     |
| `--keep-state` | Leaves existing circles alone                            |
| `--phone=apk`  | Drives the installed APK instead of Chrome               |
| `DEMO_URL=`    | Point at a local dev server instead of the deployed site |

## Output

```
.demo/
  qr-check.png          screenshot of the pairing screen, confirm the QR is drawn
  phone.mkv             recorded by scrcpy, native resolution
  frames-laptop/        CDP screencast frames
  laptop.mp4            encoded from those frames
```

`qr-check.png` exists because the script cannot judge whether a QR is correct. Open it once.

## Troubleshooting

| Symptom                          | Cause                                         | Fix                                                                                        |
| -------------------------------- | --------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `CDP Page.navigate timed out`    | Phone asleep, tab frozen                      | The script wakes it, but check `adb shell dumpsys power \| grep mWakefulness` says `Awake` |
| `phone CDP not answering`        | Stale adb forward after Chrome closed         | Re-run the forward command                                                                 |
| `no "Start a circle" button`     | Device already in a circle                    | Drop `--keep-state`                                                                        |
| `no "Add another device" button` | The circle screen did not load                | Check `qr-check.png`                                                                       |
| `ffmpeg failed`                  | Frames folder empty, so the tab never painted | Bring the Chrome window to the front and re-run                                            |

Every network and protocol call has a timeout. If something is wrong the script stops with the step
name rather than hanging.

## Encoding the merged video

The script produces two clips. Merge them per `docs/video-pipeline.md` section 4.

```bash
cd .demo
ffmpeg -i laptop.mp4 -i phone.mkv -filter_complex \
  "[0:v]scale=-2:720,setsar=1[a];[1:v]scale=-2:720,setsar=1[b];[a][b]hstack=inputs=2[v]" \
  -map "[v]" -c:v libx264 -crf 20 -pix_fmt yuv420p -an merged.mp4
```

Then add captions and cut to length as in that document.
