---
inclusion: always
---
# Tech

- Bun 1.4.x workspaces. Packages `@ossuary/core`, `@ossuary/transport`, `@ossuary/kit`, `@ossuary/garage`; apps `visits` and `tally`.
- TypeScript `^6.0.3`, strict. Svelte 5 runes. SvelteKit 3 static SPA. Tailwind 4. shadcn-svelte per app. Valibot, never Zod. fast-check for properties. `bun test` for packages and tools. `svelte-check` for apps. Playwright for one e2e test.
- Prettier and ESLint (flat config from `sv add`). Not Vite+. Format with `bunx prettier --write` on the files you touched.
- Storage: `svelte-idb` through the `StoragePort` in `packages/core`. Crypto: WebCrypto (AES-256-GCM). QR: `uqr` to draw, `BarcodeDetector` or `barcode-detector/ponyfill` to read. Compression: `CompressionStream('deflate-raw')`.
- Demo data: `@faker-js/faker` locales `en_NG` and `yo_NG`, imported lazily.
- MCP server: `tmcp` with `@tmcp/adapter-valibot` and `@tmcp/transport-stdio`. Few tools, each with an `action` enum. Put the usage contract in the server's `instructions`.
- Scripts use Bun APIs (`Bun.spawn`, `Bun.file`). Do not chain `bun run a && b` on the command line; write one script or run commands one at a time.
- Ports: Visits 5181, Tally 5182, Landing 5183.
- Camera and WebCrypto need HTTPS or localhost. For a phone on USB use `adb reverse tcp:5181 tcp:5181`.
