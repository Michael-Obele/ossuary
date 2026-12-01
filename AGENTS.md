# Agent instructions for Ossuary

Ossuary is a local-first app skeleton that syncs encrypted deltas between devices over QR codes, files or SMS text, with no server. Two apps (`apps/visits`, `apps/tally`) are built on it for the Kiroween 2026 hackathon (Skeleton Crew).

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
| Run Visits / Tally | `bun run dev:visits` (5181) / `bun run dev:tally` (5182) |
| Browser test of two devices | `bun run e2e` |

## Rules

- SvelteKit 3: no `svelte.config.js`, use `#lib` not `$lib`, TypeScript stays `^6.0.3`. Static SPA, no server code.
- Bun, TypeScript, Svelte 5 runes, Tailwind 4, Valibot (not Zod), fast-check, Prettier and ESLint.
- Per-app shadcn-svelte in `apps/*/src/lib/components/ui`. Never run `shadcn-svelte init`.
- Wire constants live in `packages/core/src/wire.ts` and are frozen. Money is integer kobo. Text limits are UTF-8 bytes.
- External input never throws. Bad packets return typed errors.
- Demo data only. No real personal data anywhere.
- Plain words in docs and UI. No em dashes. Short comments that say why.
- Do not commit, push, or deploy unless the owner asks. Keep `.kiro/` out of `.gitignore`.
