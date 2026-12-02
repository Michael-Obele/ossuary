# Ossuary

Ossuary is a local-first app skeleton. Two phones share their records in encrypted packets. The packets travel by QR code, by file or by SMS text. There is no server and no account.

Two apps use the same skeleton:

- **[Visits](https://oss-visits.netlify.app/)** is a visit log for a community health worker. It uses demo data and is not a medical device.
- **[Tally](https://oss-tally.netlify.app/)** is a ledger for a market trader. Money is stored in whole kobo.

Live apps: [Visits](https://oss-visits.netlify.app/) and [Tally](https://oss-tally.netlify.app/).
Video: to be added before submission.
Screenshots: to be added before submission.

## Why

- Many people have no reliable internet, and mobile data costs money.
- Phones still travel, and people still stand next to each other.
- A bookkeeping app that needs a server stops working when the server goes. Kippa, a free bookkeeping app in Nigeria, went dark in January 2024 (TechCabal, 2024).
- Ossuary lets two phones sync face to face, with no server in between.

## How it works

Each phone keeps a log of records. A record is never rewritten. A change is a new record.

When two phones meet, the flow is:

```
request (what I am missing)
  -> response (the records you are missing)
  -> packet (encrypted, split into parts if needed)
  -> QR code, file or SMS text
  -> merge (the same result on both phones, in any order)
```

The packets use AES-256-GCM with a key shared by the circle. A packet that someone edits in flight fails the check, and nothing is applied.

## Transports

| Transport   | Size limit                                        | Notes                                                     |
| ----------- | ------------------------------------------------- | --------------------------------------------------------- |
| QR, default | 600 byte envelope, QR version 19 at error level M | The largest frame fits the version 20 limit.              |
| QR, small   | 300 byte envelope, QR version 13                  | Smaller frames.                                           |
| QR, large   | 900 byte envelope, QR version 22 at error level L | Larger frames.                                            |
| File        | Any file the phone can share                      | Sent by Bluetooth, WhatsApp or any app that shares files. |
| SMS text    | 7 SMS parts                                       | All characters are GSM-7 basic.                           |

Scan rates on a Redmi Note 10S: to be measured (journey step J6).

## Two apps, one skeleton

- Shared: `packages/core` (records, sync engine, encryption), `packages/transport` (QR, file and SMS encoding), `packages/kit` (storage, screens and the scanner).
- Apps: `apps/visits` and `apps/tally`. Each app holds its own records and its own screens.
- Testing: `tools/garage` is an MCP server that runs a simulated cluster of devices with the real sync engine.

## Honest limits

- Packets are encrypted. Data on the phone is not. A lost or seized phone exposes its data.
- Anyone with the circle key can write records. A circle member can forge changes.
- Keys cannot be rotated. Make a new circle instead.
- A photographed pairing code can join a circle. Pair face to face.
- Only demo data is in the apps. Do not enter real patient data.
- Non-goals: native Android, iOS, accounts, key rotation, encryption at rest, translation, fountain codes and any server.

The full threat table is in `docs/threat-model.md`.

## Measured

From `.kiro/evidence.md`, built on 2026-11-27:

| Measure                      | Visits   | Tally    | Budget   |
| ---------------------------- | -------- | -------- | -------- |
| First load JavaScript (gzip) | 100.8 KB | 77.6 KB  | 200 KB   |
| Lazy chunks (gzip)           | 58.0 KB  | 81.1 KB  | none set |
| Precache total               | 511.1 KB | 514.2 KB | 1.5 MB   |

Sync tests: the sync core has 14 property tests. The soak ran 18 property test files at 5000 runs each, and 27 of 27 tests passed.

Cold start on a Redmi Note 10S: to be measured. The target is under 3 seconds.

## Run it

```
bun install
bun run dev:visits    # http://localhost:5181
bun run dev:tally     # http://localhost:5182
bun run verify        # full check: lint, types, tests, builds, browser tests
```

Phone testing: `adb reverse tcp:5181 tcp:5181` makes `localhost` a secure page on the phone, so the camera works.

## Build with Kiro

The build used Kiro specs in `.kiro/specs`, steering in `.kiro/steering`, agent files in `.kiro/agents`, hooks in `.kiro/hooks`, the garage MCP server in `tools/garage` and the Kiro power in `powers/ossuary-garage`. The write-up is in [docs/kiro-write-up.md](docs/kiro-write-up.md).

## Licence

MIT. See [LICENSE](LICENSE). Third-party licences are in [THIRD_PARTY.md](THIRD_PARTY.md).
