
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
- Demo mode ("Try it alone first") is not a circle. It keeps made-up records in a second local store, named like the real one with `-demo` added, and a per-app flag in local storage says which store the page opens. The real store stays empty and has no circle, so nothing from the demo can reach it, a join link, or another device. Inside the demo store a hidden one-device circle named `Demo` lets the screens run, and that store still refuses to join another circle like any other. To start or join a real circle, the person types the word `demo` and the whole demo store is emptied (the demo records and anything typed while trying the app), then the page reloads on the real store. Nothing in the real store is read or changed. No byte on the wire is involved.
- The link can also travel as text (copy, share, a message) or be written as a typed join code (7.1). Face to face is safest. Anyone who sees the QR, the link or the code can join, and cannot be removed. Each screen says so for its channel. The warning texts are `JOIN_CHANNEL_WARNINGS` in `packages/core/src/join-warnings.ts`.

### 7.1 Typed join code

A typed join code is the same pairing bytes as the link (id, key, creator, name), written for people to type, read aloud or paste in a chat. No byte on the wire changes and `wire.ts` is untouched. Its constants live in `packages/core/src/join-code.ts`, not in `wire.ts`, for that reason. This section is the contract for them.

| Constant | Value |
| --- | --- |
| Alphabet | `0123456789ABCDEFGHJKMNPQRSTVWXYZ` (Crockford Base32: no I, L, O, U). Check characters use it too. |
| Version character | `1`, the first character of the code |
| Data characters per line | 16, shown as 4 groups of 4 joined by hyphens |
| Check characters per line | 2, after a space |
| Check modulus | 1021 (prime) |
| Check weight base | 456 |

**Writing.** Take the pairing bytes (44 to 68 bytes). Write them as 5 bit characters, most significant bit first, with zero bits added to fill the last character. Put the version character in front. Cut into lines of 16 characters. The last line holds the rest.

**Check.** For a line with number `n` (from 0) in a code of `count` lines, with character values `v[0..]` (0 to 31, the alphabet index), compute `sum = n + 1 + 16 * count + the sum over i of w(i) * (v[i] + 1)`, where `w(i)` is `456^(i + 1)` modulo 1021. Let `c = sum modulo 1021`. The check characters are `alphabet[c div 32]` then `alphabet[c mod 32]`. Check characters stay in the data alphabet, so a chat app never reads them as bold or strike marks.

Sample (made up bytes, not a real circle). The tests hold this exact text.

```
1041-0610-50R3-GG0R BM
A24C-1Y9H-D6GX-M4JA 7J
GAXF-6AV3-KFA0-RH3W 87
PKPJ-AQCN-SR33-WXNE DM
WM6S-C7N2-QC5S-6881 TM
K411-PRTB-ED5H-G 4R
```

Size: 5 lines for no name, 6 for an 11 byte name, 7 for a 24 byte name.

**Reading.** Never throws. Returns a result with a typed error.

- Ignore spaces, tabs and hyphens (also the typographic ones). Accept lower case. Read I and L as 1 and O as 0. U is not allowed.
- If the text has line breaks, each line is a code line. If it has none, cut every 18 characters (16 plus 2 check characters).
- The whole box is the code when it starts with a number. Otherwise the reader looks for a run of lines that are 18 characters long, with or without one shorter last line. A leading `>` is ignored. So a code inside a message works, and ordinary sentences are an error (`NotACode`).
- Only the first bad line is reported. A wrong length reads like `Line 3 has 15 characters, it should have 16` (the 2 check characters are not counted).
- A first character that is a number other than `1` is `UnsupportedVersion`. Other first characters are `NotACode`.
- The byte count is `floor(5 * characters / 8)`, where `characters` excludes the version character. It must be 44 to 68, and `ceil(8 * bytes / 5)` must give the same character count back. The padding bits must be zero. The name must be valid UTF-8 of at most 24 bytes.
- Error codes: `NotACode`, `BadCharacter`, `WrongLength`, `BadCheck`, `UnsupportedVersion`, `BadSize`, `BadPadding`, `BadContent`. The first four, and `BadPadding` on the last line, carry a line number.

**What the check catches.** Any one wrong character on a line, and any swap of two different neighbouring characters on a line (including the check characters), always. This follows from 1021 being prime and the weights being different and not 0, and the tests also run it for every position. Two wrong characters on one line escape about 1 time in 2,600 (exact for two data characters: 0.0390%; measured with the real reader on 400,000 random double typos anywhere on a line: 155 missed, 0.039%). A missing or extra line fails the check of every line, because the line count is in the sum, and the reader says the number of lines is wrong.

`readJoinInput` is the one function for the "paste a link or code" box. It tries the link, then the code. When both fail, the error comes from the reader whose anchor matched (`v1.` for a link, a leading number for a code). If both match, the link wins.

Whoever sees a code is a full member of the circle. See `docs/threat-model.md`.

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
| A pairing QR, link or code seen by someone else | Not handled. Make a new circle. |

