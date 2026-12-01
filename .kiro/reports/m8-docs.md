# M8 docs report: release-finish tasks 4.1 to 4.4

Scope: `.kiro/specs/release-finish/tasks.md` tasks 4.1 to 4.4, Requirements 5.1 to 5.4.
Nothing was committed, pushed or deployed. `tasks.md`, `.kiro/settings/mcp.json` and `plan/` were not edited. No servers were started.
Note: the repo has no commits yet (`git log` says the `main` branch has none), so "origin/main" could not be checked.

## Files written

- `scripts/third-party.ts`: reads each workspace `package.json`, finds the installed copy of each runtime and peer dependency, reads its licence, and writes `THIRD_PARTY.md`. It exits 1 if a licence is missing.
- `scripts/third-party.test.ts`: three tests. Licence parsing, table rendering, and a run on this repo.
- `THIRD_PARTY.md`: generated output, 9 dependencies, all MIT.
- `README.md`: outline from `plan/submission.md` section 4. Numbers come from `.kiro/evidence.md` only. Live app links, video, screenshots, scan rates and cold start are marked "to be added" or "to be measured".
- `docs/kiro-write-up.md`: outline from `plan/kiro-usage.md`. About 700 words. Each claim points to a section in `.kiro/evidence.md`.

## Commands

| Command | Exit | Key output |
| --- | --- | --- |
| `bun install` | 0 | `Checked 258 installs across 321 packages (no changes)` |
| `bun scripts/third-party.ts` | 0 | `Wrote THIRD_PARTY.md with 9 dependencies.` |
| `bun test scripts/third-party.test.ts` | 0 | `3 pass`, `0 fail`, `8 expect() calls` |
| `bunx eslint scripts/third-party.ts scripts/third-party.test.ts` | 0 | no output |
| `bunx prettier --check README.md docs/kiro-write-up.md THIRD_PARTY.md scripts/third-party.ts scripts/third-party.test.ts` | 0 | `All matched files use Prettier code style!` |
| `grep -n "—\|–" README.md docs/kiro-write-up.md THIRD_PARTY.md scripts/third-party.ts` | 1 | no em or en dash found |
| `bun scripts/verify.ts --fast` | 0 | wire-freeze pass, format pass, lint pass, types pass, unit tests pass; builds and e2e skipped by `--fast` |

The first `verify --fast` runs failed on my own script. Lint flagged `any` values and unnecessary assertions, types flagged an import path, and format flagged the generated table. All three were fixed and the final run exited 0. The final run table:

```
step          result  seconds
wire-freeze   pass       0.02
format        pass       9.14
lint          pass     121.56
types         pass      59.17
unit tests    pass      16.36
build:visits  skip       0.00
build:tally   skip       0.00
e2e           skip       0.00
```

Full log of the last run: `/tmp/m8-verify4.txt` (outside the repo, not kept).

## Task 4.4: LICENSE and .gitignore

- `LICENSE`: starts with `MIT License`. Holder line: `Copyright (c) 2026 Michael Obubelebra Amachree`. Matches the text in the spec. Not changed.
- `grep -n kiro .gitignore` exit 0. Output: `16:# Do not ignore .kiro or anything under it. The contest rules require it.` The rule itself does not ignore `.kiro`. `git check-ignore -v .kiro/evidence.md` exit 1, so the file is not ignored.
- Not changed. The line is a comment, and `.kiro/evidence.md` (task 1.2) records that the Owner decides on this comment. Requirement 5.4 says `.kiro/` SHALL NOT appear in `.gitignore`, so the Owner should decide whether to reword line 16. Also note that `plan/repo-files/gitignore` has the same line, so a change here would split the repo copy from the plan copy.

## Open items

- Requirement 5.4 wording versus the `.gitignore` comment on line 16 (see above). Owner decision.
- `docs/kiro-write-up.md` skeleton says "Web and Crew: not used". Evidence says the M2 to M7 build ran in `kirocrew-worker` sessions, so the write-up says that instead.
- Model ID: the evidence records it as not provided, so the write-up says "a smaller model" and does not give an ID.
- README omits the research figures (ITU, GSMA, tariffs) because Requirement 5.1 limits numbers to `.kiro/evidence.md`. Only the Kippa date is kept, with its source.
- `THIRD_PARTY.md` lists direct dependencies only. Packages that those dependencies pull in are not listed.
- Not checked: the README and write-up have not been read by a second reviewer.

Last line: skipped the full `bun run verify` and the builds (not part of tasks 4.1 to 4.4); no risk to the docs themselves.
