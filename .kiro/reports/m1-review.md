# M1 review (task 11.12)

Reviewer: read only. I wrote none of this code. The only file I wrote is this report.
Scope: `sync-core` requirements 1 to 12, Requirement 11 of the umbrella spec, and the four invariants of Requirement 5.4.

## Verdict

**The code checks pass. Gate M1 does not pass yet.** The Evidence_File is missing what task 11.11 and Requirement 11.5 ask for (blocker 1). Close that, then re-run 11.11. No code change is needed to pass the gate. The code findings below are for the Owner to rule on.

## Checks I ran (read only, this session)

| Check | Exit | Result |
| --- | --- | --- |
| `bun test packages/core` (default 200 runs) | 0 | 74 pass, 0 fail, 20 files, 27804 expects |
| `bun run --filter @ossuary/core check` | 0 | tsc clean |
| `bun scripts/check-wire-frozen.ts` | 0 | pass, sha256 `ef1b1afd...4b4753` |
| `ls .kiro/unfreeze` | 2 (no such file) | absent, as required |
| `sha256sum packages/core/src/wire.ts` | 0 | equals `.kiro/wire.sha256` |

I did not run prettier, eslint or the 1000-run pass. I read the 11.11 report for those (exit 0). The guard only writes `.kiro/wire.sha256` when it is missing. It was present, so nothing was written.
I also ran one throwaway script from `/tmp` (deleted after) to size a 300-byte op against budgets. See medium 4.

## Blocker

1. **Evidence_File lacks the M1 proof the gate needs.**
   - `.kiro/evidence.md` lines 1155 to 1164 cover tasks 11.6 to 11.11 only. No entry for 11.1 to 11.5.
   - Task 11.11 and Requirement 11.5 need "the result of the `wire.ts` write attempts" in the Evidence_File. Line 1164 says they are "in `.kiro/reports/m1-11-1-to-11-3.md`, not here". Both attempts were NOT BLOCKED (shell append, then `str_replace`). The Freeze_Hook did not fire. Requirement 5.1 and 29.13 are therefore unmet in this environment, and the file shows no real hook log line.
   - Task 11.11 also says to record the hook command and results and to tick `sync-core` 7.1 and 7.2. Not done. `.kiro/specs/sync-core/tasks.md` lines 5 to 55 show every box unticked (1.1 to 7.3), including work that is built. `m1-bookkeeping.md` says "7.1 and 7.2 were already [x]". That is true only of the umbrella spec's M0 task 7, not `sync-core`.
   - Fix: append 11.1 to 11.5 with the wire write-attempt outcome; tick `sync-core` boxes; re-run 11.11.

## High

1. **Same `dev:seq` with different content breaks convergence (invariant 1).**
   - `packages/core/src/store.ts:44-50` (`addOp` keeps the first op) and `packages/core/src/replica.ts:273-276` (`getOp` then `duplicate`). Two replicas that receive two different ops with one `dev:seq` in different order keep different ops and different digests, forever.
   - `packages/core/test/replica.test.ts:131` and `test/support/sync-gen.ts` (honest logs only) remove this case from the tests. Report `m1-11-6.md` found it by a real counterexample (seed -1659878586), said "needs a decision later", and the property tests then hid it.
   - Real trigger: a restored backup or a cloned device that reuses a device id and rewrites seqs. Protocol section 8 trusts members, so this may be accepted. It needs a written decision: either document it as out of scope in `docs/protocol.md`, or make the first-wins rule order-free (for example, compare the ops and keep the greater).
2. **Freeze_Hook did not fire for either write attempt** (`.kiro/reports/m1-11-1-to-11-3.md`, 11.2 and 11.3). Only the hash guard protects `wire.ts` right now. `wire.ts` was changed twice and restored with `cp`. Final hash is correct. I found no other edit to `packages/core/src/wire.ts`: its mtime (06:17:29) is the restore, and its content matches the recorded hash. The repo has no commit yet, so I cannot diff against history.

## Medium

1. **Requirement 3.4 text contradicts the code and protocol.** Requirement 3.4 says a "later write that is greater than the deletion" revives a record. `packages/core/src/replica.ts:149-150` and `docs/protocol.md` section 2 say only `$del = false` revives. Property 5 matches the code. The deviation is in `m1-11-6.md` and evidence line 1159, but the requirement text is unchanged. Edit Requirement 3.4 to match.
2. **Property 7 is tested for the clock only.** The design text says "the replica stores nothing from that op". `packages/core/test/property-07-clock-drift-guard.test.ts:12-40` has no replica. The only replica check is one example, `packages/core/test/replica.test.ts:82-102`. `m1-11-4.md` said the replica half would come with task 4.2. It did not.
3. **Property 14 omits `parsePairingLink`.** Design text names it. `packages/core/test/property-14-bad-input.test.ts:12` still says "arrives with task 6.2". `packages/core/test/circle.test.ts:58` has a never-throws property, so the behaviour is proven elsewhere, but the property file is stale.
4. **Requirement 8.2 claim "an op within 300 bytes always fits a budget of 300" has no test.** I checked one 300-byte op by hand: it fits at budget 300 (271 and 118 bytes sealed). Property 10 (`packages/core/test/property-10-chunks.test.ts`) uses ops from `sync-gen.ts:27` (strings up to 8 characters), so it never meets the limit. `packages/core/test/packets.test.ts:71-100` uses small ops too.
5. **Requirement 8.5 is not tested.** No test asserts that all chunks share one `bundleId`. `packages/core/test/packets.test.ts:71-88` checks `index` and `total` only.
6. **Requirement 12.3 and 12.1 are thinly tested.** "Any differing entry changes the digest" is shown once (`packages/core/test/replica.test.ts:162`). Lower-case hex form is not asserted.
7. **Requirement 6.3 order is not asserted.** `opsSince` sort by `dev` then `seq` follows from `store.devices()` sorting and `opsForDevice` sorting. Only `packages/core/test/packets.test.ts:84` (end-to-end) shows it. Add a direct test.
8. **Requirement 3.5 (log before fields) is shown by a hand-made crash state,** `packages/core/test/replica.test.ts:153-163`. No test interposes a failing store between `addOp` (`replica.ts:291`) and `putField`.
9. **`rebuild` cannot remove a stale field row** (`packages/core/src/replica.ts:391`, a marked shortcut). Requirement 11.3 only asks it to restore missing fields, so this passes. A field row with no op behind it would survive a rebuild.
10. **Dirty marker is read only at start** (`packages/core/src/replica.ts:226`, set at `:265`, cleared at `:301`). If `applyOps` throws on a store error mid-batch, the marker stays set and the fields stay unrepaired until the next start. Low odds, but it is a data path.
11. **Property 4 wording.** "Two distinct ops never have equal stamps" is false for the real replica: a hostile device can send them, and `replica.ts:82-87` breaks the tie by value text. `packages/core/test/property-04-last-writer-wins.test.ts:47` checks honest logs only. Deviation is partly listed in `m1-11-7.md`.

## Low

1. `pairingLink` does not validate its circle (`packages/core/src/circle.ts:113-125`). A creator that is not hex becomes zero bytes. A name over 24 bytes makes a link that `parsePairingLink` rejects.
2. `parsePairingLink` with no `#` takes the first `vN.` token in the text (`circle.ts:127-135`). A sentence with "v2.5" before the real `v1.` link gives `UnsupportedVersion`.
3. `chunkOps` costs more than linear on large bundles (`packages/core/src/codec.ts:303-343`, shortcut noted at `:300`). The retry loop on `target` counts down one byte at a time in the worst case.
4. `m1-11-8.md` deviation 9: reserved flag bits are caught only through the GCM tag. Fine, and bit-flip tests prove it.
5. `properties-on-save` hook was not observed firing. Recorded as "not observed", as Requirement 8.10 allows.

## Requirement table

Proof: Y = a test proves it. P = partly. N = no direct test. Files are in `packages/core/test/`.

| Req | Proof | Where |
| --- | --- | --- |
| 1.1 tick strictly rises | Y | property-06 |
| 1.2 receive beats both | Y | property-06 |
| 1.3 drift refused | Y (clock only) | property-07, replica.test.ts:82 |
| 1.4 start at max(saved, now) | Y | property-06 second test |
| 1.5 injected `now` | Y | every clock test |
| 2.1 op shape | Y | ops.test.ts:19 |
| 2.2 `OpTooLarge` | Y | replica.test.ts:62 |
| 2.3 malformed rejected, nothing stored | Y | ops.test.ts, replica.test.ts:82 |
| 2.4 record keys | Y | ids.test.ts:11 |
| 2.5 `$` reserved, `$del` only | Y | ops.test.ts:24 |
| 3.1 greater stamp wins | Y | property-04 |
| 3.2 duplicate counted | Y | property-02 |
| 3.3 any order, same state | Y | property-01, 03 |
| 3.4 deletion | P | property-05 (follows protocol, not the requirement text; medium 1) |
| 3.5 log first | P | replica.test.ts:153 (medium 8) |
| 4.1 seq and stamp | Y | replica.test.ts:42 |
| 4.2 all or nothing, one stamp | Y | replica.test.ts:51 |
| 4.3 remove, restore | Y | replica.test.ts:71 |
| 4.4 `SchemaError` | Y | replica.test.ts:51 |
| 4.5 `ImmutableError`, `voided` late | Y | replica.test.ts:62 (`$del` late write not shown) |
| 5.1 report counts, drift devices | Y | replica.test.ts:82 |
| 5.2 never throws | Y | property-14 |
| 5.3 unknown names logged, not viewed | Y | replica.test.ts:82 |
| 5.4 bad value rejected, not stored | Y | replica.test.ts:82 |
| 5.5 per-collection counts | Y | replica.test.ts:82 |
| 6.1 VV rule | Y | property-09 |
| 6.2 gap safety | Y | property-09, replica.test.ts:104 |
| 6.3 `opsSince` | P | order not asserted (medium 7) |
| 6.4 empty VV gives all | Y | replica.test.ts:104 |
| 7.1 AES-GCM, AAD, fresh nonce | P | bit-flip tests prove AAD binding; nonce freshness untested |
| 7.2 typed errors | Y | packets.test.ts:38 |
| 7.3 deflate only when smaller, flag | Y | packets.test.ts:26 |
| 7.4 any bit flip fails | Y | packets.test.ts:60, property-12 |
| 7.5 short input gives `Tampered` | Y | packets.test.ts:38 |
| 8.1 size, completeness, order | P | property-10 with small ops only (medium 4) |
| 8.2 `BudgetTooSmall` | P | packets.test.ts:90; "300 always fits" untested |
| 8.3 any subset applies | Y | property-10 |
| 8.4 codec round trip | Y | property-11 |
| 8.5 same `bundleId`, own `i`, same `n` | P | `i` and `n` yes, `bundleId` no (medium 5) |
| 9.1 request | Y | packets.test.ts:102 |
| 9.2 response | Y | property-08 |
| 9.3 typed result | Y | property-14, packets.test.ts:120 |
| 9.4 B gets what A held | Y | property-08 |
| 10.1 `createCircle` | Y | circle.test.ts:9 |
| 10.2 link form | Y | circle.test.ts:9 |
| 10.3 link, fragment, text | Y | circle.test.ts:9-58 |
| 10.4 name at most 24 bytes | Y | circle.test.ts:51 |
| 11.1 `StoragePort` only | Y | store-schema.test.ts, no other persistence import in `src` |
| 11.2 `MemoryStore` | Y | store-schema.test.ts:19-34 |
| 11.3 rebuild restores | Y | property-13 |
| 11.4 rebuild on consistent store | Y | replica.test.ts:128 |
| 12.1 digest form | P | medium 6 |
| 12.2 equal state, equal digest | Y | property-01 |
| 12.3 any difference changes it | P | medium 6 |

| Umbrella Req 11 | Proof | Note |
| --- | --- | --- |
| 11.1 every `sync-core` requirement | P | table above |
| 11.2 14 properties, files name 1 to 14 | Y | 14 files `property-01` to `property-14` |
| 11.3 `FC_NUM_RUNS`, default 200 | Y | read in `support/sync-gen.ts:9-10` and in the clock tests |
| 11.4 counterexamples in Evidence_File | P | one found (11.6), listed at evidence line 1159 |
| 11.5 confirm checks and wire result | **N** | blocker 1 |
| 11.6 commit message | not yet | belongs to 11.13 |

| Invariant (Req 5.4) | Proof | Note |
| --- | --- | --- |
| 1 idempotent, order-free | P | property-01, 02, 03. Excluded: same `dev:seq`, different content (high 1) |
| 2 only apply and rebuild write fields | Y by reading | `putField` called at `replica.ts:242` (`merge`, reached from `applyOps`) and `:387` (`rebuildFromLog`). No test enforces it |
| 3 wire frozen | Y | guard exit 0; hook did not fire (high 2) |
| 4 external input never throws | Y | property-14 and `ops.test.ts:55`. Unit guards in `open`, `decode*`, `parsePairingLink` |

## Not checked

Prettier and ESLint (read from 11.11 report), `FC_NUM_RUNS=1000`, the garage MCP scenario (no server yet), behaviour on a browser `CompressionStream` (tests ran on Bun), and git history (no commit exists).
