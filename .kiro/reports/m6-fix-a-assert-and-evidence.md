# M6 fix A: assert_converged field entries (req 3.5) and M6 soak evidence (req 6.2)

Scope: `.kiro/specs/garage-and-lab/requirements.md` 3.5 and 6.2. Review source: `.kiro/reports/m6-21-12-review.md`, blocker 1 and blocker 4 (6.2 part).
Not touched: `tasks.md`, `progress.md`, `NetworkWeather` (kit files), `packages/core/src/wire.ts`. No commit, no push.

## Changes

| File | What | Why |
| --- | --- | --- |
| `packages/core/src/sim.ts` | New exported `FieldDiff` interface. New `SimCluster.fieldDiffs(a, b, limit)`: a read-only walk over the fields of two replicas that returns the first `limit` fields whose values differ. Each entry gives collection, key, field, and both values (`undefined` when missing). New private `collectionNames` set, filled by `write` and `remove`, so the walk only reads collections a write has named. New module helper `fieldValues`. | Req 3.5 needs field entries. The old tool only had replica digests, and the cluster had no field read. |
| `tools/garage/src/tools/sync.ts` | `assertConverged` now returns `{ converged, digests, differences }`. `converged` comes from the digest check (`c.converged()`). `differences` compares replica 0 with each other replica through `fieldDiffs`, stops at 10 entries, and shapes each entry as `{ replicas: [0, j], collection, key, field, values: [left, right] }`. The old shortcut comment is removed. | Req 3.5. Replaces the replica list. |
| `tools/garage/test/scenario.test.ts` | The old "lists the replicas whose digest differs" test is now "names the field that differs and both values". It writes `note` on replica 0 only, and checks one entry with `field: 'note'` and `values: ['only here', undefined]`. | Req 3.5 test. |
| `.kiro/evidence.md` | Appended a section "Milestone M6 soak results, tasks 21.8 and 21.9" at the end. Nothing above it was changed. It records the headless kiro-cli soak (exit 0, 27 of 27), the 21.8 script run (exit 0, 5000 runs, 225.1 s), and the 21.9 direct run (exit 0, 27 of 27, 144.7 s). | Req 6.2. |

Formatting: `bunx prettier --write` ran on the three TypeScript files above. It changed `sim.ts` and `sync.ts`. Its exit was 0.

## Behaviour note

`converged` is now the digest check, not "no differences". A digest mismatch with no field difference gives `converged: false` and an empty `differences`. The old code could not show that case. The spec does not cover it.

## Exit codes

| Command | Exit | Result |
| --- | --- | --- |
| `bun test tools packages/core` | 0 | 87 pass, 0 fail, 28 files |
| `bun scripts/check-wire-frozen.ts` | 0 | `wire.ts` matches `ef1b1afdea6ccf390c99c1e21980f7d9540ff638a1947a56f4616ee58a4b4753` |
| `bun scripts/check-list.ts` | 0 | tools: cluster, chaos, sync (3) in 113 ms |

The `scenario.test.ts` file alone was also run: 3 pass, 0 fail, exit 0.

## Not done

- ESLint and `svelte-check` were not run. The changes are in `packages/core` and `tools`, and no Svelte file was touched.
- No property test was added in `packages/core` for `fieldDiffs`. The brief asked for one test in the garage scenario file.
- The 6.2 entry cites the soak logs. It did not rerun the soak.

Risk: the `fieldDiffs` walk reads every named collection once per replica pair, so the cost grows with the record count. It is fine for the demo sizes here.
