# Evidence entries for tasks 6.2 to 9.1

Appended to `/home/node/Documents/GitHub/ossuary/.kiro/evidence.md`. It had 1038 lines before and has 1153 now. Lines 1 to 1038 are unchanged.

| Entry | First line | Last line |
| --- | --- | --- |
| Task 6.2 and 6.3 | 1040 | 1050 |
| Task 6.4 | 1052 | 1061 |
| Task 6.5 | 1063 | 1073 |
| Task 6.6 | 1075 | 1083 |
| Task 6.7 | 1085 | 1094 |
| Task 8.1 and 8.2 | 1096 | 1108 |
| Task 8.3 | 1110 | 1118 |
| Task 9.1 | 1120 | 1134 |
| Gate M0 format and lint cleanup (extra, from the three gate reports) | 1136 | 1145 |
| Decisions, tasks 6.2 to 9.1 (shadcn ignore, `cn` package, `tw-animate-css`) | 1147 | 1153 |

## Dash check

Command: `tail -n +1039 .kiro/evidence.md | grep -nP '\x{2013}|\x{2014}'`. Result: no match (grep exit 1).
Second check with bytes: `LC_ALL=C grep -c $'\xe2\x80\x93\|\xe2\x80\x94'` on the same lines: 0.

## Notes

- Where a report gave no exit code, the entry says "not recorded".
- No box ticked in `tasks.md`. `.kiro/progress.md` not edited. No git write command. Nothing written under `/tmp`.
- Line numbers cited in the decisions entry were read from the files: `.prettierignore` 34 and 35, `eslint.config.js` 15, `apps/*/src/lib/utils.ts` 1, `apps/*/package.json` 53. `tw-animate-css` appears in neither app's `package.json` nor `layout.css`.
