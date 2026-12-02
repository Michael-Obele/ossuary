---
inclusion: fileMatch
fileMatchPattern: ["apps/**", "packages/kit/**"]
---
# SvelteKit 3 and Svelte 5 in this repo

These differ from what you may remember. They were checked against a scaffolded app on 2026-11-22.

- There is **no `svelte.config.js`**. The adapter and compiler options sit inside `sveltekit({...})` in `vite.config.ts`.
- Use `#lib` and `#lib/*` (package.json `imports`), never `$lib`.
- `tsconfig.json` extends `$app/tsconfig` and uses `types: ["$app/types"]`. TypeScript stays at `^6.0.3`. Never install TypeScript 7.
- Visits and Tally are **static single-page apps**: `adapter-static` with `fallback: 'index.html'`, `ssr = false`. No server code: no `+page.server.ts`, no `+server.ts`, no remote functions, no environment variables.
- **Exception: `apps/landing`.** It is prerendered (`export const prerender = true` in `+layout.ts`, `adapter-static` with no fallback), so the first paint has text and link previews work. It has no service worker, no manifest and no PWA plugin, and it imports nothing from `packages/`. The no-server-code rule still holds. Its port is 5183.
- Svelte 5 runes only (`$state`, `$derived`, `$effect`, `$props`). Events are `onclick`, not `on:click`. Shared reactive code lives in `.svelte.ts` files.
- Tailwind v4: the CSS file is `src/routes/layout.css`; there is no `tailwind.config.js`. Theme tokens map through `@theme inline`. The kit's classes are found because each app's CSS has an `@source` line pointing at `packages/kit/src`.
- shadcn-svelte components live in each app's `src/lib/components/ui`. Add them with `bunx shadcn-svelte@1.8.1 add <name> -y -o --no-deps-install` after `bun install`. Never run `shadcn-svelte init` (it asks questions and hangs). `src/lib/utils.ts` is written by hand.
- `@ossuary/kit` components use plain Tailwind classes against the theme tokens (`bg-background`, `text-foreground`, `border-border`, `bg-primary`) and never import shadcn components.
- Check types with `bunx svelte-check --tsconfig ./tsconfig.json` in the app folder (the `check` script does this). Fix every warning that is not an upstream bug.
- Use the Svelte MCP tools (`svelte-autofixer`, docs) when available; run `svelte-autofixer` on any component with non-trivial runes.
