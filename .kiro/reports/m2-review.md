# M2 review (task 13.7)

Reviewer: read only. Changed no file except this one. Nothing ticked, committed or pushed.

## Checks run

| Command | Exit | Result |
| --- | --- | --- |
| `bun test packages/transport` | 0 | 27 pass, 0 fail, 7 files |
| `bun test scripts` | 0 | 18 pass, 0 fail, 6 files |
| Throwaway script in `/tmp` (deleted), reads only | 0 | Chunk counts for a worst-case generated write set (see finding H2) |

I did not rerun type check, Prettier or ESLint. The 13.6 report claims them; I did not see them run.

## Table: does a test prove it?

Paths are under `/home/node/Documents/GitHub/ossuary`. `T` = `packages/transport/test`, `S` = `scripts`.

### transport-and-kit requirements (T1 to T8)

| Requirement | Proof | File and line |
| --- | --- | --- |
| 1.1 base45 is RFC 9285, QR alphabet only | yes | `T/property-01-base45.test.ts:10-19`, RFC vectors `:21-28` |
| 1.2 bad base45 throws `BadEncoding` | yes | `T/property-01-base45.test.ts:30-35` |
| 1.3 base64url alphabet, no padding, decodes own output | yes | `T/property-02-base64url.test.ts:13-29` |
| 2.1 profile table values | yes | `T/profiles.test.ts:5-16` |
| 2.2 values read from `wire.ts` | partly | `T/profiles.test.ts:18-24`. It compares to core constants that equal the literals, so it cannot fail if someone copies the numbers. Only reading `src/profiles.ts:1-31` proves it. |
| 3.1 `frameText` and `parseFrameText`, typed errors | yes | `T/qr-frame.test.ts:15-22`, `:49-60` |
| 3.2 600 B frame at version 20 or lower, ECC M, alphanumeric | yes | `T/qr-frame.test.ts:23-39`. Mode is inferred from the alphabet and the version, not read from `uqr`. |
| 3.3 `QrLoop` order, forever, `index`, `total` | yes | `T/qr-frame.test.ts:80-96` |
| 3.4 `ChunkTracker` distinct, `seen`, `total`, `complete`, repeats | yes | `T/qr-frame.test.ts:98-133` |
| 3.5 `uqr` to `jsqr` round trip | yes | `T/qr-frame.test.ts:62-78`, `T/helpers/qr-raster.ts:7-23`. Clean raster, ECC M only. |
| 4.1 file layout `OSSF`, `01`, 4 byte big-endian length | yes | `T/property-06-file.test.ts:36-39` |
| 4.2 truncated or foreign bytes give an error and no partial list | **partly** | `T/property-06-file.test.ts:19-34`, `:40-51`. A cut on a record boundary returns `ok` with a shorter list (finding H1). |
| 4.3 `fileName` pattern, slug `a-z 0-9 -` | yes | `T/property-06-file.test.ts:54-67` |
| 5.1 `smsText` format, GSM-7 basic only | yes | `T/property-08-sms-parts.test.ts:27-38`, `T/property-02-base64url.test.ts:13-23`. The check is loose (finding M2). |
| 5.2 `smsParts` | yes | `T/property-08-sms-parts.test.ts:14-25` |
| 5.3 `parseSmsText` whitespace, noise, order | yes | `T/property-07-sms-parse.test.ts:11-42` |
| 5.4 `smsLink` | yes | `T/property-07-sms-parse.test.ts:44-48` |

### Umbrella Requirement 12

| Requirement | Proof | File and line |
| --- | --- | --- |
| 12.1 tasks T1 to T8 implemented | yes (T8 is the gate, see 12.4 and 12.6) | rows above |
| 12.2 test renders with `uqr`, rasterises to RGBA, decodes with `jsqr` | yes | `T/qr-frame.test.ts:62-78`, `T/helpers/qr-raster.ts:7-23` |
| 12.3 largest `qr` frame at version 20 or lower, ECC M | yes | `T/qr-frame.test.ts:32-39` (version 19 per `m2-13-2.md` and `m2-13-6.md`) |
| 12.4 record versions of `qr-small` and `qr-large` in the Evidence_File | **no** | Test only prints them (`T/qr-frame.test.ts:44`). Values (13 and 22) sit in `.kiro/reports/m2-13-2.md` and `m2-13-6.md`. `.kiro/evidence.md` has no M2 entry yet. |
| 12.5 SMS GSM-7 basic for every chunk up to the `sms` budget | yes | `T/property-08-sms-parts.test.ts:27-38`. Random bytes, not real sealed chunks (finding M1). |
| 12.6 transport tests pass and package type-checks | partly | Tests: I ran them, exit 0. Type check: not rerun by me. |
| 12.7 commit message `feat(transport): ...` of 50 characters or fewer | no | Task 13.8, not done yet. |

### Umbrella Requirement 19 (tests 13.4 and 13.5)

| Requirement | Proof | File and line |
| --- | --- | --- |
| 19.1 exchange both ways over QR converges | partly | `S/transports-converge.test.ts:48-51`, `:102-116`. Uses `frameText` and `parseFrameText` only. No render and no camera path. Apps are not involved. |
| 19.2 exchange over File converges | partly | `S/transports-converge.test.ts:52-56`. Same limit: library level only. |
| 19.3 exchange over SMS text converges | partly | `S/transports-converge.test.ts:57-62`. Open Messages, Share and Copy are not touched. |
| 19.6 converge with dropped, repeated, reordered packets and a cut link (40 percent drop, garage scenario) | **no** | 13.4 lists 19.6 under "Validates". The test has no drop, repeat, reorder or link cut (`S/transports-converge.test.ts:88-100`). |
| 19.8 sender more than 24 h ahead is rejected and named | partly | `S/clock-drift.test.ts:30-40`. Replica level. It names the device id `aaaaaaaa`, not a device name. No app message. |
| 19.9 sender 12 h ahead is accepted | partly | `S/clock-drift.test.ts:22-28`. Replica level only. |

## Findings

### Blocker

None.

### High

**H1. `unpackFile` accepts a file cut on a record boundary and returns a partial list.**
`packages/transport/src/file.ts:37-44`. Requirement 4.2 says truncated bytes return an error and no partial list. The cut-file property test excludes boundary cuts and expects `ok` there (`T/property-06-file.test.ts:25-30`). So the test passes only because it was bent to fit the code. `m2-13-3.md` records this as a deviation and says it needs a wire change. Impact: a half-received file with a bundle part missing can look like a complete import. The packet header may still show a part count, but no test checks that the receiver rejects an incomplete bundle. Needs an owner decision (wire is frozen) or a note in `docs/protocol.md`.

**H2. The convergence test never sends more than one chunk.**
`S/transports-converge.test.ts:65-70`, `:94-98`. I measured the worst case from the test's own shape (10 records, 24 character names): one sealed chunk of about 270 bytes at the 600, 700 and 65536 budgets. So multi-chunk response ordering, `ChunkTracker` and SMS joins of several messages are not exercised across a Transport. `m2-13-4.md` admits "most runs fit in one chunk". Properties 7 and 8 and core Property 10 cover the parts separately, but the join is not tested.

**H3. Requirement 19.6 is claimed by task 13.4 and not tested.**
See the table. No test drops, repeats or reorders packets. This may belong to the Lab and Garage tasks later, but 13.4 lists it, so either the claim or the test is wrong. Do not tick 19.6 on this evidence.

### Medium

**M1. The SMS GSM-7 proof uses random bytes, not real chunks.**
`T/property-08-sms-parts.test.ts:29`. No test checks `smsText` of a real sealed chunk from `makeResponse`. Source check: `smsText` (`src/sms.ts:10-12`) emits only `OSS1.` + base64url + `.`, and base64url output is `A-Z a-z 0-9 - _` (`packages/core/src/b64u.ts`). I found no SMS chunk path in `packages/transport/src` or elsewhere in the repo (`grep` of `smsText`, `smsLink`, `OSS1`) that can emit a non-GSM-7 character. `smsLink` percent-encodes, so the URL is ASCII, and the message body is the decoded text. Kit code that will add labels ("Part 1 of 3") in M3 is not written yet and must be checked then.

**M2. The GSM-7 test set is wider than the format.**
`T/property-02-base64url.test.ts:9-11` and `T/property-08-sms-parts.test.ts:10-12` check against the full GSM-7 basic table (about 128 characters). A bug that added `!` or `é` to the output would still pass the Property 8 check. Property 2 has the tight regex `/^[A-Za-z0-9_-]*$/` (`:17`) but only for `encodeB64u`, not for the `OSS1.` framing. A tight `/^OSS1\.[A-Za-z0-9_-]*\.$/` on `smsText` is missing.

**M3. QR version checks for `qr-small` and `qr-large` are loose and decode is ECC M only.**
`T/qr-frame.test.ts:45-46` assert `< 20` and `<= 40`. Real values are 13 and 22. A drift to 30 would pass. `jsqr` never decodes an `L` frame (`qr-large`) or a `qr-small` frame. Only `qr` is required by 12.2, so this is a gap, not a failure.

**M4. Evidence for 12.4 is not in the Evidence_File.**
See table. The Builder must append it.

**M5. Clock drift tests skip the exact 24 hour edge.**
`S/clock-drift.test.ts:30-40`. They test 24 h + 1 ms and 72 h, not exactly 24 h. The requirement says "more than 24 hours", so exactly 24 h must be accepted. One more example would pin the boundary.

### Low

- **L1.** `ChunkTracker.add` resets on any valid frame with a new `bundleId` (`src/qr.ts:91-95`). A stray frame from another bundle wipes progress. Tested as intended (`T/qr-frame.test.ts:130`), but two bundles in view would never finish.
- **L2.** `parseSmsText` fails the whole paste when one `OSS1.<body>.` match is bad (`src/sms.ts:24-25`). All or nothing. Tested at `T/property-07-sms-parse.test.ts:40`. Noise that contains `OSS1.` plus text and a dot would be read as a message after whitespace removal. The noise generator excludes `OSS1` (`:9`), so this is untested.
- **L3.** `fileName` with an invalid `Date` gives `NaN` in the stamp and no error (`src/file.ts:57-58`). The slug has no length limit. Not tested.
- **L4.** `parseFrameText` rejects text with trailing whitespace or a newline as `NotAFrame` (`src/qr.ts:17`). A scanner that returns a trailing newline would fail. Not tested.
- **L5.** `smsText` does not check the envelope against `BUDGET_SMS`. The caller must.
- **L6.** The `jsqr` helper draws at 4 pixels per module on a clean raster (`T/helpers/qr-raster.ts:3-4`). It says nothing about a phone camera. `m2-13-2.md` states this.
- **L7.** 12.4 and 13.6 text says "version of the largest frame" for `qr-small` and `qr-large`. The test prints them with `console.log` (`T/qr-frame.test.ts:35`, `:44`), so they are visible only in test output.

## Weak tests (pass only because they are loose)

1. `T/property-06-file.test.ts:25-30`: boundary cuts are expected to succeed (H1).
2. `T/property-08-sms-parts.test.ts:10-12`, `:32`: GSM-7 set wider than the format (M2).
3. `T/qr-frame.test.ts:45-46`: bounds far above the real versions (M3).
4. `S/transports-converge.test.ts:112`: equal digests, but the test does not assert that anything was applied, and only one chunk is ever sent (H2). It would still fail if nothing crossed, since both replicas hold different data, so this is not a false pass.
5. `T/profiles.test.ts:18-24`: cannot catch copied constants (2.2, partly).

## Not checked

- Type check, Prettier, ESLint, `check-wire-frozen`: not rerun.
- Real camera decode, real SMS carriers, `fileName` in a browser download.
- Kit and app layers (M3). No SMS label path exists yet.
