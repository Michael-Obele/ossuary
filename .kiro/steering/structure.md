---
inclusion: always
---
# Structure

```
.kiro/        steering, hooks, agents, specs, settings, progress.md, evidence.md
docs/         protocol, architecture, data-model, ux, threat-model, kiro-write-up
packages/core        pure TS: clock, ops, replica, envelope, codec, pairing
packages/transport   pure TS: base45, base64url, QR frames, file container, SMS text
packages/kit         Svelte 5 library: store, IndexedDB adapter, screens, scanner, Lab
apps/visits          SvelteKit app, port 5181
apps/tally           SvelteKit app, port 5182
apps/landing         SvelteKit page, prerendered, port 5183, no packages/ imports
tools/garage         MCP server
powers/ossuary-garage  Kiro power
scripts  e2e
```

- Library source is imported directly (no build step). Packages use relative imports inside themselves and package names between each other.
- File names are kebab-case; Svelte components are PascalCase; runes modules end in `.svelte.ts`.
- Tests sit next to the package in `test/` and end in `.test.ts`. Property tests are named by property number.
- A change that touches the wire or a record shape updates the matching file in `docs/` in the same change.
- Nothing under `plan/` is edited or imported. It is gitignored.
