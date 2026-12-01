# Gate M6 blockers fix

Run by kirocrew-worker on 2026-11-27, starting 11:37 WAT. Nothing was committed or pushed. tasks.md, evidence.md, progress.md and other sources were not edited.

Result: `bun scripts/verify.ts --fast` exited 0. All three blockers from `.kiro/reports/m6-21-11-gate.md` are fixed.

## Changes

| File | Change | Why |
| --- | --- | --- |
| `scripts/.tmp-render.ts` | Deleted | Stray untracked temp script. It is a Playwright screenshot script: it loads `/kit-render` and writes `.kiro/reports/m3-15-6-render.png`. That matches the temp-render case, so it was removed. It caused the format failure and a lint parse error. |
| `packages/kit/test/ossuary.test.ts` line 103 | `o.devices[0]!.joinedAt` changed to `o.devices[0].joinedAt` (removed the `!`) | `@typescript-eslint/no-unnecessary-type-assertion`. The root tsconfig has no `noUncheckedIndexedAccess`, so the index already has a non-undefined type. Test meaning is unchanged. No other line was touched. |
| `tsconfig.json` | Added `"skipLibCheck": true` to `compilerOptions` | Stops TS2304 errors from `zxing-wasm@3.1.7` `share.d.ts` (`EmscriptenModule`, `EmscriptenModuleFactory`). Same setting as `packages/kit/tsconfig.json`. No other change. |

## Commands and exit codes

| Command | Exit | Result |
| --- | --- | --- |
| `bunx eslint packages/kit/test/ossuary.test.ts` | 0 | no output |
| `bunx prettier --check packages/kit/test/ossuary.test.ts tsconfig.json` | 0 | all files formatted |
| `bun scripts/verify.ts --fast` (run in background, log at `.kiro/reports/m6-gate-blockers-verify-fast.log`) | 0 | see steps below |
| `bun test packages tools scripts` (log at `.kiro/reports/m6-gate-blockers-test.log`) | 0 | 260 pass, 0 fail, 41738 expect() calls, 53 files |

Note: the first verify attempt ran in the foreground and hit the 120 s tool limit. It was rerun once in the background. Only the background run is recorded above.

### verify --fast steps

| Step | Result | Seconds |
| --- | --- | --- |
| wire-freeze | pass | 0.01 |
| format | pass | 5.45 |
| lint | pass | 72.79 |
| types | pass | 32.33 |
| unit tests | pass | 9.49 |
| build:visits | skip | 0 |
| build:tally | skip | 0 |
| e2e | skip | 0 |

## Not checked

- Full `bun run verify` (builds and e2e) was not run. The task asked for the fast verify only.
- Only the lines named in the gate report were changed. Other zxing-wasm errors that might have been hidden above the 60-line tail were not separately checked, but the types step now passes.

Risk: none known. The deleted file was a screenshot helper, not source. Its PNG output path is still under `.kiro/reports/`, but the PNG was not touched.
