# Push and release report

Status: blocked at the release. CI on main is green. The release is not published.

## What was pushed

- A direct push to `main` was refused by a Kiro Crew security rule (`git-publish-push-protected-branch-name`).
- The owner's rule for this task is a feature branch and a pull request, so the work went that way.
- Branch `ship/final-review` was pushed. It holds 20 local commits on top of `08df692`:
  - `8c6683c` docs: add review and phone test reports
  - `ced9c21` chore(demo): add the demo recording script and notes
  - Plus the 18 commits from before this task.
- Pull request #1, `chore: ship the final review fixes and release wiring`, was squash merged at 2026-12-02 20:27 UTC.
- Merge commit on `main`: `bb55da5`.
- Local `main` still holds the 20 pre-squash commits. Its tree matches `origin/main`. Nothing was reset.

## Not committed

- Screenshot folders under `.kiro/reports/` were skipped. They total about 23 MB, above the 20 MB limit:
  - `.kiro/reports/ui-rounds/` (about 14 MB)
  - `.kiro/reports/phone-two-device/` (about 4 MB)
  - `.kiro/reports/phone-fixes/` (about 2 MB)
  - `.kiro/reports/screens/` (about 24 MB, already counted in the total)
- These files stay untracked. `.kiro` must not go in `.gitignore`.
- `android-secrets.txt` was not read or staged.

## CI

| Run | Branch | Conclusion |
| --- | --- | --- |
| 46962700416 CI | ship/final-review (PR #1) | success, `verify` pass |
| 46963445459 CI | main at `bb55da5` | success, `verify` pass |

## Release

| Run | Job | Conclusion |
| --- | --- | --- |
| 46963445434 Release | release-please | failure |
| 46963445434 Release | apk, web, publish | skipped (depend on release-please) |
| 46924253615 Release | release-please | failure, same cause |

Root cause, read with `gh run view`:

> release-please failed: GitHub Actions is not permitted to create or approve pull requests.

The repository setting reads `can_approve_pull_request_reviews: false`, with `default_workflow_permissions: read`. The release-please action needs the setting turned on so the default token can open the release PR.

I did not change this setting. It loosens a repository security control, and the owner has not approved that change.

No release PR is open. `gh pr list --state open` returned nothing. No release exists. `gh release list` returned nothing.

## Owner action needed

Run this once, as a repo admin:

```
gh api -X PUT repos/Michael-Obele/ossuary/actions/permissions/workflow -f default_workflow_permissions=read -F can_approve_pull_request_reviews=true
```

Or set it in the GitHub UI: Settings, Actions, General, Workflow permissions, tick "Allow GitHub Actions to create and approve pull requests".

After that, re-run the Release workflow on `main` or push a new `feat:`, `fix:` or `deps:` commit. release-please then opens a release PR at 0.0.1. Merging that PR runs the APK jobs and the publish step.

## Not done, because the release did not run

- Release tag and asset list: not available. No release exists.
- APK checks (not debuggable, release key, `apksigner verify`): not run. No APK was downloaded.
- Landing APK links:
  - `https://github.com/Michael-Obele/ossuary/releases/latest/download/visits.apk`: 404
  - `https://github.com/Michael-Obele/ossuary/releases/latest/download/tally.apk`: 404
  - Expected, because no release exists yet.
- Netlify sites:
  - `https://oss-visits.netlify.app/`: 200
  - `https://oss-tally.netlify.app/`: 200
  - `https://oss-land.netlify.app/`: 200
- Landing deploy path: `apps/landing/netlify.toml` exists. A Netlify site `oss-land` runs deploy previews on pull requests. I did not log in to Netlify or check its production branch settings.

## Local checks

- `bun scripts/verify.ts --fast` exit 0 before each commit. Output in `.kiro/reports/push-verify-fast.txt`.
- Prettier, lint, types, unit tests and wire-freeze passed.
- No secrets found in the new report files. Two matches were prose only.

## Risk and what was skipped

- Skipped: screenshots (23 MB), the APK checks, the release workflow, and the landing link checks that need a live release.
- Risk: the release workflow has not run on GitHub after the setting is fixed. The bump rules and the publish step are still unproven.
- A squash commit with the subject `feat:` on `main` is expected to bump the version to 0.0.1, because `bump-patch-for-minor-pre-major` is set. Check this when the release PR opens.
