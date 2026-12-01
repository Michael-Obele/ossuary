# M6 task 21.9: headless CLI soak

Result: the CLI soak ran and exited 0. `bun run soak` passed on my own direct run too. The CLI also edited two test files outside its scope. Those edits are listed below and are not reverted.

## Spec check

- Spec: `.kiro/specs/ossuary-full-build/tasks.md`, task 21.9. Requirement 16.12 and garage-and-lab 6.2 allow the run when `kiro-cli` is installed and logged in. The cut line was not applied, so the item was not skipped.
- `kiro-cli` 3.5.0 is at `/home/node/.local/bin/kiro-cli`. `kiro-cli chat --list-models` answered without a prompt, so the CLI is logged in.

## Run 1: headless CLI soak (spec command)

| Item | Value |
| --- | --- |
| Command | `kiro-cli chat --v3 --no-interactive --trust-all-tools "Run bun run soak and fix any failure in packages/core, then rerun."` |
| Timeout wrapper | `timeout 1500` |
| Start | 2026-11-27 11:16 WAT (epoch in `.kiro/reports/m6-21-9-cli-soak.start`) |
| Exit code | 0 (`EXIT_CODE=0` at the end of the log) |
| Wall time | about 8 minutes. The log was checked at 11:24:29 WAT, and the exact end time was not recorded. |
| Soak result (as the CLI reported it) | `bun run soak` passed on the first run. 27 tests across 18 property files passed at 5000 runs each, in 182.5 s. |
| Log | `.kiro/reports/m6-21-9-cli-soak.log` |

The CLI reported no change to `packages/core`, so it did not need a rerun there. Its final message also said that `format` and `lint` still fail, and that `tsc` still reports `zxing-wasm` type errors.

## Run 2: direct check of `bun run soak` (my own run)

I ran the soak myself because the CLI's claim could not be checked from its log alone.

| Item | Value |
| --- | --- |
| Command | `bun run soak` |
| Wall time | 2m25.7 s real (`soak PASS` line: 144.7 s) |
| Exit code | 0 |
| Result | `soak PASS: 18 property files, 5000 runs each, 144.7 s` |
| Tests | 27 pass, 0 fail, 592474 expect() calls |
| Log | `.kiro/reports/m6-21-9-soak-verify.log` |

`scripts/soak.ts` runs `bun test --timeout 600000` on the 18 property files. That is why this run passed, while the 21.8 run 1 failed on the 5000 ms default.

## Reruns required after the CLI run

- `bun test packages/core`: 83 pass, 0 fail, 26 files, exit 0. Log: `.kiro/reports/m6-21-9-core-rerun.log`.
- `bun scripts/check-wire-frozen.ts`: exit 0. `packages/core/src/wire.ts` matches `ef1b1afdea6ccf390c99c1e21980f7d9540ff638a1947a56f4616ee58a4b4753`. Log: `.kiro/reports/m6-21-9-wire-frozen.log`.
- `bun test scripts/transports-converge.test.ts packages/transport/test/property-06-file.test.ts`: 10 pass, 0 fail, exit 0.

## Files changed by the CLI run (out of scope, not reverted)

My instruction was to leave source and tests alone. The CLI changed two files anyway. The repo is untracked, so git cannot restore the originals, and I did not save their contents before the run.

- `scripts/transports-converge.test.ts`: the `fill` helper's `writes` parameter was loosened to `{ k: string; name: string; age: number }[]`. Its sha256 changed from `499b016c...` to `f60fb329...`.
- `packages/transport/test/property-06-file.test.ts`: the `expect` was typed as `expect<unknown>` to avoid a `Uint8Array<ArrayBuffer>` mismatch. No hash was taken before the run, so the change was found by file modification time.

A hash comparison of `packages/core` and `scripts` before and after the run found no other change. The `packages/core` files were not edited.

Decision for the conductor: keep both edits after a read, or restore the originals by hand. Both edits are type-only, and their tests pass.

## Not done

- No commit or push. No edit to `tasks.md`, `evidence.md`, `progress.md`, or any other source file.
- The `zxing-wasm` type errors, and the Prettier and ESLint failures in `apps/`, were not touched. The CLI says these are Gate M0 items.
