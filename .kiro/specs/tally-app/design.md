# Design Document

## Overview

`apps/tally` mirrors the structure of `apps/visits` (same kit, same shell, same states) with a different domain. Build it second and reuse patterns, not files; the two folders stay independent so they count as two applications.

#### Shared reading

#[[file:docs/data-model.md]]

#[[file:docs/ux.md]]

## Components and interfaces

| File | Job |
| --- | --- |
| `src/lib/collections.ts` | `customer`, `entry` (immutable), `_circle.currency` |
| `src/lib/money.ts` | `toKobo(text)`, `formatMoney(kobo, currency)`, integer-only sums |
| `src/lib/ledger.ts` | `owed(customerId, entries)`, `todayTotals(entries, dayStart, dayEnd)`, `isCounted(entry)` (pure, tested) |
| `src/lib/demo.ts` | `generateTallyDemo(seed, now)`; lazy faker `en_NG` and `yo_NG` |
| `src/lib/ossuary.ts` | The one `Ossuary` instance (`dbName: 'ossuary-tally'`) |
| `src/lib/components/` | `EntryRow`, `EntryForm`, `TypeTabs`, `AmountInput`, `CustomerPicker`, `TotalsCard`, `Empty`, `AppNav` |
| `src/routes/` | `+layout.svelte`, `+page.svelte` (today), `customers`, `customers/[id]`, `entries/new`, `sync`, `circle`, `join`, `settings`, `about`, `lab` |

The amount input keeps text state and converts with `toKobo`; it never parses to a float for storage. The day boundary uses the device's local time zone.

## Data models

As in `docs/data-model.md`. `customerId` is absent on cash sales and expenses, required on credit sales and payments.

## Error handling

Same rules as Visits: field errors under fields; a failed write says nothing changed; a missing customer shows "This customer is not on this device."

## Testing strategy

Properties for the ledger arithmetic and the generator, example tests for `formatMoney` (including `en-NG` output and a currency switch), the contrast pairs, and the e2e two-device test that compares owed amounts.

## Correctness Properties

### Property 1: Integer money

*For any* decimal text with at most two places, `toKobo` returns an integer equal to the value times 100 without floating-point error; *for any* list of integer amounts the sum equals the exact integer sum.

**Validates: Requirements 1.2, 4.3**

### Property 2: Owed is derived

*For any* list of entries, `owed(c)` equals the sum of credit sales minus the sum of payments for `c` over non-voided entries; voiding an entry changes the result by exactly its amount; the result does not depend on entry order.

**Validates: Requirements 3.2, 2.4**

### Property 3: Today totals

*For any* entries, `net = cashIn - expenses`, `cashIn = cashSales + payments`, credit sales are excluded from `net`, and entries outside the local day are excluded.

**Validates: Requirements 2.1, 2.4**

### Property 4: Sync equality

*For any* entries written on two replicas and exchanged completely, the owed amount for every customer is equal on both.

**Validates: Requirements 6.3**

### Property 5: Demo determinism and validity

*For any* seed and reference date, `generateTallyDemo` returns identical output on repeated calls; every record passes its schema; payments and credit sales always name an existing customer; no amount is zero.

**Validates: Requirements 5.1**
