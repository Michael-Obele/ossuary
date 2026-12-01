# M5 Tally review (task 19.7)

Item it_69156148. Read-only review. Written 09:51 to about 10:15 WAT (budget 60 min).
Scope: `apps/tally` against `.kiro/specs/tally-app/requirements.md` and `design.md`, plus Requirement 15 of `.kiro/specs/ossuary-full-build/requirements.md`.
No source, test, tasks.md, evidence.md or progress.md was edited. No commit, push or deploy. No dev server. No build was run, because it writes `apps/tally/build`.

## What I re-ran here

- `bun test apps/tally` from the repo root: exit 0. 41 pass, 0 fail, 9424 expect calls, 9 files. Includes the 5 contrast tests.
- `bunx prettier --check` on `apps/tally/src/routes`, `src/lib/*.ts`, `src/lib/components/*.svelte` and `apps/tally/test`: all files formatted.
- A grep of `apps/tally/src` and `apps/tally/test` for em and en dashes: none.

Not re-run here: svelte-check, ESLint, the build, and the browser runs. Those rest on the 19.6 report only, and I marked them that way.

## Verdicts

Meaning: proven = a test I ran or code I read covers the rule. Partly = some of the rule is covered and a visible part was only read in code or reported in a browser run. Not proven = the rule is not met, or the code is missing.

### tally-app Requirements

| Req | What it asks | Proof (test or screen) | Verdict |
| --- | --- | --- | --- |
| 1.1 | Four types in a large segmented control | `src/lib/components/TypeTabs.svelte` (2 by 2 grid of toggle buttons, labels from `TYPE_LABELS`) | Partly. Shape is a grid, not a joined bar. Look not run. |
| 1.2 | Naira amount, live preview, reject zero, negatives and more than 2 decimals, store integer kobo | `test/money.test.ts` (Property 1, rejects list); `test/entry-form.test.ts` (Property 1, amount rule); `AmountInput.svelte` preview | Proven |
| 1.3 | Customer needed for credit sale and payment; searchable list; inline add | `test/entry-form.test.ts` (customer only for credit and payment); `CustomerPicker.svelte` (search, add name) | Partly. Search and inline add are code read only. |
| 1.4 | Save returns to origin and announces "Saved: type amount" | `test/entry-form.test.ts` (saved line text); `routes/entries/new/+page.svelte` (`back`, `announce`) | Partly. Return path and status line not run in a browser. |
| 1.5 | Immutable entry; void with confirm; voided stays greyed with "Voided" | `test/collections.test.ts` (immutable); `test/entry-void.test.ts` (void ok, rewrite refused); `EntryRow.svelte` | Partly. Data rules proven. Dialog and greyed look code read only. |
| 2.1 | Today: cash in, credit given, expenses, net; newest first | `test/ledger.test.ts` (Property 3); `test/views.test.ts` (newest first); `routes/+page.svelte` | Proven for the numbers and order. Screen display code read only. |
| 2.2 | Empty today: "Nothing recorded today.", "Add an entry", and "Load demo data" when there is no data at all | `routes/+page.svelte` lines 56 to 59 show only "Add an entry" | Not proven. The "no data at all" branch has no "Load demo data" button. `docs/ux.md` section 3 asks for it. |
| 2.3 | "Add entry" in the thumb zone on phones | `routes/+page.svelte` lines 76 to 80 (`md:hidden` fixed button) | Partly. Not seen at 375 px. |
| 2.4 | Voided entries never count | `test/ledger.test.ts` (Property 3, voided never counts); `test/ledger.test.ts` (Property 2, void changes owed by its amount) | Proven |
| 3.1 | Customers sorted by owed, name and owed, search | `test/views.test.ts` (sort, ties by name, search, void ignored); `routes/customers/+page.svelte` | Proven for logic. Screen code read only. |
| 3.2 | Owed computed on read, never stored | `test/ledger.test.ts` (Property 2); `collections.ts` has no owed field | Proven |
| 3.3 | Negative owed shows "Paid ahead" with absolute amount | `test/views.test.ts` (paid-ahead wording) | Proven |
| 3.4 | Customer page: balance, history, "Receive payment" opens form with customer chosen | `routes/customers/[id]/+page.svelte` (`payHref`); `EntryForm.svelte` (`presetCustomer`, `presetType`) | Partly. Code read and build only. Browser flow not run. |
| 3.5 | Payment above owed asks for confirmation | `test/entry-form.test.ts` (`isOverpayment`); `routes/entries/new/+page.svelte` dialog | Partly. Rule proven. Dialog not run. |
| 4.1 | Default NGN; NGN, GHS, KES, ZAR, USD, EUR in Settings | `collections.ts` (`CURRENCIES`); `data.ts` (`currencyOf` falls back to NGN); `routes/settings/+page.svelte` maps the same list | Proven |
| 4.2 | Currency stored in the `_circle` record | `circle-settings.ts` writes `_circle` under the fixed key `000000000000`. No test that a second device reads the same value. `docs/data-model.md` line 18 names the key `main`. | Partly. Write exists. Cross-device agreement not tested. Key differs from the doc. |
| 4.3 | `formatMoney` with `en-NG` and currency; no float sums | `test/money.test.ts` (en-NG, all six currencies, naira sign); `test/money.test.ts` (Property 1, exact integer sums) | Proven. `formatMoney` divides kobo by 100 for display only. Sums never pass through it. |
| 5.1 | Demo: 12 customers, 90 entries, last 14 days, seeded Nigerian-locale generator, banner, remove only demo data | `test/demo.test.ts` (shape, Property 5 x3); `src/lib/demo-state.svelte.ts` (remove deletes saved keys only) | Partly. Generator is a hand-written fallback, not faker `en_NG` and `yo_NG`. `docs/data-model.md` line 83 allows that fallback, but the yo_NG share is missing. Remove has no unit test; 19.6 browser run only. |
| 5.2 | Kit screens `/circle`, `/join`, `/sync`, `/lab` | `routes/circle`, `routes/join`, `routes/sync`, `routes/lab` import kit components | Proven by code. 19.6 reports HTTP 200 and headings (not re-run). |
| 5.3 | Settings sets device name, SMS number, currency, demo data and install help | `routes/settings/+page.svelte` line 53: device name is read only. SMS, currency and demo are present. Install help is text only. | Not proven. Device name cannot be set, and the install prompt button in `docs/ux.md` section 8 is missing. |
| 5.4 | About: stored, encrypted, not encrypted, nothing leaves, licence, build id, persistent storage, incomplete count, "Built on Ossuary" | `routes/about/+page.svelte` has every item | Proven for the items. The line "Works offline" is not true yet (see 6.2). |
| 5.5 | Nav: Today, Customers, Sync, Settings; Sync item carries the status badge | `lib/components/AppNav.svelte` (four items). Badge is inside the Sync item with class `hidden ... md:block`. | Partly. Items proven. On phones the Sync item shows no badge. The badge sits in the top header instead. |
| 6.1 | Every screen has loading, empty and error states (`docs/ux.md` section 3) | Loading via `Load` and `ListSkeleton`; empty and error on `/`, `/customers`, `/customers/[id]`, `/entries/new`; demo error in `DemoControls.svelte`. `/about` has no error state. `/lab` is a placeholder. | Partly. Code read. Browser check covered only empty states, plus customer detail at 375 px. |
| 6.2 | Accessibility floor, contrast test for both token sets, installable, works offline, performance budget | Contrast: `test/contrast.test.ts` (5 pass). Labels and `aria-describedby` in form components; `lang="en"` in `app.html`. Installable and offline: none. Budget: 19.6 reports 156.23 kB gzip JS for all chunks. | Not proven. No web manifest, no service worker, no icons in `apps/tally/static`. `@vite-pwa/sveltekit` is in `package.json` but not wired in `vite.config.ts`. Per-route budget and cold start not measured. |
| 6.3 | Two devices show the same owed amount to the kobo | `test/sync-equality.test.ts` (Property 4, two in-memory replicas, 100 runs) | Partly. Logic proven. The two-device browser test in `design.md` was not run. |

### ossuary-full-build Requirement 15

| Req | What it asks | Proof | Verdict |
| --- | --- | --- | --- |
| 15.1 | Implement every tally-app requirement | Depends on rows 5.3 and 6.2 above | Not proven |
| 15.2 | Every route: `/`, `/customers`, `/customers/[id]`, `/entries/new`, `/sync`, `/circle`, `/join`, `/settings`, `/about`, `/lab` | All ten route files exist under `apps/tally/src/routes` | Proven by file list. 19.6 reports HTTP 200 for nine of them, and opens `/customers/[id]` in its demo check. |
| 15.3 | Each screen in empty, error and filled states | Code has the states. Browser check covered empty states and customer detail at 375 px. | Partly |
| 15.4 | Demo load under 1 second | 19.6 reports 89 ms once in a browser run | Partly. Single reported run, not repeated here. |
| 15.5 | svelte-check, Prettier, ESLint, `bun test apps/tally`, build all pass | Tests and Prettier re-run here: pass. svelte-check, ESLint and build: 19.6 report only. | Partly |
| 15.6 | Bundle sizes in evidence.md, and suggested commit `feat(tally): entries, customers and balances` in progress.md | `grep` finds no Tally M5 entry in `.kiro/evidence.md` and no `feat(tally)` line in `.kiro/progress.md`. The sizes exist only in `.kiro/reports/m5-19-6.md`. | Not proven yet. Gate close step not done. |

## Browser gaps from the 19.6 report

- Real entry flow in a browser. Needed by 1.4, 1.5, 3.4 and 3.5. Not proven in a browser. Unit tests cover the rules only.
- Dark mode look. Not a stated requirement. Req 6.2 asks for the contrast test on both token sets, and that test passes. Not needed.
- Contrast in a browser. Not needed. The contrast test is the stated proof.
- 375 px check on filled routes other than customer detail. Needed by 2.3 and 6.1. Not proven.

The 19.5 report also lists a keyboard pass and Playwright states check as not run. Req 6.2 asks for the accessibility floor, so the keyboard pass is also a gap for that row.

## Money and text rules

- Integer kobo: `toKobo` returns integers, and `entry.amountKobo` is an integer schema with a maximum of 99,999,999,999 kobo. The demo amounts are integers times 100. No `parseFloat` or `toFixed` in `apps/tally/src`.
- Sums: `sumKobo` is plain number addition. Exact up to 2^53 kobo. The shortcut is commented in `money.ts`.
- Display: `formatMoney` divides kobo by 100 with `Intl.NumberFormat`. Display only.
- UTF-8 bytes: item text (60 bytes) and customer name (100 bytes) use `TextEncoder` or `maxBytes`. The name also has a 60 character limit counted in JavaScript string units, not in user characters. A name with emoji counts more than a reader would expect. Minor.
- `customer.note` has an 80 byte limit in the schema. The UI does not use it.

## Other findings

- `docs/data-model.md` names the `_circle` key `main`. The code uses `000000000000`. One of them must change.
- Visits has the same missing manifest and service worker. `.kiro/specs/ossuary-full-build/tasks.md` item 23 (M7) plans that work. The About line "Works offline" is ahead of the code.

## Summary of not-proven rows

- 2.2: the Today empty state has no "Load demo data" button when there is no data at all.
- 5.3: device name cannot be set in Settings. Install help has no prompt button.
- 6.2: the app is not installable and does not work offline. No manifest or service worker.
- 15.1: follows from 5.3 and 6.2.
- 15.6: no Tally bundle sizes in evidence.md and no commit message in progress.md.

Skipped: svelte-check, ESLint and the build re-run; all browser checks; the two-device browser test. Risk: the About page says "Works offline" while the app cannot load offline.
