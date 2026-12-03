# Tally

A sales ledger for market traders. Two phones share the books face to face, with no server and no account.

> Demo data only. Do not use it for real money records. Tally is a skeleton demo.

![Demo data only](https://img.shields.io/badge/data-demo%20only-orange)
![Money in kobo](https://img.shields.io/badge/money-integer%20kobo-yellow)
![License: MIT](https://img.shields.io/badge/license-MIT-green)

## Contents

- [What Tally does](#what-tally-does)
- [Requirements](#requirements)
- [Quick start](#quick-start)
- [Try it alone first](#try-it-alone-first)
- [Sync with a second device](#sync-with-a-second-device)
- [Screens](#screens)
- [Project layout](#project-layout)
- [Build](#build)
- [Install](#install)
- [Data and privacy](#data-and-privacy)
- [Testing](#testing)
- [Measured](#measured)
- [Status and roadmap](#status-and-roadmap)
- [Troubleshooting](#troubleshooting)
- [Contributing](#contributing)
- [Documentation](#documentation)
- [Licence](#licence)

## What Tally does

Tally keeps two kinds of records in the browser on one device.

| Record     | What goes in it                                                                                                                                                                                                                                |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `customer` | Name, optional phone number, and an optional note. Profiles can be edited later.                                                                                                                                                               |
| `entry`    | One of `sale_cash`, `sale_credit`, `payment`, or `expense`, an amount in whole kobo, an optional item, a customer for credit sales and payments, and a time. An entry is written once. A correction is a new entry plus a void of the old one. |

Money is always an integer in minor units. Decimal text with at most two places becomes exact kobo, so sums never drift.

The app works out these figures from the entries:

- `owed(customer)` is credit sales minus payments over entries that are not voided. It is never stored. A negative balance reads as paid ahead.
- Today totals use the device's local day. Cash in is cash sales plus payments. Credit given is credit sales. Net is cash in minus expenses. Credit sales do not count as cash.
- Amounts use `Intl.NumberFormat('en-NG')`. The default currency is NGN. Settings also offer GHS, KES, ZAR, USD, and EUR, and the circle currency syncs so every device agrees.

The demo data is made up: 12 customers and 90 entries over the last 14 days, with three customers owing more than 10,000 naira.

## Requirements

| Requirement | Version or note                                                            |
| ----------- | -------------------------------------------------------------------------- |
| Bun         | 1.4.5 or newer. Netlify pins 1.4.5 in `netlify.toml`.                      |
| Browser     | Android Chrome. iPhone and iPad are not supported.                         |
| Camera      | Needs a secure context. `localhost` counts. On a phone, use `adb reverse`. |
| APK build   | Android SDK, JDK 21, and Node 24 for the Capacitor CLI.                    |

## Quick start

Run these from the repo root:

```sh
bun install
bun run dev:tally
```

Open <http://localhost:5182>. The port is fixed, so a busy port fails instead of moving to another one.

To open the same page on a phone over a cable:

```sh
adb reverse tcp:5182 tcp:5182
```

Then visit <http://localhost:5182> in Chrome on the phone. The camera needs that secure context.

The live app is at [oss-tally.netlify.app](https://oss-tally.netlify.app/).

## Try it alone first

The welcome card offers three ways in: start a circle, join a circle, or try it alone first.

Try it alone uses a second, throwaway store. The real store stays empty, and nothing in the demo store can reach another device. A banner on every screen says the data is demo only. Settings has the buttons to load and remove demo data. Leaving demo mode asks you to type `demo`.

## Sync with a second device

1. Create a circle on the first device, then join from the pairing link, code, or camera on the second.
2. Open `/sync` on either device.
3. Choose `Get records from another device` or `Send my records to another device`. After one direction, the card offers the other one.
4. Pass the sealed packet as QR frames, a `.ossuary` file, or SMS text. The receiving device shows what was added and what was already there.

The sync card stays calm and shows today's totals beside the exchange. The packet is sealed with the circle key. A packet changed in flight fails the check, and nothing is applied. The same records land on both devices in any order.

## Screens

| Route             | Job                                                                                    |
| ----------------- | -------------------------------------------------------------------------------------- |
| `/`               | See cash in, credit given, expenses, and net for today, then add an entry in two taps. |
| `/customers`      | See who owes, sorted by amount, and search.                                            |
| `/customers/[id]` | Read the balance and history, then receive a payment.                                  |
| `/entries/new`    | Record a cash sale, credit sale, payment, or expense.                                  |
| `/circle`         | Create or join a circle, see devices and last seen, leave.                             |
| `/sync`           | Finish one exchange by QR, file, or text.                                              |
| `/join`           | Open from a pairing link.                                                              |
| `/settings`       | Device name, SMS number, currency, demo data, install help.                            |
| `/about`          | What is stored, what is encrypted, licence, build id.                                  |
| `/lab`            | Drop, duplicate, and reorder packets to watch two devices converge.                    |

On phones the entry list fills the home screen and the add button sits in the thumb zone. From 768 px up the layout widens. The theme is amber in light mode and dark mode.

## Project layout

```text
apps/tally/
  src/routes/            screens, including the shared /sync, /circle, /join, /settings, /about, /lab
  src/lib/collections.ts Valibot schemas for customer and entry
  src/lib/ledger.ts      owed, today totals, local day
  src/lib/money.ts       decimal text to exact kobo, currency format
  src/lib/demo.ts        seeded demo generator
  src/lib/components/ui/ this app's shadcn-svelte components
  static/                icons, web manifest, Netlify redirect
  android/               Capacitor shell for the APK
  vite.config.ts         port 5182, PWA, native build mode
  netlify.toml           build and publish settings
```

## Build

```sh
bun run --filter tally build        # web PWA, output in apps/tally/build
bun run --filter tally build:native # APK assets, no service worker
```

For a local debug APK, run the Capacitor sync and Gradle build from the app folder:

```sh
cd apps/tally
bunx cap sync android
cd android
./gradlew assembleDebug
```

The release workflow signs the APK and uploads the stable names the landing page links to. Signing secrets and the release steps are in [HANDOFF.md](../../HANDOFF.md), section 7.

## Install

- Web: open the live app in Chrome on Android, then use the menu to choose `Install app` or `Add to Home screen`. It opens without a network after the first load.
- Android: download the APK from the landing page. There is no Play Store listing.

Until the release key is set, a newer APK needs the old app removed first. Sync your records to another device before you remove it.

## Data and privacy

- Records live in IndexedDB on this device. There is no account and no sync server.
- Packets sent to another device are encrypted with AES-256-GCM using the circle key.
- Data stored on the phone is not encrypted. Anyone who opens the phone can read it.
- No analytics, no cookies, and no network calls after load.
- A record missing a required field is hidden from lists and counted on About.

The full threat table is in [docs/threat-model.md](../../docs/threat-model.md).

## Testing

```sh
bun test apps/tally         # 50 tests across 12 files
bun scripts/verify.ts --fast
bun run e2e
```

The app tests cover schemas, money conversion, ledger properties, demo data, contrast, the first frame, empty states, and sync equality. The Playwright suite uses two browser contexts and covers first run, join flow, two-device sync, offline use, accessibility names, axe checks, contrast, reduced motion, and the sync card.

## Measured

From `.kiro/evidence.md`, built on 2026-11-27:

| Measure                     | Tally    | Budget   |
| --------------------------- | -------- | -------- |
| First load JavaScript, gzip | 77.6 KB  | 200 KB   |
| Lazy chunks, gzip           | 81.1 KB  | none set |
| Precache total              | 514.2 KB | 1.5 MB   |

Sync core property tests: 14. The soak ran 18 property test files at 5000 runs each, and 27 of 27 tests passed.

## Status and roadmap

Done: local records, circles, QR and file and text sync, sealed packets, PWA, demo data, Lab, APK shell, and browser checks.

Not done: real money records, encryption at rest, key rotation, accounts, a server, iOS support, translation, and native iOS.

Still to measure: cold start on a Redmi Note 10S, target under 3 seconds on a warm service worker, and QR scan rate from journey step J6.

## Troubleshooting

| Problem                                              | What to do                                                                                          |
| ---------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| The camera does not open.                            | Use Chrome on Android over `localhost` or HTTPS. With a cable, run `adb reverse tcp:5182 tcp:5182`. |
| Port 5182 is busy.                                   | Free the port. The dev server fails on purpose instead of switching.                                |
| `The app could not open its storage on this device.` | Close other tabs of this app and reload.                                                            |
| `That code is for a different circle.`               | Nothing was changed. Join with the right code or start a new circle.                                |
| A clock drift message appears.                       | Fix the device clock, then sync again.                                                              |
| A newer APK will not install over the old one.       | Until the release key is set, remove the old app first. Sync records elsewhere first.               |

## Contributing

Write Conventional Commits. `feat:`, `fix:`, and `deps:` trigger a release; `chore:` and `docs:` do not. Every commit is a patch bump, and a `!` in the type is a minor. Never a major, and never hand-set `1.0.0`. Squash merge only. The release rules are in [AGENTS.md](../../AGENTS.md).

## Documentation

- [Root README](../../README.md)
- [Wire protocol](../../docs/protocol.md)
- [Architecture](../../docs/architecture.md)
- [Data model](../../docs/data-model.md)
- [UX and screen states](../../docs/ux.md)
- [Landing page](../../docs/landing-page.md)
- [Threat model](../../docs/threat-model.md)

## Licence

MIT. See [LICENSE](../../LICENSE). Runtime licences are in [THIRD_PARTY.md](../../THIRD_PARTY.md).
