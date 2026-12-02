# Final gate checks on main

Commit checked: `16f6e0f` on `main`. No source changed. No commits made. This report is untracked.
Run window: 19:19 to about 19:45 WAT, 2026-12-02. Logs are in `/home/node/Documents/GitHub/ossuary/.kiro/reports/final-gate/`.

## Results

| Check | Command | Result |
| --- | --- | --- |
| 1. Full verify | `bun run verify` (with `E2E_VISITS_PORT=5191 E2E_TALLY_PORT=5192`) | exit 0 on the rerun. First run exited 1 on build:landing only (see below) |
| 2. Tests | `bun test packages tools scripts apps` | 465 pass, 0 fail, 80 files, exit 0 |
| 3. svelte-check visits | `bunx svelte-check --tsconfig ./tsconfig.json` in `apps/visits` | 0 errors, 0 warnings |
| 3. svelte-check tally | same, in `apps/tally` | 0 errors, 0 warnings |
| 3. svelte-check landing | same, in `apps/landing` | 0 errors, 0 warnings |
| 4. Sizes | `bun scripts/sizes.ts` | exit 0, no budget miss |
| 5. Repo check | `bun scripts/check-repo.ts` | exit 1, 1 of 10 failed (see below) |
| 6. Git status | `git status` | no modified tracked files. Untracked files listed below |

## 1. Full verify

Final run, `.kiro/reports/final-gate/1-verify.log`:

| step | result | seconds |
| --- | --- | --- |
| wire-freeze | pass | 0.02 |
| format | pass | 7.48 |
| lint | pass | 107.94 |
| types | pass | 50.45 |
| unit tests | pass | 13.20 |
| build:visits | pass | 13.79 |
| build:tally | pass | 13.78 |
| build:landing | pass | 18.61 |
| e2e | pass | 180.39 |

Exit code 0. The replay property test (`sim-property-01-replay`) did not time out, so I did not rerun it alone.

The first full run (`1-verify-run1-landing-lock.log`) failed on `build:landing` with "Found another Vite build process for this project". The lock file was `apps/landing/node_modules/.vite/lock/e2cc310d96066819.json`, written by an earlier dev server. The PID it named (892664) no longer existed. Running `bun run build` in `apps/landing` alone exited 0 (`2-landing-build.log`). I read this as a stale lock, but I did not confirm it beyond that. The rerun then passed everything.

Ports 5181, 5182 and 5183 were already held by other `vite dev` processes when I started. I did not stop them. That is why e2e ran on 5191 and 5192.

## 2. Tests

`bun test packages tools scripts apps`: 465 pass, 0 fail, 79,217 expect calls, 80 files, 17.6 s.

## 3. svelte-check

Visits, tally and landing each report 0 errors and 0 warnings. Logs: `4-check-*.log`.

## 4. Sizes

First load gzip against budget:

| app | first load JS gzip | budget | precache raw | budget |
| --- | --- | --- | --- | --- |
| visits | 113.0 KB | 200 KB | 582.1 KB | 1.5 MB |
| tally | 89.3 KB | 200 KB | 581.6 KB | 1.5 MB |
| landing | 59.4 KB | 150 KB | none (no service worker) | none |

No budget miss.

## 5. Repo check: 1 of 10 failed

`checks failed: 1 of 10`. The failing check is `no-em-or-en-dash`. The other nine passed.

Hits:

- `apps/tally/android/app/src/main/assets/public/_app/immutable/chunks/Cuac8Blm.js:2`
- `apps/visits/android/app/src/main/assets/public/_app/immutable/chunks/BE3bnSWZ.js:2`

Both hits are the same Svelte runtime error string in minified code: "Cannot stringify a Promise or thenable — use stringifyAsync". The dash is inside Svelte's own message, not in our prose.

Those files are copies that Capacitor makes during an Android sync. They sit under `android/app/src/main/assets/public`, which `.gitignore` excludes (`apps/*/android/.gitignore:96`). So the check reads build output that git does not track. Fixing it would need either an exclusion for `android/app/src/main/assets` in `scripts/check-repo.ts`, or a rebuild that does not copy the output. I did not change the check.

## 6. Git status

Tracked files: no modifications.

Untracked, outside `.kiro/reports/`:

- `docs/video-pipeline.md`
- `scripts/demo-record.md`
- `scripts/demo-record.ts`

These are not from this gate. Nothing here was committed.

Untracked under `.kiro/reports/`: 72 entries (report files and screenshot folders). These are left as they are.

## Not done

- No source fixes. The repo check failure is a question for the owner (see section 5).
- The replay property test was not rerun alone, because it passed in the full run.
- I did not stop the other dev servers on 5181 to 5183.
