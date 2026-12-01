# M8 review highs: H1 to H3

Worker item it_ff9119a6, 2026-11-27, started about 14:50 WAT. Budget 45 minutes. No commit, push or deploy. Not edited: `tasks.md`, `.kiro/settings/mcp.json`, `plan/`. H4 (`.gitignore` line 16) left alone, as the owner decided.

## Changes

- H1, `scripts/third-party.ts`: `--print` writes the generated document to stdout and writes no file. Without the flag, behaviour is unchanged (writes `THIRD_PARTY.md` and prints the "Wrote" line). The missing-licence check still runs first in both modes.
- H2, `docs/kiro-write-up.md` section "The honest account": "A smaller model then carried out the tasks" is replaced with a sentence that says the model is not recorded. `.kiro/evidence.md` Task 1.2 says the Haiku model ID was never provided and the Builder model name was not provided, so no model is named.
- H3, `docs/kiro-write-up.md` line 11: "Kiro Crew worker sessions" is now "Kiro worker sessions". `plan/kiro-usage.md` line 37 says "Do not claim Crew or Web were used". `.kiro/evidence.md` uses "kirocrew-worker sessions" in several places, so the evidence file and the plan disagree. I followed the plan.

## Commands

1. `bun scripts/third-party.ts --print > /tmp/tp-print.md`
   - exit 0. Output is 1564 bytes. `cmp` against `THIRD_PARTY.md`: identical.
2. `bun scripts/check-repo.ts` (there is no `check-repo` script in `package.json`, so the file was run directly)
   - exit 0. `checks failed: 0 of 10`. Includes `third-party-matches-generator: THIRD_PARTY.md matches the generator output` and `no-em-or-en-dash: no dash characters in 262 text files`.
3. `bun scripts/verify.ts --fast`
   - exit 1. Not 0 as required. Step table:
     - wire-freeze pass, format FAIL, lint pass, types pass, unit tests FAIL, build and e2e skipped.
   - format failure: `[warn] .kiro/progress.md`. Prettier wants blank lines before headings at lines 62, 73, 78, 86 and 95. I did not touch this file. Its mtime is 14:44 today, so another session may be writing it now.
   - unit test failure: `packages/core/test/sim-property-01-replay.test.ts`, "Property 1: a seeded run replays exactly", timed out at 5000 ms during the full run. Rerun alone: 1 pass, 0 fail, 4.47 s.
4. `bunx prettier --write scripts/third-party.ts docs/kiro-write-up.md`
   - exit 0, both files unchanged by the formatter.
   - `bunx prettier --check` on the same two files: exit 0.

## Not done

- `.kiro/progress.md` formatting. Not in this item. Recommend the owner or the conductor runs `bunx prettier --write .kiro/progress.md` once the other writer is idle. The change is blank lines only.
- Raising the 5 s timeout on the replay test. Not in this item. Recommend a longer timeout or a smaller run count, decided by the owner.
- Dash search in `scripts/third-party.ts` and `docs/kiro-write-up.md`: zero matches. The check-repo dash check passed over all text files.

## Risk

`verify --fast` is not exit 0 because of the two failures above. Neither comes from H1 to H3. The replay test is load-sensitive, so a second run may pass.

## Ruling follow-up (2026-11-27, after the question report)

Per the conductor's ruling: format `.kiro/progress.md`, rerun verify with nothing else running, record any load flake, and do not raise, skip or weaken the test.

1. `bunx prettier --write .kiro/progress.md`
   - exit 0. Only blank lines were added (checked with `diff -B`: no non-blank line changed). `bunx prettier --check` exit 0.
2. `bun scripts/verify.ts --fast`, run 2
   - exit 1. Format now pass. Unit tests fail: "Property 1: a seeded run replays exactly" timed out at 5000 ms again (`packages/core/test/sim-property-01-replay.test.ts`). The test and its timeout are unchanged.
3. `bun scripts/verify.ts --fast`, run 3
   - exit 0. Steps: wire-freeze pass, format pass (24.58 s), lint pass (145.33 s), types pass (69.54 s), unit tests pass (19.59 s), build:visits and build:tally and e2e skipped by `--fast`.

Load flake: the replay Property 1 test hit the 5 s default timeout in two of three full `--fast` runs, and passed alone at 4.47 s. The test was not changed. Owner decision still open: whether to raise its timeout or lower its run count.

Final verify exit code: 0.
