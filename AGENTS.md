# Agent instructions for Ossuary

Ossuary is a local-first app skeleton that syncs encrypted deltas between devices over QR codes, files or SMS text, with no server. Two apps (`apps/visits`, `apps/tally`) are built on it for the Kiroween 2026 hackathon (Skeleton Crew). A third folder, `apps/landing`, is the one door for both: a prerendered page that links to the two web apps and the Android downloads. It is not part of the skeleton and imports nothing from `packages/`.

## Read first

- `docs/protocol.md` is the wire contract. `docs/architecture.md` is the layout. `docs/data-model.md` has the record shapes. `docs/ux.md` has the screens and finish rules.
- `.kiro/steering/` has the rules Kiro loads. `.kiro/specs/` has the tasks. `.kiro/progress.md` says where the build is.

## Commands

| Task | Command |
| --- | --- |
| Install | `bun install` |
| Test packages and tools | `bun test packages tools scripts` |
| Fast check (lint, types, tests) | `bun scripts/verify.ts --fast` |
| Full check (adds app builds and e2e) | `bun run verify` |
| Run Visits / Tally / Landing | `bun run dev:visits` (5181) / `bun run dev:tally` (5182) / `bun run dev:landing` (5183) |
| Browser test of two devices | `bun run e2e` |

## Releases

GitHub Actions owns the release, using `googleapis/release-please`. It opens a release PR, and
merging that PR tags the version and creates a draft release. The release job then uploads the
artifacts and publishes the draft, once both APKs are attached.

- Every commit is a patch bump. A `!` in the commit type is a minor. Never a major, and never
  hand-set `1.0.0`, or the next `!` becomes a major.
- Write Conventional Commits. `feat:`, `fix:` and `deps:` trigger a release; `chore:` and `docs:`
  do not.
- Squash merge only.
- Set the signing secrets with `bun scripts/set-android-secrets.ts --dry-run`, then without the flag. Steps are in `HANDOFF.md` section 7.
- The Android APK is the release artifact. To set the signing secrets, copy `scripts/android-secrets.example.txt` to `android-secrets.txt`, fill it in, then run `bun scripts/set-android-secrets.ts --dry-run` and the same command without the flag. Back up the keystore and passwords outside the repo. The release job builds a signed release APK per app (`visits.apk`, `tally.apk`, plus a versioned copy `visits-<version>.apk`), and the landing page links to the stable names. The APK is not debuggable and backup is off. Signing needs four repository secrets: `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`. Without them the job signs with the debug key and warns. The web build stays a PWA for people who visit it.
- Config lives in `release-please-config.json` and `.release-please-manifest.json`. The version
  series starts at `0.0.0` in `version.txt`.
- `HANDOFF.md` section 7 has the workflow files and the steps that prove the bump rules.

## Rules

- SvelteKit 3: no `svelte.config.js`, use `#lib` not `$lib`, TypeScript stays `^6.0.3`. Static SPA, no server code.
- Bun, TypeScript, Svelte 5 runes, Tailwind 4, Valibot (not Zod), fast-check, Prettier and ESLint.
- Per-app shadcn-svelte in `apps/*/src/lib/components/ui`. Never run `shadcn-svelte init`.
- Wire constants live in `packages/core/src/wire.ts` and are frozen. Money is integer kobo. Text limits are UTF-8 bytes.
- External input never throws. Bad packets return typed errors.
- Demo data only. No real personal data anywhere.
- Plain words in docs and UI. No em dashes. Short comments that say why.
- Do not commit, push, or deploy unless the owner asks. Keep `.kiro/` out of `.gitignore`.
