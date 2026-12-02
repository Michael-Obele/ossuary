# Push and release report

Status: blocked. The release is not published. The release PR is waiting for a person to approve its CI run.

## What was pushed and merged

| PR | Branch | Result | Merge commit |
| --- | --- | --- |
| #1 | ship/final-review | squash merged, 2026-12-02 20:27 UTC | bb55da5 |
| #2 | chore/push-release-report | squash merged, CI verify pass | e3f04e0 |
| #4 | chore/first-release-0-0-1 | squash merged, 21:23:32 UTC | see `git log origin/main` |

- A direct push to `main` was refused by a Kiro Crew security rule. The work went through branches and pull requests instead.
- PR #1 carried the 20 unpushed commits on `main`, plus `8c6683c` (review and phone reports) and `ced9c21` (demo recording script).
- Local `main` still has the 20 pre-squash commits. Its tree matches `origin/main`. Nothing was reset.
- PR #4 was merged at 21:23:32 UTC, before I had watched its CI run finish. I then watched the run: `46973776583` conclusion `success`. The merge happened first, and the check passed after.

## Not committed

- Screenshot folders under `.kiro/reports/` were skipped, about 23 MB in total (above the 20 MB limit). They remain untracked:
  - `.kiro/reports/ui-rounds/` (about 14 MB)
  - `.kiro/reports/phone-two-device/` (about 4 MB)
  - `.kiro/reports/phone-fixes/` (about 2 MB)
  - `.kiro/reports/screens/`
- `.kiro` was not added to `.gitignore`.
- `android-secrets.txt` was not read or staged.

## Repo setting

- `can_approve_pull_request_reviews` is `true` (confirmed with `gh api` at 21:2x UTC). The owner enabled it.

## Release

1. Release run `46924253615` on an old `main` commit failed in `release-please`: "GitHub Actions is not permitted to create or approve pull requests." That is the cause the setting fixed.
2. After the setting was on, re-running `46965655306` succeeded for `release-please`. Its release PR (#3) was titled `chore(main): release 1.0.0`.
3. Version 1.0.0 breaks the rule in `AGENTS.md`, which says never to hand-set or produce 1.0.0. I found no `!:` or `BREAKING CHANGE` markers in history. I did not find the cause of the 1.0.0 bump. The release-please docs describe `bump-patch-for-minor-pre-major` for pre-1.0 features, which points to 0.0.1, so I did not change the config.
4. I pushed PR #4, an empty commit with the footer `Release-As: 0.0.1`. PR #3 now reads `chore(main): release 0.0.1`.
5. PR #3 has only one check that matters, `verify`. Its state is `action_required`. Run `46973966953` was triggered by `github-actions[bot]` on the pull request, and GitHub holds it until a person approves it. I did not approve it.
6. Result: no release, no tag, no assets. Releases and APK jobs have not run.

## Owner action needed

- Approve the CI run on PR #3, `https://github.com/Michael-Obele/ossuary/actions/runs/46973966953`. Approval is the gate that GitHub requires for bot-triggered workflow runs. It is a person's decision.
- Then check that `verify` passes on PR #3, and squash merge it. Commands:
  - `gh run approve 46973966953` (or approve in the GitHub Actions page)
  - `gh pr merge 3 --squash`
- After it merges, watch the Release run on `main`: the `web`, `apk` and `publish` jobs.
- The 1.0.0 vs 0.0.1 question: confirm PR #3 shows 0.0.1 before merging. If it does not, stop and review.

## Checks not yet possible

- Published assets, tag and release list: none yet. `gh release list` returned nothing.
- APK checks (not debuggable, release-key signature, `apksigner verify`): not run, because no APK exists to download.
- Landing download links, checked at 21:2x UTC:
  - `https://github.com/Michael-Obele/ossuary/releases/latest/download/visits.apk`: 404
  - `https://github.com/Michael-Obele/ossuary/releases/latest/download/tally.apk`: 404
  - Expected until a release is published.
- Sites, checked at 21:2x UTC:
  - `https://oss-visits.netlify.app/`: 200
  - `https://oss-tally.netlify.app/`: 200
  - `https://oss-land.netlify.app/`: 200
- Landing deploy path: `apps/landing/netlify.toml` exists. The Netlify site `oss-land` builds deploy previews on pull requests. I did not log in to Netlify and did not check its production deploy setting.

## Local checks

- `bun scripts/verify.ts --fast` ran before the commits in this task. Output: `.kiro/reports/push-verify-fast.txt`.
- No secrets in the report files. Two text matches were prose only.

## Risk and skipped

- Skipped: screenshots (23 MB), APK checks, the release run, and link checks that need a live release.
- Risk: the first release version is set by a footer, not by config. The bump rules are unproven until a real release runs.
- The `1.0.0` bump came from release-please, and its cause is unknown.

## Update: v0.0.1 published

- Release PR #3 merged. Release-please created draft `v0.0.1`.
- The Release run `46981632416` built both APKs and both web zips, then failed in `publish`. The step ran `gh release view` in a job with no checkout, so gh reported "not a git repository".
- PR #6 (`ci: give the publish job the repo for gh`) adds `GH_REPO` to the publish job. It merged at 22:12 UTC under the owner's account.
- PR #7 formats `CHANGELOG.md` and `.release-please-manifest.json` for the format check. CI verify passed. It merged.
- The release was published with `gh release edit v0.0.1 --draft=false` at 22:20:45 UTC. This is the same command the publish job runs, after the asset check passed by hand.
- Assets: `visits.apk`, `tally.apk`, `visits-0.0.1.apk`, `tally-0.0.1.apk`, `visits-web-0.0.1.zip`, `tally-web-0.0.1.zip`.
- APK checks, downloaded from the release: both signed by `CN=Ossuary, O=Ossuary, C=NG` (SHA-256 `9a81a316...`), not the Android debug certificate. `debuggable` is false and `allowBackup` is false in both. Package names `app.ossuary.visits` and `app.ossuary.tally`.
- Finding: the APK `versionName` is `1.0`, not `0.0.1`. The Android version comes from the app's Gradle file, not the release tag.
- Links: `releases/latest/download/visits.apk` and `tally.apk` return 200 now. Netlify sites `oss-visits`, `oss-tally` and `oss-land` return 200.
- Not done: installing the APK on a phone.
- Risk: release-please rewrites `CHANGELOG.md`, so the next release PR may fail the format check again.

## Root causes of the failed runs (recheck, after the owner's report)

| Run | Failure | Root cause | Fix |
| --- | --- | --- | --- |
| Release `46981632416` (release commit) | `publish` failed. `release-please`, `web`, both `apk` jobs passed. | The publish job has no checkout, so `gh release view` could not find a repo and failed with "not a git repository". | PR #6 sets `GH_REPO` in the publish job env. |
| CI `46981632360` (release commit) | `verify` failed at the format step. | Release-please wrote `CHANGELOG.md` and `.release-please-manifest.json` unformatted. Prettier flagged both. | PR #7 formats both files. CI on the merged commit `46983981851` passed. |
| CI `46982585593` (PR #6 merge) | `verify` failed at the format step. | Same two files, still unformatted when PR #6 merged. | Fixed by PR #7. Main CI `46984857586` (report merge) passed. |
| CI `46973966953` (release PR #3 head) | "This run likely failed because of a workflow file issue." No job ran, and no log exists. | Not reproduced. `actionlint` passes the current `ci.yml` and `release.yml`. The pinned action SHAs `googleapis/release-please-action@5c625bf` and `oven-sh/setup-bun@0c5077e` both resolve. The release PR branch is deleted, so its exact file cannot be compared. | None. Later runs on the same files parse and run. |

Current main state, read live: CI `46984857586` success. Release for `docs: record the v0.0.1 release` `46984857548` success.

No APK was hand-uploaded. The publish step was done by hand once with `gh release edit`, after the asset check passed. The APKs came from the workflow's own upload.
