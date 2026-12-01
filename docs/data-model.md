
# Data model

Copied to the repo as `docs/data-model.md` in M0. Each app defines its collections in `src/lib/collections.ts` with Valibot schemas. Rules apply to every collection.

- **Text limits are in UTF-8 bytes**, not characters, so an op never passes `MAX_OP_BYTES` (300). Use the kit helper `maxBytes(n)` in schemas.
- **Immutable collections** (`visit`, `entry`) write every field once, at creation, with one stamp. They are never edited. The only later writes are `voided` (a boolean) and `$del`. A correction is a new record plus a void of the old one.
- **Editable collections** (`patient`, `customer`, `_device`, `_circle`) use per-field last-writer-wins. Two people editing the same field at once means one edit wins; the UI shows "Updated on another device" when a field changes under the user.
- **Incomplete records.** There are no transactions, so a crash part-way through `writeRecord` can leave a record missing a required field. Apps treat a record missing any required field as incomplete: hide it from lists and count it on the About screen ("1 incomplete record"). The next sync from the device that wrote it does not repair it; the user re-enters it. This is rare and is stated as a limit.
- Dates are strings: `YYYY-MM-DD` for dates, ISO 8601 UTC for instants. No `Date` objects in ops.
- Money is an integer in minor units (kobo). Never a float.

## Shared reserved collections

| Collection | Key | Fields |
| --- | --- | --- |
| `_device` | deviceId | `name` (text, 24 bytes), `joinedAt` (number, ms) |
| `_circle` | `main` | `name` (text, 24 bytes), `currency` (text, ISO code; Tally only) |

## Visits

| Collection | Field | Type and rule |
| --- | --- | --- |
| `patient` | `name` | text, 1 to 60 chars, 100 bytes max |
| | `sex` | `f` or `m` |
| | `birthDate` | `YYYY-MM-DD`, not in the future. The form asks age in years and months and stores today minus that. |
| | `village` | text, 1 to 40 chars |
| | `phone` | optional, `^[+0-9 ]{7,16}$` |
| `visit` (immutable) | `patientId` | record key of a patient |
| | `at` | ISO instant, not more than 1 day in the future |
| | `weightKg` | number 0.5 to 200, one decimal |
| | `tempC` | number 30 to 43, one decimal |
| | `muacMm` | optional integer 60 to 250 |
| | `symptoms` | array of ids from: `fever`, `cough`, `diarrhoea`, `vomiting`, `rash`, `pain`, `fast_breathing`, `not_feeding` |
| | `notes` | text, 160 bytes max |
| | `referred` | boolean |
| | `voided` | boolean, written later, last writer wins |

### Visits derived rules (functions in the app, unit tested)

- `ageMonths(birthDate, at)` and a label such as "2 y 3 m" or "8 m".
- **MUAC band** for children 6 to 59 months only: under 115 mm is severe, 115 to under 125 mm is moderate, 125 mm and above is normal. These cut-offs are in the WHO guideline on wasting (2023) and the FANTA anthropometry guide, read 2026-11-22. For anyone outside 6 to 59 months the field is hidden and no band is shown.
- **High temperature**: `tempC >= 38.0` shows a flag labelled "High temperature". It is a demo threshold, not a diagnosis.
- Referred visits show a "Referred" chip and appear in a "Follow up" filter on the home screen.
- Every screen of Visits carries the line "Demo data only. Not for real patients." until the user turns demo mode off in Settings, and Settings says in plain words that the app is a skeleton demo and not a medical device.

## Tally

| Collection | Field | Type and rule |
| --- | --- | --- |
| `customer` | `name` | text, 1 to 60 chars, 100 bytes max |
| | `phone` | optional, same pattern as above |
| | `note` | optional text, 80 bytes max |
| `entry` (immutable) | `type` | `sale_cash`, `sale_credit`, `payment`, `expense` |
| | `amountKobo` | integer 1 to 99,999,999,999 |
| | `customerId` | required for `sale_credit` and `payment`; absent for the others |
| | `item` | text, 60 bytes max (what was sold or bought) |
| | `at` | ISO instant |
| | `voided` | boolean, written later |

### Tally derived rules

- `owed(customer) = sum(sale_credit) - sum(payment)` over entries that are not voided. It is never stored. A negative value is shown as "Customer has paid ahead".
- Today totals (local day): `cashIn = sale_cash + payment`, `creditGiven = sale_credit`, `expenses`, `net = cashIn - expenses`. Credit sales do not count as cash.
- `formatMoney(kobo, currency)` uses `Intl.NumberFormat('en-NG', { style: 'currency', currency })`. Default currency `NGN`. Settings offer `NGN`, `GHS`, `KES`, `ZAR`, `USD`, `EUR`. The `_circle.currency` field syncs, so every device agrees.
- A payment larger than the customer owes is allowed and the UI confirms it.

## Demo data

Use `@faker-js/faker` (10.6.0). Import the Nigerian locales on demand, never at app start:

- `const { faker } = await import('@faker-js/faker/locale/en_NG')` and the same for `yo_NG`. Use `yo_NG` for about a third of the people so names are not all one language.
- Seed with `faker.seed(seed)` and `faker.setDefaultRefDate(now)` so output is the same for the same seed and date.
- Exports: `generateVisitsDemo(seed, now)` and `generateTallyDemo(seed, now)` in each app's `src/lib/demo.ts`. Each returns plain arrays of records already valid against the schemas. Writing them into the replica goes through the normal `writeRecord` path so ops are real.

| App | Volume | Shape |
| --- | --- | --- |
| Visits | 24 patients (6 are under 5 years), 60 visits over the last 14 days | about 15% high temperature, about 8% moderate MUAC, 4% severe MUAC, 20% referred; some patients have 3 or more visits |
| Tally | 12 customers, 90 entries over the last 14 days | about 55% cash sales, 25% credit sales, 12% payments, 8% expenses; amounts from ₦200 to ₦45,000; three customers owe more than ₦10,000 |

Properties the generators must satisfy (tested): same seed gives identical output; every record passes its schema; no timestamp is in the future; no `owed` figure is NaN.

If the lazy faker chunk for each app is larger than 400 KB after minification, replace it with a small hand-written list of 40 first names, 40 surnames and 20 villages and keep the same function signatures. Record the size in `.kiro/evidence.md`.

Demo mode: a "Load demo data" button in Settings (and the `/lab` route) writes demo records and sets `meta.demo = true`, which turns on the banner. "Remove demo data" voids or deletes only records created by the demo (their keys are remembered in `meta.demoKeys`).

