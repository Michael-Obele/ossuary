# Apps format and lint fix (Gate M0)

## Changes
None. No file was edited. The fixes the item asked for are already in place:

- `apps/visits/eslint.config.js` and `apps/tally/eslint.config.js` already set `tsconfigRootDir: import.meta.dirname` (both parserOptions blocks).
- `bunx prettier --check apps` prints "All matched files use Prettier code style!". The two eslint configs and the two tsconfig.json files pass.
- `bunx eslint apps` exits 0 with no output.

## Still failing, outside apps/ (not fixed, per the rules)
- format (`prettier --check .`), 15 files: `.kiro/reports/{round0-plan-review,task-6-2-6-3,task-6-4,task-6-6}.md`, `.kiro/specs/{garage-and-lab,release-finish,sync-core,tally-app,transport-and-kit,visits-app}/design.md`, `docs/{architecture,data-model,protocol,threat-model,ux}.md`.
- lint (`eslint .`): `scripts/copy-specs.test.ts` 68:51 and 75:45, `@typescript-eslint/no-unnecessary-type-assertion` (fixable with `--fix`).

## verify output
Command: `bun scripts/verify.ts --fast` (the full run exceeded 120 s in the first try and was not repeated). Exit code 1.

```
step          result  seconds
wire-freeze   skip       0.00
format        fail       5.84
lint          fail      26.08
types         pass      40.33
unit tests    pass       1.93
build:visits  skip       0.00
build:tally   skip       0.00
e2e           skip       0.00
```

Raw log: `.kiro/reports/apps-format-lint.verify.txt`.
Not run: builds and e2e (slow steps, skipped by `--fast`).
