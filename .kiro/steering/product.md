---
inclusion: always
---
# Product

Ossuary is a lean local-first app skeleton for places where the internet comes and goes. Devices share their records by encrypted packets carried over an animated QR code, a file, or SMS text. No server, no account.

It proves it is a skeleton with two separate apps built on the same packages:

- **Visits**: a community health worker's visit log (demo data only; not a medical device).
- **Tally**: a market trader's ledger, money in integer kobo.

The entry is for Kiroween 2026, category Skeleton Crew. Judges score Potential Impact, Technological Implementation, Design, Innovation and Presentation, 20% each. The apps must feel complete: every screen has loading, empty and error states, plain copy, and accessible controls. The full screen list and finish rules are in `docs/ux.md`.

Delivery, which shapes what counts as done:

- Web is the reference build. A static PWA, one Netlify site per app, no server.
- Android ships as a thin Capacitor shell around the same build, distributed as an APK. The web layer is the same code, so a screen that breaks on web is broken here too.
- Desktop is planned as a Tauri shell and is not built yet. Do not write as if it exists.

Non-goals: iOS, accounts, key rotation, at-rest encryption, i18n, fountain codes, a server of any kind.
