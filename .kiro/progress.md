# Progress

Current milestone: M6 gate passed, except task 21.10 (the live MCP check, which waits on the owner's garage flip). Gate M5 passed (task 19.8). Gate M4 passed (task 17.8). Gate M3 passed. Gate M0 is still not passed, see Blockers.

Last finished task: 21.13 (close Gate M6). The proof is in `.kiro/reports/m6-21-13-close.md`. Earlier: 19.8 (close Gate M5), in `.kiro/reports/m5-19-8-close.md`. Earlier: 17.8 (close Gate M4), in `.kiro/reports/m4-17-8-close.md`, and 15.9 (close Gate M3), in `.kiro/reports/m3-15-9-close.md`.

Gate M6 suggested commit subject: `feat(garage): sim cluster, tools and lab` (40 characters). Not committed. Michael commits.

Gate M5 suggested commit subject: `feat(tally): ledger, entries, customers and demo` (48 characters). Not committed. Michael commits.

Next task: 23, M7 (PWA, icons, browser test and budgets, spec `release-finish` tasks 1 to 3). Task 16 (commit hand-off, non-blocking) does not stop M4.

Suggested commit subject: `feat(kit): store, scanner, sync screens` (37 characters).

Gate M4 suggested commit subject: `feat(visits): patients, visits and follow up` (44 characters). Not committed. Michael commits.

Routing: sync-engineer: in-IDE delegation, not confirmed on Haiku, fallback waits for the Owner (task 3.1: Kiro reported no model, and the `model` field is absent; task 3.4: rung 1 is blocked until the Owner gives a Haiku ID). ui-builder: in-IDE delegation, not confirmed on Haiku, fallback waits for the Owner (task 3.2: Kiro reported no model, and the `model` field is absent; task 3.4: rung 1 is blocked until the Owner gives a Haiku ID). reviewer: in-IDE delegation, not confirmed on Haiku, fallback waits for the Owner (task 3.3: Kiro reported no model, and the `model` field is absent; task 3.4: rung 1 is blocked until the Owner gives a Haiku ID).

Cut line: none dropped

Pending commits:

- `feat(transport): QR, file and SMS transports` (44 characters, Gate M2)
- `feat(kit): store, scanner and sync screens` (42 characters, Gate M3)
- `feat(tally): ledger, entries, customers and demo` (48 characters, Gate M5)

## Blockers

Gate M0 blocker, Builder work and not a HUMAN NEEDED: `bun scripts/verify.ts` fails on `format` and `lint`, because of files that task 4.1 scaffolded under `apps/`. Prettier flags `apps/{visits,tally}/eslint.config.js` and `tsconfig.json`. Each app's `eslint.config.js` lacks the `tsconfigRootDir` that the root config received in task 7.3, which gives 16 lint errors. Task 7 left these files alone, as its text requires. Until they are fixed, `verify --fast` fails at every stop. Reading `green-before-stop.sh`, the Stop hook would block the first two stops and let the third through. That reading is not yet seen in a live stop.

Expected until task 6.7: `bun scripts/check-repo.ts` fails on the missing `LICENSE`, and nothing else fails. Not blocking now: M8 must give `scripts/third-party.ts` a `--print` mode that writes the same text as `THIRD_PARTY.md`, because `check-repo.ts` calls it once that file exists (evidence, task 7.6).

HUMAN NEEDED: `.kiro/hooks/scripts/freeze-wire.sh` blocks more than the spec asks. Its `grep -q "$target"` searches the whole tool-call JSON, so a write to another file is blocked when its content mentions `packages/core/src/wire.ts`. That stops doc edits that name the file, and Requirement 5.1 says "targets", not "mentions". The dot in the pattern also matches any character, so a name such as `wire_ts` is blocked too. Found by `printf | grep` probes in task 7.2. Owner to decide: match only the tool's target path with a fixed string, or keep the broad match. The file was not edited, because writes under `.kiro/hooks` need the Owner's approval.

HUMAN NEEDED: `.kiro/hooks/scripts/green-before-stop.sh` keeps its retry counter at `/tmp/ossuary-stop-count`, and nothing resets it when a session starts. A count left by an earlier session can end a later session's retries after one try, and the 3-try line then says three tries when there was one. Found by reading the script in task 7.5. Owner to decide: clear the counter in the Session_Hook, or key it to the session. The file was not edited, because `.kiro/hooks` writes need the Owner's approval.

HUMAN NEEDED: Starting-state check failed: `grep -n "\.kiro" .gitignore` must print nothing, but it prints line 16, a comment ("# Do not ignore .kiro or anything under it. The contest rules require it."). A line that starts with # is a comment in gitignore syntax, not an ignore rule, but Requirement 1.6 bars any line that names .kiro. Requirement 8.7 and task 6.5 require .gitignore to match plan/repo-files/gitignore, which has the same line, so the Owner must decide whether the comment stays or is removed from both.

HUMAN NEEDED: Haiku model ID from /model. The Owner has not given a Claude Haiku model ID, so the three Sub_Agent files cannot get their `model:` field yet. The Owner copies the Haiku ID that `/model` lists, exactly as Kiro shows it, and sends it in chat. Task 2.4 uses it. Until then the Builder carries on with M0 and uses no ID that the Owner did not give.

HUMAN NEEDED: `.kiro/settings/mcp.json` is missing, and its folder `.kiro/settings` does not exist either, so task 2.2 cannot confirm that `garage` is disabled or that the file matches `plan/kiro/settings/mcp.json`. Kiro denies agent writes under `.kiro/settings/`, so the Owner must run `mkdir -p .kiro/settings` and then `cp plan/kiro/settings/mcp.json .kiro/settings/mcp.json` from the repository root. The Builder re-runs task 2.2 after the copy.

HUMAN NEEDED: `sync-engineer` fallback ladder (task 3.4). Rung 1 cannot run, because it needs the Claude Haiku model ID from `/model` and the Owner has not given one. The Owner has two options: fix the CLI route so that rung 1 can run, or explicitly approve that `sync-engineer`'s work runs on the Builder's own Sonnet or Opus model. Until the Owner decides, the Builder does not dispatch any `sync-engineer` work. Other work continues.

HUMAN NEEDED: `ui-builder` fallback ladder (task 3.4). Rung 1 cannot run, because it needs the Claude Haiku model ID from `/model` and the Owner has not given one. The Owner has two options: fix the CLI route so that rung 1 can run, or explicitly approve that `ui-builder`'s work runs on the Builder's own Sonnet or Opus model. Until the Owner decides, the Builder does not dispatch any `ui-builder` work. Other work continues.

HUMAN NEEDED: `reviewer` fallback ladder (task 3.4). Rung 1 cannot run, because it needs the Claude Haiku model ID from `/model` and the Owner has not given one. The Owner has two options: fix the CLI route so that rung 1 can run, or explicitly approve that `reviewer`'s work runs on the Builder's own Sonnet or Opus model. Until the Owner decides, the Builder does not dispatch any `reviewer` work, so the M0 Gate review waits. Other work continues.

## Suggested commit

feat(core): op log, clock, replica and envelope

Adds the op log, the hybrid clock, the replica with last writer wins fields and deletes, the sealed envelope, the packet codec with chunks, and the circle and pairing link. Property tests cover numbers 1 to 14. The wire file is frozen and its hash guard passes.
HUMAN NEEDED: flip garage to enabled (tools/list check passed). The owner should change "disabled": true to false for garage in .kiro/settings/mcp.json. The file copy in 8.1 is still open: .kiro/settings/mcp.json does not exist yet, so first run mkdir -p .kiro/settings and cp plan/kiro/settings/mcp.json .kiro/settings/mcp.json from the repository root.

## Final report

Checked 2026-11-27 14:31 to 14:45 WAT. Full evidence: `.kiro/reports/m8-final-checks.md`.

Checks run: `bun run verify` exit 0 (wire-freeze, format, lint, types, unit tests, build:visits, build:tally, e2e all pass). `bun run e2e` exit 0, 8 passed, 0 failed.

Built, by milestone (box state in tasks.md, which lags this file):

- M0: scaffolds, workspace, shared packages, frozen-wire guard, verify script, repo checks (tasks 1 to 5 and 7 ticked). Tasks 6 and 8 and gate 9 open in tasks.md.
- M1 sync engine: spec `sync-core` 27 of 29 ticked.
- M2 transports: task 13 ticked. spec `transport-and-kit` 11 of 18 ticked.
- M3 kit: task 15 open in tasks.md; progress.md records Gate M3 as passed. Spec `transport-and-kit` 11 of 18 ticked.
- M4 Visits: spec `visits-app` 24 of 25 ticked.
- M5 Tally: spec `tally-app` 13 of 19 ticked.
- M6 Lab, garage MCP, Power, soak: spec `garage-and-lab` 18 of 22 ticked. Task 21.10 waits on the owner's garage flip.
- M7 PWA, icons, browser test, budgets: spec `release-finish` tasks 1 to 3 not ticked in its file (release-finish 0 of 18 ticked).
- M8: final checks above. release-finish 5.1 and 5.2 are not ticked here; the conductor ticks them.

Cut:

- Owner-only checkpoints 26 to 33 (H7 to H14): gate hand-off and push and redeploy, device journey, journey fixes, Best Startup values and About box, screenshots and video, blog and social posts, Devpost submission, final private-window check.
- Non-blocking commit hand-offs 10, 12, 14, 16, 18, 20, 22, 24.
- Medium review findings: the goal board is not visible to this worker, so I could not check which are parked there. The review files are in `.kiro/reports/` (for example `m1-review.md`).

UNKNOWNs still open:

- SMS from the installed PWA.
- Scan rates.
- `.gitignore` line 16 comment about `.kiro`. Owner decides if it stays.
- Settle limit decision (default 50 rounds in garage-and-lab requirements). No decision record found.
- Garage flip to enabled for task 21.10 (owner edits `.kiro/settings/mcp.json`).
- Task 8.1 mcp.json copy: `.kiro/settings/` does not exist yet.

Commands for the owner:

```
cd /home/node/Documents/GitHub/ossuary
bun install
bun run verify
bun run e2e
git status
git add -A
git commit -m "feat: Ossuary skeleton with Visits and Tally apps"
```

Then do the mcp.json copy and garage flip, and decide the `.gitignore` comment. Nothing is committed or pushed by Kiro.

## Visits debug APK (HANDOFF A4 to A7)

Built and run on the Pixel 10 Pro XL (57041FDCQ006HS). Debug APK is 4,907,666 bytes at
`apps/visits/android/app/build/outputs/apk/debug/app-debug.apk`. Full report:
`.kiro/reports/visits-apk-a4-a7.md`. Nothing committed or pushed.

Commands that worked (run from `apps/visits` unless noted):

```
bun run build:native
bunx cap add android            # only if apps/visits/android is missing
bunx cap sync android
export JAVA_HOME=/opt/android-studio/jbr ANDROID_HOME=/home/node/Android/Sdk
export GRADLE_USER_HOME=/home/node/.gradle-ossuary TMPDIR=/home/node/tmp-ossuary
cd android && ./gradlew assembleDebug --console=plain
adb -s 57041FDCQ006HS install -r app/build/outputs/apk/debug/app-debug.apk
adb -s 57041FDCQ006HS shell am start -n app.ossuary.visits/.MainActivity
adb -s 57041FDCQ006HS shell am force-stop app.ossuary.visits
```

Notes:

- The one fix to the generated project: `android/app/src/main/AndroidManifest.xml` needs
  `<uses-permission android:name="android.permission.CAMERA" />` (and an optional camera
  `uses-feature`). Without it the scanner says "The camera is blocked". Cap add does not write it.
- The wrapper download of `gradle-9.8.2-all.zip` (265 MB) reset the connection at 10%. Fix: fetch
  it with `curl -L -C -` to `/home/node/tmp-ossuary/`, point `distributionUrl` at the file for one
  build, then restore the https URL. The file in `android/` is back to https.
- Gradle fetched `platforms;android-37.0` into the SDK because `compileSdkVersion` is 37.
- First build 7m 3s; rebuild 25s.
- `android/` has its own `.gitignore` that covers `build/`, `.gradle/`, `local.properties` and
  `app/src/main/assets/public`. The root `.gitignore` needs no change.
- Not tested: reading a real QR code, pairing with a second device, file share, the front camera.

## Tally debug APK (HANDOFF A8)

Built and run on the Pixel 10 Pro XL (57041FDCQ006HS). Debug APK is 4,912,234 bytes at
`apps/tally/android/app/build/outputs/apk/debug/app-debug.apk`, package `app.ossuary.tally`.
Full report: `.kiro/reports/tally-apk.md`. Committed locally, not pushed.

Commands that worked (run from `apps/tally` unless noted):

```
bun add @capacitor/core @capacitor/android @capacitor/share @capacitor/filesystem
bun add --dev @capacitor/cli
bun run build:native
bunx cap add android            # only if apps/tally/android is missing
# add CAMERA and the optional camera uses-feature to android/app/src/main/AndroidManifest.xml
bunx cap sync android
export JAVA_HOME=/opt/android-studio/jbr ANDROID_HOME=/home/node/Android/Sdk
export GRADLE_USER_HOME=/home/node/.gradle-ossuary TMPDIR=/home/node/tmp-ossuary
# first point distributionUrl in android/gradle/wrapper/gradle-wrapper.properties at
#   file\:///home/node/tmp-ossuary/gradle-9.8.2-all.zip   (then restore the https URL)
cd android && ./gradlew assembleDebug --console=plain
adb -s 57041FDCQ006HS install -r app/build/outputs/apk/debug/app-debug.apk
adb -s 57041FDCQ006HS shell am start -n app.ossuary.tally/.MainActivity
adb -s 57041FDCQ006HS shell am force-stop app.ossuary.tally
```

Notes:

- The cached Gradle 9.8.2 zip was reused. The https URL in the wrapper looks in a different cache
  folder (it holds a half-finished `.part` from the Visits try), so the `file:` URL is still needed.
  The build took 58s with the warm Gradle home.
- Lint and format now skip `apps/*/android` (`.prettierignore`, per-app `eslint.config.js`). Before
  that, `bun scripts/verify.ts --fast` failed on the synced web build inside `android/assets/public`.
- Typing in a form: when the keyboard is up the tab bar covers the lower fields. Fill the top field,
  then press Enter to save. Android Back leaves the app.
- Camera: the "Don't allow" answer showed "Allow it in the app settings". The permission was then
  granted with `adb shell pm grant app.ossuary.tally android.permission.CAMERA`, not through the prompt.
- Not tested: reading a real QR code, pairing two devices, file share, the front camera, release builds.
