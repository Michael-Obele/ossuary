# M1 bookkeeping

## Boxes ticked in `.kiro/specs/ossuary-full-build/tasks.md`

11.6, 11.7, 11.8, 11.9, 11.10, 11.11 changed from `[ ]` to `[x]` (six lines, nothing else).
7.1 and 7.2 were already `[x]` before this step, so nothing changed for them. Prior evidence: the "Task 7.1" section of `.kiro/evidence.md` and the Task 7.2 notes in `.kiro/progress.md`.
Evidence files for 11.6 to 11.11: `.kiro/reports/m1-11-6.md` to `m1-11-11.md`, all present.

## Added to `.kiro/evidence.md`

Appended after line 1153 (existing lines unchanged, checked by diff): a heading "Milestone M1 entries, tasks 11.6 to 11.11" and one entry per task.

| Task | Tests | Exit codes |
| --- | --- | --- |
| 11.6 | 44 pass, 0 fail | all 0 |
| 11.7 | 53 pass, 0 fail | all 0 |
| 11.8 | 60 pass, 0 fail | all 0 |
| 11.9 | 68 pass, 0 fail (also 1000 runs) | all 0 |
| 11.10 | 74 pass, 0 fail | all 0 |
| 11.11 | 74 pass, 0 fail (28514 expects; 1000 runs 109655) | all 0 |

Each entry also lists the deviations from its report. No em or en dashes.

## Prettier

- `tasks.md`: `prettier --check` exit 0.
- `evidence.md`: exit 0 with the repo ignore rules (default run, both files). With `--ignore-path /dev/null` it fails, and the unedited copy of the file fails the same way, so my lines did not cause it. Not reformatted.
