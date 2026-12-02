# Video pipeline: silent screen film, two recordings merged

Status: plan. Nothing recorded yet. Written 2026-12-02 for a deadline of 4 Dec 2026, 2:00 pm Pacific.

---

## 1. The decision

Record two screens, merge them, add captions, ship with **no voice and no camera**.

Why this and not the shot list in `plan/submission.md` section 6:

- The rules never require narration. They require a video that shows the project functioning, plus a
  separate text description that carries the argument.
- A hand-held two-device shot needs a second camera operator. There is one person, one phone that
  also has to be in the demo, and a tablet.
- Screen recordings are stable. You can re-record one clip without redoing the rest, and re-render
  after a UI change.

What it costs: it is a quieter video. Compensate with a hard cut every few seconds and captions that
carry the argument, not just label the screen.

```mermaid
flowchart LR
  A["Pixel recording<br/>real app, real device"] --> M["ffmpeg merge"]
  B["Laptop recording<br/>Lab and web"] --> M
  M --> C["captions burned in"]
  C --> D["2:45 mp4, silent"]
```

## 2. What the research says about text-only video

From Mayer's multimedia principles and Kosslyn's presentation work, as summarised by
`multimedia.ucsd.edu/best-practices/presentation-design.html`:

| Principle           | Plain meaning                               | Applied here                                                                    |
| ------------------- | ------------------------------------------- | ------------------------------------------------------------------------------- |
| Redundancy          | Do not say and print the same thing at once | With no narration, printed text is the only verbal channel, so it must be short |
| Rule of four        | Too much text splits attention              | Four items per frame, about eight words per caption                             |
| Temporal contiguity | Words and image together                    | Caption appears on the frame where the action happens                           |
| Signaling           | Cues that show structure help               | Ring or arrow the control being used                                            |
| Salience (Kosslyn)  | Attention goes to large differences         | One bright element per frame, everything else quiet                             |

The redundancy finding is often misread as "text is bad". It says do not duplicate channels.
Remove narration and text becomes primary, which is what captions are.

## 3. Capture

### 3.1 Phone, with scrcpy

The Pixel is attached and authorised (`57041FDCQ006HS`, Pixel 10 Pro XL). Use scrcpy, not
`adb shell screenrecord`: scrcpy has no three minute cap, records at native resolution, and runs
one instance per device, so a second phone or tablet records alongside it.

Install once, no root needed:

```bash
curl -sL -o /tmp/s.tgz https://github.com/Genymobile/scrcpy/releases/download/v5.0.1/scrcpy-linux-x86_64-v5.0.1.tar.gz
tar xzf /tmp/s.tgz -C /tmp && cp /tmp/scrcpy-linux-x86_64-v5.0.1/scrcpy ~/.local/bin/
```

scrcpy shells out to `adb`, and it does not always find the one on PATH, so pass it:

```bash
export ADB=$(command -v adb)
```

Record one device, no window, until you press Ctrl-C:

```bash
scrcpy -s 57041FDCQ006HS --no-window --record=clips/phone.mkv
```

Record two devices at once, which is the whole point. One terminal each:

```bash
scrcpy -s 57041FDCQ006HS --no-window --record=clips/phone.mkv
scrcpy -s <tablet serial>  --no-window --record=clips/tablet.mkv
```

Drop `--no-window` if you want to watch the mirror while it records. Press `Ctrl-C` once to stop
and finalise the file.

Notes:

- `--time-limit` caps at 180 seconds per file. Record one clip per scene, not one long take.
- Leave the resolution alone. Scale later in ffmpeg. Forcing a size can crop the status bar, which
  is the thing that proves this is a phone.
- The status bar is your evidence that this is a real device. Keep it visible.
- Record the APK build, not the browser, so the video proves the Android target too.

### 3.2 Laptop

The desktop is **Wayland** and this machine has no `wf-recorder` and no `grim`. Three options, in
order of least friction:

| Option                    | How                                                                 | Cost                             |
| ------------------------- | ------------------------------------------------------------------- | -------------------------------- |
| GNOME built-in screencast | Press `PrtScn`, pick the record control, stop from the top bar      | Nothing to install               |
| `wf-recorder`             | `sudo apt install wf-recorder`, then `wf-recorder -f clips/lab.mp4` | One install, needs your password |
| Headless Chrome           | Drive the app at a phone viewport and capture frames over CDP       | Scriptable, but the most work    |

Use the GNOME screencast first. It is already there and it records exactly one window or the whole
screen.

Two things before you record the laptop:

- Close every other tab. Rules forbid third-party trademarks in the video, and stray tabs break the
  frame anyway.
- Turn off notifications. A Slack or mail popup in the middle of a take means redoing the take.

To make the web app look mobile without a second device, use Chrome's device toolbar
(`Ctrl+Shift+M`) at 390 by 844. It renders the phone layout and makes the laptop clip read as a
phone.

### 3.3 The QR question

The one shot that needs a camera is the QR scan. scrcpy captures the whole screen surface, which on
most phones includes the camera preview. Test it before planning around it:

```bash
# phone open on /sync, scanner running, stop after about 20 seconds
scrcpy -s 57041FDCQ006HS --no-window --record=clips/qr-probe.mkv
```

If the preview is visible in the file, the full QR demo is available with what you own. If it is
black, drop QR from the video and use the text transport instead. The text transport is a real
feature, needs no camera, and demos just as well between two screens.

## 4. Merge

Normalise both clips to the same height, then stack. Side by side reads as two devices. Stacked
reads as one taller phone, which is worse.

```bash
# side by side, both at 720 tall
ffmpeg -i clips/laptop.mp4 -i clips/phone.mp4 -filter_complex \
  "[0:v]scale=-2:720,setsar=1[a];[1:v]scale=-2:720,setsar=1[b];[a][b]hstack=inputs=2[v]" \
  -map "[v]" -c:v libx264 -crf 20 -pix_fmt yuv420p -an merged.mp4
```

Phone as a picture-in-picture inset, if the laptop clip is the main surface:

```bash
ffmpeg -i clips/laptop.mp4 -i clips/phone.mp4 -filter_complex \
  "[1:v]scale=-2:640[p];[0:v][p]overlay=W-w-40:H-h-40[v]" \
  -map "[v]" -c:v libx264 -crf 20 -pix_fmt yuv420p -an merged.mp4
```

Crop a clip to a region, useful when the phone recorder grabs more than the app:

```bash
ffmpeg -i clips/phone.mp4 -vf "crop=iw:ih*0.88:0:ih*0.06" -c:v libx264 -crf 20 cropped.mp4
```

Cut a clip to one scene:

```bash
ffmpeg -ss 00:00:04 -to 00:00:22 -i clips/phone.mp4 -c:v libx264 -crf 20 scene.mp4
```

## 5. Captions

Write an `.srt` and burn it in. An SRT is editable in a text editor, so a wording change is a text
edit, not a re-record.

```
1
00:00:01,000 --> 00:00:05,000
Two phones. One dataset. No server.

2
00:00:06,000 --> 00:00:10,000
Saved on the phone. No internet.
```

Burn:

```bash
ffmpeg -i merged.mp4 -vf \
  "subtitles=captions.srt:force_style='FontName=DejaVu Sans,FontSize=20,Outline=1,Shadow=0,MarginV=36'" \
  -c:v libx264 -crf 20 -pix_fmt yuv420p -an captioned.mp4
```

Rules that keep it readable:

- Two lines maximum, eight words is a good ceiling.
- Never put the caption over a control the viewer needs to read.
- Keep a bottom margin so the caption does not sit on the phone's own navigation bar.

## 6. Timeline, 2:45 total

Front-load the proof. Judges are told they are not required to watch past three minutes.

| Time | Source         | What the viewer sees                                   | Caption                                       |
| ---- | -------------- | ------------------------------------------------------ | --------------------------------------------- |
| 0:00 | card           | Title, text only, no logo                              | Ossuary. Two phones, no server                |
| 0:05 | card           | The problem in one line                                | Two billion people are offline                |
| 0:10 | phone          | Add a patient, then record a visit                     | Saved on the phone. No internet               |
| 0:30 | phone          | Force stop the app, reopen, data is there              | Kill it. The data is still there              |
| 0:42 | laptop         | Lab, request then response, chunk grid fills           | One device asks. The other answers            |
| 1:05 | laptop         | Lab sliders: drop, duplicate, shuffle, tick goes green | Packets drop and repeat. Both still agree     |
| 1:30 | phone          | Tally, credit sale then a payment                      | Same skeleton. Different app. To the kobo     |
| 1:50 | card or laptop | The three transports, with the SMS part count          | QR, file, or a text message                   |
| 2:10 | laptop         | `.kiro` tree, one hook, one property test name         | Built with Kiro: specs, hooks, steering       |
| 2:30 | card           | Repo URL and the two live URLs                         | oss-visits.netlify.app, oss-tally.netlify.app |

If the QR probe from section 3.3 works, replace part of 1:50 with the live scan. If it does not,
keep the card. Do not fake it.

## 7. Making the cards

Cards are still images, not slides in a tool. Render them at 1920 by 1080 and hold each one for a
few seconds.

```bash
ffmpeg -loop 1 -i card-title.png -t 5 -r 30 -c:v libx264 -crf 20 -pix_fmt yuv420p card-title.mp4
```

ImageMagick is installed, so a card can be generated from text:

```bash
convert -size 1920x1080 xc:'#0b1b1b' -gravity center \
  -font DejaVu-Sans -pointsize 72 -fill '#f7fbfb' \
  -annotate 0 'Ossuary\nTwo phones. One dataset.' card-title.png
```

Use the theme colours from `apps/visits/src/lib/layout.css` so the film matches the product.

## 8. Joining it all

If every piece has the same size, frame rate and codec, concat is a straight join:

```bash
printf "file 'card-title.mp4'\nfile 'scene-visit.mp4'\nfile 'scene-lab.mp4'\n" > list.txt
ffmpeg -f concat -safe 0 -i list.txt -c copy film.mp4
```

`-c copy` fails when the pieces differ. Simplest reliable path: join with re-encode.

```bash
ffmpeg -f concat -safe 0 -i list.txt \
  -c:v libx264 -crf 20 -pix_fmt yuv420p -r 30 -an film.mp4
```

## 9. Export for YouTube

| Setting    | Value            | Why                                                  |
| ---------- | ---------------- | ---------------------------------------------------- |
| Container  | mp4              | Accepted everywhere                                  |
| Video      | H.264, `yuv420p` | Plays in every browser and player                    |
| Resolution | 1920 by 1080     | 1080p reads well on a judge's laptop                 |
| Frame rate | 30               | Screen recordings are 30 or 60, 30 keeps files small |
| Audio      | none             | No unlicensed music, and no voice to record          |
| Length     | under 3:00       | The hard ceiling from the rules                      |

A silent track is fine. Do not add music you cannot license. If the silence feels wrong, it will
feel wrong only to you, sitting through it repeatedly. A judge watching once will not notice.

## 10. Before you upload

- [ ] Duration is under 3:00, checked with `ffprobe -show_entries format=duration`.
- [ ] Captions are readable at 100 percent on a phone.
- [ ] No notifications, other tabs, or other apps visible.
- [ ] No third-party logos or trademarks in frame.
- [ ] No real personal data. Demo data only, as the repo rules say.
- [ ] The status bar is visible on phone clips, proving a real device.
- [ ] Every number on screen is true and matches the repo.
- [ ] Uploaded as **Public**, not unlisted. The rules say publicly visible.

```bash
ffprobe -v error -show_entries format=duration -of default=nw=1:nk=1 film.mp4
```

## 11. On OpenScreen

You asked whether OpenScreen can take the phone recording and work on it. What I can verify is the
tool surface available here: `apply`, `trim`, `caption` and `effect`. That covers trimming dead
frames, correcting caption words and adding effects **on a project that already exists**.

What I could not verify is whether it can import an arbitrary mp4 from disk. The search returned
nothing usable, and I did not call the tools because `apply` mutates a project.

So the safe framing is this: use OpenScreen if import works, because trimming and word-level caption
fixes are exactly what it is good at. Keep the ffmpeg path in this document as the fallback and as
the thing that does the merge. ffmpeg is installed and verified; `drawtext`, `subtitles`, `hstack`,
`vstack` and `xfade` are all present.

Do not spend deadline time fighting an import dialog. Merge in ffmpeg, then open the result in
OpenScreen only if it imports.

## 12. Time budget

| Step                              | Time   |
| --------------------------------- | ------ |
| Probe the QR preview on the phone | 5 min  |
| Rehearse each phone scene once    | 20 min |
| Record phone clips                | 20 min |
| Record laptop clips               | 20 min |
| Merge and trim                    | 30 min |
| Write captions and burn           | 30 min |
| Watch it twice, fix what is wrong | 20 min |
| Upload                            | 10 min |

About 2.5 hours, most of it waiting for takes to be good enough. Do it once, well, rather than five
times badly. The deadline does not allow a third pass.
