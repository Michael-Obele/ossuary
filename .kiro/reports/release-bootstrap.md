# Release bootstrap (HANDOFF section 7)

Item: it_1244c37b. Nothing was committed or pushed.

## Files written

- `release-please-config.json` (exactly as 7.2: simple, both pre-major bump flags true, no component in tag)
- `.release-please-manifest.json` = `{ ".": "0.0.0" }`
- `version.txt` = `0.0.0`
- `.github/workflows/ci.yml` (as 7.2, runs `bun run verify`)
- `.github/workflows/release.yml` (release-please job as 7.2, plus `web` and `apk` jobs)

## Decisions and one deviation

- The `web` job builds visits and tally, zips `apps/*/build`, and uploads with `gh release upload --clobber`.
  Assets: `visits-web-<version>.zip`, `tally-web-<version>.zip`.
- Deviation from 7.2: the apk gate. 7.2 puts `hashFiles('apps/visits/android/**') != ''` in the job-level `if`.
  GitHub does not allow `hashFiles` there, and actionlint rejects it (release.yml:49, exit 1).
  A workflow file GitHub refuses to parse would break the whole release workflow. So the job-level `if` is only
  `released == 'true'`, and a `gate` step sets an output from `hashFiles(...)`. Later steps check that output.
  Without `apps/visits/android` the job logs a notice and skips the build. Same intent, valid syntax.
- APK name is `visits-<version>-debug.apk`, Temurin 21, `./gradlew assembleDebug` in `apps/visits/android`.
  The APK output path `app/build/outputs/apk/debug/app-debug.apk` is the Gradle default, not yet seen.

## Exit codes seen

| Command                                                          | Exit | Note                                                                     |
| ---------------------------------------------------------------- | ---- | ------------------------------------------------------------------------ |
| `bunx prettier --write` on the 4 YAML/JSON files                 | 0    | release.yml was reformatted                                              |
| `bunx prettier --check` on `.github` and the 2 JSON files        | 0    | after final edit                                                         |
| `actionlint .github/workflows/*.yml` (first draft, as 7.2)       | 1    | hashFiles in job `if`                                                    |
| `actionlint .github/workflows/*.yml` (final)                     | 0    |                                                                          |
| `bun scripts/verify.ts --fast`                                   | 1    | wire-freeze, format, types, unit tests pass; lint fails (below)          |

Lint failures are in files this item did not touch, in the other worker's area, so they were not fixed:

- `apps/visits/capacitor.config.ts`: not in the tsconfig project (parsing error).
- `apps/visits/vite.config.ts` line 3: `sveltekit` imported but unused.

Format passed with my files included. Not run: build steps and e2e (skipped by `--fast`).

## Not yet proven

The bump rules (`feat` is a patch, `!` is a minor, never a major) are NOT proven. That needs a real
release run on GitHub (HANDOFF 7.3). It is an owner step. Also unrun: the CI workflow, the web upload job
and the APK job, since none can run locally.

Note: CI runs `bun install --frozen-lockfile`. `bun.lock` currently has uncommitted changes from the
Visits work, so commit it with that change.
