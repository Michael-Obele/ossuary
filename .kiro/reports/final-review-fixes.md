# Final review fixes

Worker session chat-8-1795752042, item it_604cd0be. Local commits only. Nothing pushed. Budget 120 minutes, started 19:38 WAT.

## Commits (on local main, oldest first)

| Commit | Change |
| --- | --- |
| b5599bb | ci: pin release-please and setup-bun to commit SHAs. Publish checks the two web zips too. |
| e721894 | fix(android): release APK with backup off. Both manifests set allowBackup false. Both build.gradle files add a signing config. Release job builds assembleRelease. |
| 36caf93 | test(e2e): console, origin and cookie checks on the reduced-motion device and in offline.spec.ts. No assertion was loosened. |
| a2c4aa7 | docs: half-width viewport (195 px) described as a stand-in for 200 percent zoom. T15 marked not built. Tally /circle route added to docs/ux.md. Plain string in pair-view.ts. |
| dcb4bf2 | chore(check): check-repo skips android/app/src/main/assets. Test added. |
| 9f7e37b | test(core): join code paste timing test, best of three runs under 100 ms. |

## Action pins (finding 4)

- googleapis/release-please-action@v4: tag object 8b8fd2cc23b2e18957157a9d923d75aa0c6f6ad5, dereferenced to commit 5c625bfb5d1ff62eadeeb3772007f7f66fdcf071 (confirmed by gh api).
- oven-sh/setup-bun@v2: lightweight tag, commit 0c5077e51419868618aeaa5fe8019c62421857d6 (confirmed by gh api).
- actions/checkout, setup-node and setup-java stay on tags. The finding named only the third-party actions.
- actionlint passes on release.yml.

## Android (findings 1 and 2)

- `allowBackup="false"` in apps/visits and apps/tally manifests. No backup rules files existed.
- Signing reads env: ANDROID_KEYSTORE_PATH, ANDROID_KEYSTORE_PASSWORD, ANDROID_KEY_ALIAS, ANDROID_KEY_PASSWORD. No secret values are in the repo.
- Workflow decodes ANDROID_KEYSTORE_BASE64 to $RUNNER_TEMP. Without it, the release is signed with the debug key and a `::warning::` is printed.
- Asset names: visits.apk, tally.apk, and visits-<version>.apk, tally-<version>.apk. The `-debug` suffix is gone from the versioned copy.
- Local proof, Visits, `assembleRelease` with the debug fallback (GRADLE_USER_HOME=/home/node/.gradle-ossuary, TMPDIR=/home/node/tmp-ossuary, JAVA_HOME=/opt/android-studio/jbr). BUILD SUCCESSFUL in 2m 55s.
  - apkanalyzer manifest debuggable: `false`.
  - apkanalyzer manifest print: `android:allowBackup="false"`.
  - aapt2 xmltree: allowBackup=false.
  - assets/public/index.html present.
  - apksigner: signed by the Android Debug certificate (the fallback key).
  - Size 1,364,615 bytes.
- Not installed on the phone. The release key differs from the debug install, and uninstalling would delete phone data.
- Tally release was not built locally. Only Visits was proven.
- HANDOFF.md section 7 and AGENTS.md Releases now list the four secret names and what they do.

## E2E (findings 5 and 6)

- reduced-motion.spec.ts: the reduced device now checks console errors, other-origin requests and cookies. Device A keeps its checks.
- offline.spec.ts: origin and cookie checks added.
- Ran: `E2E_VISITS_PORT=5191 E2E_TALLY_PORT=5192 bunx playwright test e2e/reduced-motion.spec.ts e2e/offline.spec.ts`. 4 passed. No assertion needed a fix.

## Docs and wording (findings 8, 10, 11, 12)

- a11y-axe.spec.ts: comment and test tag renamed from `200pct` to `half-width`.
- docs/ux-brief.md: T17 says half-width viewport (195 px). T15 marked "Not built".
- docs/ux.md: Tally `/circle` row added.
- packages/kit/src/pair-view.ts: BadPadding text is a plain string.

## Repo check (finding in item 5)

- scripts/check-repo.ts exports SKIPPED_TREE, which now includes android/app/src/main/assets.
- scripts/check-repo.test.ts added.
- `bun scripts/check-repo.ts`: checks failed: 0 of 10. The two Svelte runtime hits from the gate report are now skipped.

## Join code paste (finding 9)

- Test in packages/core/test/join-code.test.ts: a 20,000 character paste of lines starting with the version character, best of three runs.
- Measured: 30.37 ms and 56.32 ms on the first run, 30.46 ms, 48.28 ms in later runs, on Bun 1.4.5. Under the 100 ms limit, so no code change.
- Not covered: a paste whose lines all pass the check digit, which would take the longest path. It was not built.

## Verify

Full `E2E_VISITS_PORT=5191 E2E_TALLY_PORT=5192 bun run verify`, exit 0:

| step | result | seconds |
| --- | --- | --- |
| wire-freeze | pass | 0.02 |
| format | pass | 10.95 |
| lint | pass | 151.75 |
| types | pass | 86.81 |
| unit tests | pass | 17.34 |
| build:visits | pass | 15.32 |
| build:tally | pass | 14.86 |
| build:landing | pass | 19.00 |
| e2e | pass | 203.23 |

The landing Vite lock was not deleted. Its pid 730313 is a live `vite dev` on port 5183, so the lock is not stale.

## Steering: scripts/android-secrets.example.txt

- Not staged. `git diff --cached` is empty.
- Not in any commit (`git log --all` has no match for the example or android-secrets.txt).
- android-secrets.txt was not read.
- The example file still has 3 lines with a non-empty value after `=`. The conductor's note said it was reset to empty values. Left as is. The owner should check it.

## Not done or left for the owner

- `.gitignore` has uncommitted changes from another session (android-secrets.txt, *.jks, *.keystore, *.b64). Not staged.
- `scripts/android-secrets.example.txt` is untracked and not staged (see steering above).
- apps/landing still says "Debug build". The brief said not to change apps/landing. The page copy is now stale for the release file.
- The release APK job cannot run on GitHub from here. Nothing was pushed.
- Tally release APK not built locally.
- Passing the signed release to the phone is not done.
- Risk: until the keystore secret exists, the published APK is signed with the debug key, so it cannot update a later release.

## Extra: signing secrets tooling (budget +30 min)

Commit 6cbb6ba. Local only.

- `scripts/android-secrets.example.txt` (committed, values empty except the owner's defaults: alias `ossuary`, `android-release.jks`, DNAME).
- `.gitignore`: `android-secrets.txt`, `*.jks`, `*.keystore`, `*.b64`. `git check-ignore` confirms each. The example is not ignored.
- `scripts/set-android-secrets.ts`: written by another session at 20:20, over my draft. I kept their version and did not replace it. My draft is not in the repo. Their script was tested, not rewritten.
  - Refuses an empty key, a git-tracked file, a password under 8 characters, or one with a space, quote, backslash or newline.
  - Creates the keystore with keytool (JKS, RSA 2048, 10000 days) only when missing. Passwords go through `-storepass:env` and the child environment.
  - Sets the four secrets with `gh secret set` and the value on stdin.
  - `--dry-run` writes nothing and checks gh sign-in and repo access (one network call to `gh repo view`).
- `scripts/set-android-secrets.test.ts`: 6 tests for the file checks. No network, no gh.
- Tested end to end in `/home/node/tmp-ossuary/fakerepo` with a fake gh. Dry run, real run, rerun (keystore kept, same hash), and tracked-file refusal all behaved. The base64 decodes back to a byte-identical keystore.
- Workflow reads the same four names. `ANDROID_KEYSTORE_BASE64` is decoded in the prepare step.
- HANDOFF.md section 7 and AGENTS.md Releases: four plain steps and the backup warning.
- Not done: the script was not run for real against GitHub, and no real keystore was made in the repo.
- Gap: a `KEYSTORE_FILE` name not matched by `.gitignore` would not be refused. The script has no check for this.
- Gap: no `--print-fingerprint` flag (optional in the brief). The fingerprint is printed at the end of a real run.
- The example file still has no passwords. Staged check: 0 password values.
