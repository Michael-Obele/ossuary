
# Architecture

Copied to the repo as `docs/architecture.md` in M0. Wire details are in [protocol.md](./protocol.md); the record shapes are in [data-model.md](./data-model.md).

## 1. Repo layout

```
ossuary/
  AGENTS.md  LICENSE (MIT)  README.md  package.json  bun.lock
  eslint.config.js  prettier.config.js  tsconfig.json  .gitignore
  .kiro/        steering/ hooks/ agents/ specs/ settings/mcp.json progress.md evidence.md
  docs/         protocol.md architecture.md data-model.md threat-model.md kiro-write-up.md
  packages/
    core/       pure TypeScript: clock, ops, replica, envelope, codec, pairing
    transport/  pure TypeScript: base45, base64url, QR frames, file container, SMS text
    kit/        Svelte 5 library: Ossuary store, IndexedDB adapter, screens, scanner, lab
  apps/
    visits/     SvelteKit static PWA, port 5181
    tally/      SvelteKit static PWA, port 5182
  tools/garage/ MCP server (tmcp, stdio)
  powers/ossuary-garage/   Kiro power: plugin.json, mcp.json, skills/
  scripts/      verify.ts soak.ts make-icons.ts
  e2e/          Playwright test with two browser contexts
```

- The two folders `apps/visits` and `apps/tally` are the "2 separate repo folders" the rules require. Nothing else in the repo is an app.
- `plan/` (the copied planning folder) is gitignored. `.kiro/` and `docs/` are committed.

## 2. Packages and what each exports

Package names: `@ossuary/core`, `@ossuary/transport`, `@ossuary/kit`, `@ossuary/garage`. All `private: true`, version `0.1.0`, `type: module`. Library packages put their TypeScript source in `exports` (`"."` points at `./src/index.ts`; `@ossuary/kit` also has a `svelte` condition). No build step for libraries; Vite and Bun read the source.

### `@ossuary/core` (no DOM, no framework; runs in Bun and browsers)

| Module | Public surface | Behaviour |
| --- | --- | --- |
| `wire.ts` | constants | magic, version, kinds, `MAX_OP_BYTES` 300, `MAX_DRIFT_MS` 24h, ID alphabet, budgets. **Frozen**: a hook blocks edits. |
| `ids.ts` | `newRecordKey`, `newDeviceId`, `newBundleId` | random ids from the alphabet; use `crypto.getRandomValues`. |
| `hlc.ts` | `Clock` class, `compareStamp` | tick, receive, drift guard, persisted state. Takes an injectable `now()`. |
| `ops.ts` | `Op`, `Vv` types, `opId`, `opSize`, `validateOpShape` | |
| `store.ts` | `StoragePort` interface, `MemoryStore` | see section 3. |
| `replica.ts` | `Replica` class | `write`, `writeRecord`, `remove`, `restore`, `apply`, `versionVector`, `opsSince`, `records`, `digest`, `rebuild`. All async. |
| `schema.ts` | `defineCollections` | Valibot schemas per field, `immutable` flag, `maxBytes` helper. Unknown fields are kept and ignored; invalid known values are rejected. |
| `codec.ts` | `encodeBody`, `decodeBody`, `chunkOps` | JSON tuples, optional deflate-raw, greedy chunking. |
| `envelope.ts` | `seal`, `open`, typed errors | AES-256-GCM through WebCrypto. |
| `packets.ts` | `makeRequest`, `makeResponse`, `readPacket` | glue: replica to sealed chunks and back. |
| `circle.ts` | `createCircle`, `parsePairingLink`, `pairingLink` | pairing payload (protocol section 7). |

`Replica.apply(ops)` returns a report: counts of `applied`, `duplicate`, `rejected` by reason (`clock-drift`, `schema`, `malformed`), and the devices whose clocks were rejected. It never throws on bad input.

### `@ossuary/transport` (pure; no camera, no DOM)

| Module | Surface |
| --- | --- |
| `base45.ts` | `encodeBase45`, `decodeBase45` (RFC 9285, throws on bad input) |
| `base64url.ts` | `encodeB64u`, `decodeB64u` (no padding) |
| `profiles.ts` | `PROFILES` (table in protocol section 6), `profileFor(name)` |
| `qr.ts` | `frameText(envelope)`, `parseFrameText(text)`, `renderQr(text, ecc)` returning the module matrix and version through `uqr`, `QrLoop` iterator over chunks |
| `file.ts` | `packFile(envelopes)`, `unpackFile(bytes)`, `fileName(...)` |
| `sms.ts` | `smsText(envelope)`, `parseSmsText(pasted)`, `smsLink(number, text)`, `smsParts(text)` |

### `@ossuary/kit` (Svelte 5; browser)

| Module | Surface |
| --- | --- |
| `idb-store.ts` | `IdbStore` implementing `StoragePort` over `svelte-idb`. |
| `ossuary.svelte.ts` | `Ossuary` class (runes): holds circle, replica, device name, status; `init(dbName, collections)`, `create(name)`, `join(link)`, `leave()`, `live(collection)` returns a reactive record list. |
| `components/` | `PairScreen`, `JoinHandler`, `SyncScreen`, `QrLoop`, `QrScanner`, `FileExchange`, `TextExchange`, `SyncSummary`, `DeviceList`, `StatusBadge`, `DemoBanner`, `NetworkWeather`. Plain Tailwind classes against theme tokens; no shadcn imports (D12). |
| `scanner.ts` | camera wrapper: uses `BarcodeDetector` when present, else lazy `import('barcode-detector/ponyfill')`. Rear camera by default, toggle for front. |
| `demo.ts` | `makeSeeded(seed)` helper shared by app demo generators. |

### `@ossuary/garage` (tools/garage)

An MCP server over stdio. Depends only on `@ossuary/core` and `@ossuary/transport`. See [spec garage-and-lab](./kiro/specs/garage-and-lab/requirements.md).

## 3. Storage

`StoragePort` is the only thing `core` knows about persistence. It is async.

| Method | Purpose |
| --- | --- |
| `addOp(op)` returns boolean | store by key `dev:seq`; `false` if it already existed |
| `getOp`, `opsForDevice(dev, fromSeq)`, `devices()` | read the log |
| `getField(c,k,f)`, `putField(c,k,f,entry)`, `fieldsOf(c)` | read and write materialised winners; `entry` is `{stamp, value}` |
| `getMeta(key)`, `putMeta(key, value)` | clock state, device seq counter, circle, contiguous VV cache |
| `clearAll()` | leave circle |

Write order inside `Replica.apply`: `addOp` first, then merge into fields. If the page dies between the two, `rebuild()` replays the log into fields. `rebuild()` runs at start whenever `meta.dirty` is set before a write and cleared after it.

`IdbStore` uses svelte-idb stores: `ops` (key path `id`), `fields` (key path `id`, index `byCollection`), `meta` (key path `key`). Database name is `ossuary-visits` or `ossuary-tally`. svelte-idb has no transactions and no bulk writes; the log-first, idempotent order above is why that is fine. Live queries reload on every store write, so the UI uses `fields.liveAll()` and filters in `$derived`. Demo scale is hundreds of fields, not millions.

If svelte-idb blocks the build for more than 30 minutes, write `IdbStore` directly on raw IndexedDB inside the same file, keep the interface, record the issue in `docs/svelte-idb-notes.md`, and say so in the final report.

## 4. Data flow

```mermaid
flowchart LR
  UI[Svelte screens] -->|write| R[Replica]
  R -->|addOp, putField| S[(StoragePort / IdbStore)]
  S -->|live query| UI
  R -->|opsSince VV| P[packets: chunk + seal]
  P --> T{transport}
  T -->|QR frames| Q[camera]
  T -->|.ossuary file| F[share / import]
  T -->|SMS text| M[Messages app / paste]
  Q --> O[open + apply]
  F --> O
  M --> O
  O --> R
```

## 5. Apps

Each app is a SvelteKit 3 project with `adapter-static`, SPA mode, and a PWA service worker.

- `src/routes/+layout.ts`: `export const ssr = false; export const prerender = false;` The adapter option `fallback: 'index.html'` serves every route offline.
- `vite.config.ts` holds the adapter, `tailwindcss()`, and `SvelteKitPWA({...})`. **There is no `svelte.config.js` in SvelteKit 3.**
- Imports use `#lib` and `#lib/*` (package.json `imports`), not `$lib`.
- `tsconfig.json` extends `$app/tsconfig`; TypeScript is `^6.0.3` as `sv` writes it.
- `layout.css` has `@import 'tailwindcss';`, `@source "../../../../packages/kit/src";` (path relative to the CSS file), the token block, and `@theme inline` mappings.
- shadcn-svelte components live in `src/lib/components/ui` of each app, added with the CLI (D18).
- `static/_redirects` holds `/*  /index.html  200` for Netlify.
- Each app writes its own collections definition in `src/lib/collections.ts` and passes it to `Ossuary.init`.

### Routes (both apps share the last five)

| Visits | Tally | Shared |
| --- | --- | --- |
| `/` patients | `/` today | `/sync` |
| `/patients/new` | `/customers` | `/circle` |
| `/patients/[id]` | `/customers/[id]` | `/join` |
| `/visits/new` | `/entries/new` | `/settings` |
| | | `/about`, `/lab` |

Shared routes are thin: each renders a kit component with app props.

## 6. Tooling

| Concern | Choice |
| --- | --- |
| Tests | `bun test` for packages, tools, scripts. fast-check for properties. |
| Types | `svelte-check` in apps; `tsc --noEmit` in packages and tools. |
| Format and lint | Prettier (with `prettier-plugin-svelte` and `prettier-plugin-tailwindcss`) and ESLint (flat config from `sv add`). **Not Vite+** (D6). |
| E2E | `@playwright/test` with Chromium already cached on this machine. |
| One command | `bun run verify` runs `scripts/verify.ts`, which spawns lint, check, test, build for both apps in order and prints a table. |

