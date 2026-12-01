
# Protocol

This file decides what goes on the wire. It is copied to the repo as `docs/protocol.md` in milestone M0. Constants named here live in one file, `packages/core/src/wire.ts`, which a hook protects (D17). The reasoning behind each choice is in [decisions.md](./decisions.md); the numbers come from [research.md](./research.md).

## 1. Vocabulary

| Term | Meaning |
| --- | --- |
| Circle | A group of devices that share one key and one data set. One circle per app install. |
| Device | One install. Has a `deviceId`: 4 random bytes, written as 8 lowercase hex characters. |
| Op | One field write: a record's field gets a value at a time. The unit of sync. |
| Record | A set of fields under one key, inside one collection. |
| Collection | A named table of records, for example `patient` or `entry`. |
| Version vector (VV) | A map from deviceId to the highest sequence number held contiguously from 1. |
| Request | "Here is what I have; send me the rest." Carries a VV. |
| Response | A bundle of ops, cut into **chunks**. Each chunk is complete on its own. |
| Chunk | One sealed envelope that fits a transport's budget. Any subset of chunks is safe to apply. |

## 2. Ops

An op has eight parts, in this order: `dev`, `seq`, `wall`, `counter`, `c` (collection), `k` (record key), `f` (field), `v` (JSON value).

- `seq` starts at 1 and rises by 1 for every op this device writes. Together `dev:seq` is the op's unique id.
- `wall` is milliseconds since epoch. `counter` is the hybrid logical clock counter. Together they are the op's **stamp**.
- Stamps compare by `wall`, then `counter`, then `dev` as a string. The device id breaks every tie, so two different ops never compare equal.
- `v` is any JSON value. Field names starting with `$` are reserved. `$del` with `v = true` marks a record deleted; `v = false` brings it back.
- Record keys are 12 characters from the alphabet `0123456789abcdefghjkmnpqrstvwxyz`, random (60 bits). Collections and field names match `[a-z][a-zA-Z0-9_]{0,23}`; reserved collections start with `_`.
- **Size cap.** One op, serialised as JSON, is at most 300 bytes (`MAX_OP_BYTES`). `Replica.write` throws `OpTooLarge` above that. App schemas cap text by UTF-8 bytes so this never fires in normal use (see [data-model.md](./data-model.md)).

### Merge rule

For each `(c, k, f)` keep the op with the greatest stamp. A record exists when its latest `$del` op is absent or false and it has at least one other field. Applying an op twice, or in any order, gives the same result.

## 3. Hybrid logical clock

State is `(wall, counter)`, saved to storage after every change.

- **Local tick** at physical time `now`: if `now > wall`, set `wall = now`, `counter = 0`; otherwise keep `wall` and add 1 to `counter`.
- **Receive** a remote stamp `(rw, rc)` at `now`: set `wall' = max(wall, rw, now)`. If `wall' == wall == rw` then `counter = max(counter, rc) + 1`; else if `wall' == wall` then `counter + 1`; else if `wall' == rw` then `rc + 1`; else `0`.
- **Drift guard.** If `rw > now + MAX_DRIFT_MS` (24 hours), the op is **rejected** with reason `clock-drift` and is not stored. The sync summary names the sending device so its owner can fix the clock.
- On start, `wall = max(saved wall, now)`.

## 4. Version vector and the request/response exchange

- A device's VV entry for `dev` is the largest `n` such that ops `dev:1` to `dev:n` are all stored. Ops past a gap are stored and applied but do not move the entry.
- **Request**: sender id plus its VV. A device with no data sends an empty VV.
- **Response** to a request: every stored op whose `seq` is above the requester's entry for that `dev` (all ops of devices the requester does not list), sorted by `dev` then `seq`, cut into chunks.
- A response to an **empty** VV is a full export. This is the blind "send everything" path used for files and text when no request is available. Duplicates are harmless.
- After a bundle is fully applied, the requester's VV for each device it received is at least that device's highest `seq` in the bundle. If chunks were lost, entries stay lower and the next request asks again.
- A full two-way sync is two passes with the roles swapped. Field to supervisor is usually one pass.

## 5. Envelope

Every request and response chunk travels as one sealed envelope.

| Bytes | Field | Value |
| --- | --- | --- |
| 0 | magic | `0x4F` |
| 1 | version | `0x01` |
| 2 | kind | `1` request, `2` response |
| 3 | flags | bit 0: body is deflate-raw compressed |
| 4 to 7 | circle tag | first 4 bytes of the `circleId` |
| 8 to 19 | nonce | 12 random bytes, fresh per envelope |
| 20 to end | ciphertext + 16 byte tag | AES-256-GCM |

- Associated data is bytes 0 to 7. Overhead is 36 bytes.
- The key is the circle key (32 bytes), imported non-extractable for sealing.
- **Body**, before optional compression, is UTF-8 JSON.
  - Request body: `[ "<senderDev>", [["<dev>", <seq>], ...], <sentAtMs> ]`.
  - Response body: `{ "b": "<bundleId, 8 hex>", "i": <chunkIndex from 0>, "n": <chunkTotal>, "o": [ [dev, seq, wall, counter, c, k, f, v], ... ] }`.
- Compress with `deflate-raw` only when the compressed bytes are smaller; set flag bit 0 to match.
- `open` fails closed. Wrong magic, wrong version, unknown kind, wrong circle tag, or a failed tag check each give a typed error (`BadMagic`, `UnsupportedVersion`, `UnknownKind`, `WrongCircle`, `Tampered`) and no partial data.
- **Chunking.** Cut a response so every sealed chunk is at most the transport's budget. Fill each chunk greedily; stop when the next op would break the budget. A single op always fits because of `MAX_OP_BYTES`.

## 6. Transports

Three ways to carry the same sealed envelopes. Each has a profile.

| Profile | Max sealed bytes | Text form | Notes |
| --- | --- | --- | --- |
| `qr` (default) | 600 | `OS1:` + base45 + `.` | ECC M. Default 8 fps, user range 2 to 15. At most QR version 20. |
| `qr-small` | 300 | same | For cameras that miss frames. Default 6 fps. |
| `qr-large` | 900 | same | ECC L. For good cameras. Default 10 fps. |
| `sms` | 700 | `OSS1.` + base64url (no padding) + `.` | 934 plus 6 characters, 7 SMS parts at 153 each. All characters are GSM-7 basic. |
| `file` | 65536 | none; binary container | See below. |

### 6.1 QR

- One frame is one chunk. The sender loops through all chunks forever at the chosen fps.
- The trailing `.` guards against scanners trimming a final space. The decoder strips exactly one trailing `.`.
- The receiver accepts frames in any order, shows `seen/total` for the current `bundleId`, applies each chunk as soon as it opens, and finishes when all indices are seen.
- Pairing uses a separate, single static QR (section 7).

### 6.2 File

- Container: bytes `4F 53 53 46` (`OSSF`), version byte `01`, then repeated records of a 4-byte big-endian length followed by that many envelope bytes.
- File name: `ossuary-<circle name, slugged>-<request|response>-<yyyymmdd-hhmm>.ossuary`, MIME `application/octet-stream`.
- Send: Web Share with files if `navigator.canShare({files})`; else a download link. Receive: `<input type="file" accept=".ossuary">`, several files allowed.

### 6.3 SMS and text

- Each chunk is one text: `OSS1.` + base64url(envelope) + `.`.
- Send options, in this order: **Open Messages** (`sms:<number>?&body=<percent-encoded text>`; the number comes from a setting and may be empty), **Share** (`navigator.share({text})`), **Copy**. The `?&body=` form is the research's cross-platform choice. If the number is empty, use `sms:?&body=`.
- Receive: a text box. Remove all whitespace, then read every `OSS1.<chars>.` match; each match is one chunk. A pasted thread of many messages works.
- Carry at most 10 chunks per send action in the UI; for more, the UI says "Use a file or QR for bigger updates".
- The UI shows the exact count of SMS parts (`ceil(textLength / 153)`) so the user knows the cost before sending.

## 7. Pairing

- The creator makes `circleId` (8 random bytes), `key` (32 random bytes), and its own `deviceId`.
- The pairing link is `<app origin>/join#v1.<base64url(circleId | key | creatorDeviceId | circleName as UTF-8, name at most 24 bytes)>`. Bytes: 8 + 32 + 4 + name. The part after `#` never reaches a server.
- It is shown as one static QR. Any phone camera can open it. The in-app scanner also accepts it, and so does pasting the link.
- Joining writes the `_device` record for the new device. The next sync spreads it.
- A device that already has a circle refuses to join another and says how to leave first. Leaving deletes local data after a typed confirmation.
- Pairing is done face to face. Anyone who photographs the pairing QR can join. State this on the screen.

## 8. Threat model (short, goes to `docs/threat-model.md`)

| Threat | Handled? |
| --- | --- |
| Carrier, bystander or file host reads a packet | Yes. AES-GCM with a circle key. |
| Someone edits a packet in flight | Yes. GCM tag fails; nothing applied. |
| Replay of an old response | Harmless. Ops are idempotent and last-writer-wins by stamp. |
| A packet from another circle | Rejected by circle tag, then by tag check. |
| A circle member forges ops | **No.** All key holders are trusted. No per-device signatures (non-goal). |
| A lost or seized phone | **No.** Data at rest in IndexedDB is not encrypted. Key rotation is not supported; make a new circle. |
| Clock set far in the future | Rejected beyond 24 hours (`clock-drift`). |
| Photographed pairing QR | Not handled. Face to face only. |

