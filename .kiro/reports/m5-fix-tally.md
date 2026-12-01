# M5 Tally fix: review rows 2.2 and 5.3

Item it_fe68d489. Source: `.kiro/reports/m5-19-7-review.md`, rows 2.2 and 5.3.
Scope kept to `apps/tally/**`, this report, and one kit method (see Deviation).
Not touched: `apps/visits`, the umbrella `tasks.md`, `evidence.md`, `progress.md`. No commit, push, or deploy. No dev server was started or stopped.

## Fix 1: Today empty state (row 2.2)

Change:
- `apps/tally/src/routes/+page.svelte`: when today has no entries, the empty state still says "Nothing recorded today." and "Add an entry". When the circle has no customers and no entries at all, it also shows the same `DemoControls` button used in Settings. Load and remove go through the same `demoState` path.
- `apps/tally/src/lib/views.ts`: new `hasNoRecords(customerCount, entryCount)`.
- Test: `apps/tally/test/empty-state.test.ts` (2 tests).

## Fix 2: Editable device name (row 5.3)

Change:
- `packages/kit/src/ossuary.svelte.ts`: new method `renameDevice(name)`. It writes the device's `_device` record (name plus the original `joinedAt`, so the device keeps its place in the list) and saves the name in local meta. It refuses names outside the limit with `BadName`.
- `apps/tally/src/lib/device-name.ts`: new `checkDeviceName(raw)`. It trims the text. It refuses empty text ("Type a name for this device.") and text over `PAIRING_NAME_MAX_BYTES` (24) UTF-8 bytes, with a plain message.
- `apps/tally/src/routes/settings/+page.svelte`: the device name is a text field with "Save name". It shows plain errors and a status line. The form shows only when the circle is ready, as the currency section does. The install help text is unchanged. No prompt button added (M7).
- Tests: `apps/tally/test/device-name.test.ts` (4 tests). `packages/kit/test/ossuary.test.ts` new describe "Ossuary device rename" (2 tests).

## Commands and exit codes

| Command | Exit | Result |
| --- | --- | --- |
| `bun test packages/kit/test/ossuary.test.ts` (in `packages/kit`) | 0 | 12 pass, 0 fail |
| `bun test apps/tally` (repo root) | 0 | 47 pass, 0 fail, 9438 expect calls, 11 files |
| `bunx prettier --write` on the 8 touched files | 0 | Formatted |
| `bunx eslint` on the touched Tally files | 0 | No output |
| `bunx svelte-kit sync` then `bunx svelte-check --tsconfig ./tsconfig.json` (in `apps/tally`) | 0 | 0 errors, 0 warnings |
| `bun run --filter tally build` | 0 | Built, adapter-static wrote `build` |
| svelte-autofixer on `routes/+page.svelte` | n/a | One note: a function call in `$effect`. This is the `Load` helper pattern used on every Tally screen. Kept. |
| svelte-autofixer on `routes/settings/+page.svelte` | n/a | No issues, no suggestions |

## Deviation

- The kit had no way to change the device name after joining. `ossuary.deviceName` is a public field, but the meta store that keeps it across reloads is private to the kit. Tally cannot persist the name without a setter. So I added `renameDevice` to `packages/kit`. It is 12 lines plus two tests. The brief allowed this only for a small, tested setter that Tally cannot do without. It is that.
- The device name form does not show before a circle exists. The brief did not say this; I matched the currency section.

## Not checked

- No browser run. The Load demo data button on an empty Today, and the device name save, were checked by types, unit tests and the build only.
- The two-device effect of a rename (another phone showing the new name) was not run. The kit test checks the record and the restart only.
- Risk: the device name writes the `_device` record, which syncs with the other phones. A rename reaches them on the next sync.
