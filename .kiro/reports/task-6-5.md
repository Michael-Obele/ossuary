# Task 6.5: AGENTS.md and .gitignore

Commands and results (run in /home/node/Documents/GitHub/ossuary):

1. `cp plan/repo-files/AGENTS.md AGENTS.md` (AGENTS.md did not exist before)
2. `cmp plan/repo-files/AGENTS.md AGENTS.md` -> no output, exit 0 (identical)
3. `diff .gitignore plan/repo-files/gitignore` -> no output, exit 0 (identical). Exact diff: empty.
4. `grep -n 'plan' .gitignore` -> `14:plan/`
5. `grep -n 'kiro' .gitignore` -> `16:# Do not ignore .kiro or anything under it. The contest rules require it.`
   Only a comment line (the known open item, line 16). No rule matches .kiro.
6. `git check-ignore -v .kiro .kiro/progress.md plan` -> only `.gitignore:14:plan/	plan`. .kiro and .kiro/progress.md are not ignored.

Not done by design: no box ticked, .gitignore not edited, no git write commands.
