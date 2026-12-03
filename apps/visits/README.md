# Visits

A visit log for community health workers. Two phones share records face to face, with no server and no account.

> Demo data only. Not for real patients. Visits is a skeleton demo and not a medical device.

![Demo data only](https://img.shields.io/badge/data-demo%20only-orange)
![Offline first](https://img.shields.io/badge/offline-first-blue)
![License: MIT](https://img.shields.io/badge/license-MIT-green)

## Contents

- [What Visits does](#what-visits-does)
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

## What Visits does

Visits keeps two kinds of records in the browser on one device.

| Record    | What goes in it                                                                                                                                                           |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `patient` | Name, sex, age as a birth date, village, and an optional phone number. Profiles can be edited later.                                                                      |
| `visit`   | Patient, time, weight, temperature, optional MUAC, symptoms, notes, and a referral flag. A visit is written once. A correction is a new visit plus a void of the old one. |

The app works out a few things from those records:

- Age in years and months, shown as `2 y 3 m` or `8 m`.
- A MUAC band for children aged 6 to 59 months. Under 115 mm is severe, 115 to under 125 mm is moderate, and 125 mm or more is normal. The field is hidden outside that age range.
- A `High temperature` flag at 38.0 C or above. This is a demo threshold, not a diagnosis.
- A `Follow up` filter on the home screen for referred visits.

Nothing is sent anywhere unless a person chooses to sync. The demo data is made up: 24 patients, 6 of them under five, and 60 visits over the last 14 days.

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
bun run dev:visits
```

Open <http://localhost:5181>. The port is fixed, so a busy port fails instead of moving to another one.

To open the same page on a phone over a cable:

```sh
adb reverse tcp:5181 tcp:5181
```

Then visit <http://localhost:5181> in Chrome on the phone. The camera needs that secure context.

The live app is at [oss-visits.netlify.app](https://oss-visits.netlify.app/).

## Try it alone first

The welcome card offers three ways in: start a circle, join a circle, or try it alone first.

Try it alone uses a second, throwaway store. The real store stays empty, and nothing in the demo store can reach another device. A banner on every screen says the data is demo only. Settings has the buttons to load and remove demo data. Leaving demo mode asks you to type `demo`.

## Sync with a second device

1. Create a circle on the first device, then join from the pairing link, code, or camera on the second.
2. Open `/sync` on either device.
3. Choose `Get records from another device` or `Send my records to another device`. After one direction, the card offers the other one.
4. Pass the sealed packet as QR frames, a `.ossuary` file, or SMS text. The receiving device shows what was added and what was already there.

The packet is sealed with the circle key. A packet changed in flight fails the check, and nothing is applied. The same records land on both devices in any order.

## Screens

| Route                  | Job                                                                    |
| ---------------------- | ---------------------------------------------------------------------- |
| `/`                    | Find a patient by name or village, filter `Follow up`, open a history. |
| `/patients/new`        | Add a patient.                                                         |
| `/patients/[id]`       | Read visits newest first, start a visit, edit profile fields.          |
| `/visits/new?patient=` | Record weight, temperature, MUAC, symptoms, notes, and referral.       |
| `/circle`              | Create or join a circle, see devices and last seen, leave.             |
| `/sync`                | Finish one exchange by QR, file, or text.                              |
| `/join`                | Open from a pairing link.                                              |
| `/settings`            | Device name, SMS number, demo data, install help.                      |
| `/about`               | What is stored, what is encrypted, licence, build id.                  |
| `/lab`                 | Drop, duplicate, and reorder packets to watch two devices converge.    |

On phones the patient list fills `/` and a detail page fills the rest. From 768 px up the two sit side by side. The theme is teal in light mode and dark mode.

## Project layout

```text
apps/visits/
  src/routes/            screens, including the shared /sync, /circle, /join, /settings, /about, /lab
  src/lib/collections.ts Valibot schemas for patient and visit
  src/lib/rules.ts       age, MUAC band, high temperature
  src/lib/demo.ts        seeded demo generator
  src/lib/components/ui/ this app's shadcn-svelte components
  static/                icons, web manifest, Netlify redirect
  android/               Capacitor shell for the APK
  vite.config.ts         port 5181, PWA, native build mode
  netlify.toml           build and publish settings
```

## Build

```sh
bun run --filter visits build        # web PWA, output in apps/visits/build
bun run --filter visits build:native # APK assets, no service worker
```

For a local debug APK, run the Capacitor sync and Gradle build from the app folder:

```sh
cd apps/visits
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
bun test apps/visits        # 24 tests across 7 files
bun scripts/verify.ts --fast
bun run e2e
```

The app tests cover schemas, the rules above, demo data, contrast, the first frame, and immutable visits. The Playwright suite uses two browser contexts and covers first run, join flow, two-device sync, offline use, accessibility names, axe checks, contrast, reduced motion, and the sync card.

## Measured

From `.kiro/evidence.md`, built on 2026-11-27:

| Measure                     | Visits   | Budget   |
| --------------------------- | -------- | -------- |
| First load JavaScript, gzip | 100.8 KB | 200 KB   |
| Lazy chunks, gzip           | 58.0 KB  | none set |
| Precache total              | 511.1 KB | 1.5 MB   |

Sync core property tests: 14. The soak ran 18 property test files at 5000 runs each, and 27 of 27 tests passed.

## Status and roadmap

Done: local records, circles, QR and file and text sync, sealed packets, PWA, demo data, Lab, APK shell, and browser checks.

Not done: real patient data, encryption at rest, key rotation, accounts, a server, iOS support, translation, and native iOS.

Still to measure: cold start on a Redmi Note 10S, target under 3 seconds on a warm service worker, and QR scan rate from journey step J6.

## Troubleshooting

| Problem                                              | What to do                                                                                          |
| ---------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| The camera does not open.                            | Use Chrome on Android over `localhost` or HTTPS. With a cable, run `adb reverse tcp:5181 tcp:5181`. |
| Port 5181 is busy.                                   | Free the port. The dev server fails on purpose instead of switching.                                |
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
