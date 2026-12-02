# Draft releases and a publish step

Commit: 9d143b4 `ci: add draft releases and a publish step` (local, not pushed).

## What changed

- `release-please-config.json`: added `"draft": true` and `"force-tag-creation": true` at the root.
  The version and bump keys are unchanged (`bump-patch-for-minor-pre-major`, `bump-minor-pre-major`,
  `release-type: simple`, starting at `0.0.0`).
- `.github/workflows/release.yml`: new job `publish`. It needs `release-please`, `web` and `apk`. It
  runs only when a release was created and both `web` and `apk` succeeded. Job permission is
  `contents: write` only. It checks that `visits.apk` and `tally.apk` are on the release, then runs
  `gh release edit "$TAG" --draft=false`.
- `HANDOFF.md` section 7.2: the two bullets that said drafts were not used and that the newest
  release had no APK are rewritten.
- `AGENTS.md` Releases: one sentence now says merge creates a draft and the release job publishes it.
- `docs/landing-page.md`: the draft bullet and the 404 limit row are rewritten. The table was
  re-padded by `prettier --write`, nothing else moved.

Not touched: `apps/*`, `packages/*`, `wire.ts`, `.gitignore`, `.kiro/steering/product.md`. No push,
no GitHub action run, no login.

## What the release-please docs say

Source: release-please manifest releaser docs (`docs/manifest-releaser.md`, raw file on the main
branch of googleapis/release-please).

- `draft: true` makes each GitHub release a draft that a person or a later step publishes.
- GitHub creates no git tag for a draft until it is published ("lazy tag creation"). Without a tag,
  release-please cannot find the previous release on the next run, so changelogs can cover the whole
  history again.
- `force-tag-creation: true` makes the tag at creation time. The docs recommend it with `draft`.

Source: release-please-action README (`## Outputs`). The root component outputs are
`release_created`, `tag_name`, `version`, `upload_url`, `html_url`, `sha`, `body`. There is no release
`id` output. So the workflow keeps using `tag_name` for the upload and the publish. With
`force-tag-creation`, that tag exists while the release is still a draft, so the tag name is a valid
handle.

## Design

1. `release-please` creates a draft and a tag, and outputs `release_created` and `tag_name`.
2. `web` and `apk` upload their files to the tag with `--clobber`, as before.
3. `publish` checks the two stable APK names are on the release, then publishes it.
4. If `web` or `apk` fails, `publish` is skipped. The release stays a draft, and the direct download
   links keep pointing at the last published release. Nobody sees a half-filled release.

No manual step is needed. If `publish` fails, the owner can run
`gh release edit <tag> --draft=false` or press Publish on the GitHub release page.

## Checks run

- `actionlint .github/workflows/release.yml` and `actionlint .github/workflows/ci.yml`: exit 0.
- `bunx prettier --check` on the five changed files: pass, after formatting the landing-page table.
- `bun scripts/verify.ts --fast`: exit 0. wire-freeze, format, lint, types and unit tests pass.
  build and e2e were skipped by the fast mode, as designed. The replay property test did not time out.

## Not proven

- The bump rules. Only a real release run can show the next release PR proposes `v0.0.1`, then
  `v0.0.2` after a fix, then `v0.1.0` after a `!` commit. Not run.
- That `release_created` and `tag_name` are set when the release is a draft. The docs imply it. Not
  run.
- That `gh release upload` and `gh release view` find a draft by tag name. I believe they do, but I
  did not run them against GitHub. The `publish` job runs `gh release view` first, so a lookup
  failure would stop the publish and leave the release a draft. That is safe, but it would need a fix.
- Whether a draft left behind by a failed run blocks the next release-please run. Not run.

## Owner decision needed

Nothing. The design works without a manual step. If the first real run shows a lookup problem, the
fix is small and local to `publish`.

## Skipped

- The APK job itself was not changed.
- `apps/landing` UI copy was not read again. Its links still point at `releases/latest/download/`, so
  they do not change. Any copy that claims the newest release has no APK would now be wrong. I did
  not find such copy in the `apps/landing/src` grep for "404" or "releases".
- `HANDOFF.md` section 7.2 still shows the original config block without `draft` in the "Files to
  create" snippet. The bullets below it are correct now.

Risk: a release that fails its APK check stays a draft until someone looks. That is the intended
behaviour, but nobody is told automatically. The workflow log shows the reason.
