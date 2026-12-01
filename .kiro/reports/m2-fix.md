# M2 fixes

Nothing ticked, committed or pushed. No edits to `packages/core`, `wire.ts`, `.kiro/settings`, hooks or any tasks.md. `.kiro/unfreeze` not created.

## H1: file cut on a record boundary

`packages/transport/src/file.ts` is unchanged. The format (`docs/protocol.md` 6.2: `OSSF`, `01`, then length and bytes records) declares no count. A cut on a record boundary is byte for byte the file `packFile` writes for a shorter list, so no reader can reject it. The property test now asserts that proof: for a boundary cut, `packFile(r.value)` equals the cut bytes. The old comment already said the format has no count. Changed: `packages/transport/test/property-06-file.test.ts`.

Question for the owner: leave 4.2 as "foreign or mid-record truncation errors, boundary cuts are valid shorter files", or add a record count to the file header (a wire and protocol version change)? Recommendation: leave it. Completeness of a bundle belongs to the packet layer, not the file.

## H2: multi-chunk convergence

`scripts/transports-converge.test.ts`: `pull` now also returns the chunk count. Added one example per Transport (QR, File, SMS text) with a write set above the profile budget (`PROFILES[...].maxSealedBytes`, no new budget). Each asserts more than one chunk, then converges both ways. Sizes: 40 patients for QR and SMS, 4000 for File (1200 still gave one chunk at 65536). File example takes about 0.8 s.

## M5: exact 24 hours

`scripts/clock-drift.test.ts`: new example, sender exactly 24 h ahead, applied 1, no clock-drift rejection, no drift devices.

## M4: 12.4 evidence

Appended one line to the end of `.kiro/evidence.md`: qr 19 (limit 20), qr-small 13, qr-large 22 (ECC L). No existing line changed, no dashes.

## Checks

| Command | Exit | Result |
| --- | --- | --- |
| `bun test packages/transport` | 0 | 27 pass, 0 fail, 7 files |
| `bun test scripts` | 0 | 22 pass, 0 fail, 6 files |
| `bunx prettier --write` on the three test files | 0 | unchanged |
| `bunx eslint` on the three test files | 0 | clean |
| `bunx prettier --check .kiro/evidence.md` | 0 | passes |

Not run: type check, `check-wire-frozen`. H3 (19.6 drop, repeat, reorder) is out of this item.
