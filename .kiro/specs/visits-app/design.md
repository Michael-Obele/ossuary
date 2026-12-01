# Design Document

## Overview

`apps/visits` is a thin app: routes, forms, derived rules, a demo generator, and Visits' collection definitions. Everything about sync lives in the kit.

#[[file:docs/data-model.md]]

#[[file:docs/ux.md]]

## Components and interfaces

| File | Job |
| --- | --- |
| `src/lib/collections.ts` | `patient`, `visit`, with Valibot schemas, `required` lists, `visit` immutable |
| `src/lib/rules.ts` | `ageMonths`, `ageLabel`, `muacBand`, `highTemp`, `isFollowUp` (pure, tested) |
| `src/lib/demo.ts` | `generateVisitsDemo(seed, now)`; lazy `import('@faker-js/faker/locale/en_NG')` and `yo_NG` |
| `src/lib/ossuary.ts` | The one `Ossuary` instance for the app (`dbName: 'ossuary-visits'`) |
| `src/lib/components/` | `PatientRow`, `PatientForm`, `VisitForm`, `SymptomToggle`, `MuacBadge`, `TempFlag`, `Empty`, `AppNav` |
| `src/lib/components/ui/` | shadcn-svelte components added by the CLI |
| `src/routes/` | `+layout.svelte` (nav, banner, status), `+page.svelte`, `patients/new`, `patients/[id]`, `visits/new`, `sync`, `circle`, `join`, `settings`, `about`, `lab` |

Forms are plain Svelte 5 forms validated with the same Valibot schemas as the collections. There is no server, so there are no form actions and no remote functions.

Navigation: a bottom bar under 768 px and a left rail from 768 px. Patient page on wide screens opens beside the list (master and detail).

## Data models

As in `docs/data-model.md`. Age is entered as years and months; the app stores `birthDate`. Symptoms are stored as one JSON array field.

## Error handling

Form errors sit under their fields. A failed write (rare) shows "Could not save. Nothing was changed. Try again." and keeps the form. A missing patient page shows "This patient is not on this device." with a link home.

## Testing strategy

Unit tests for `rules.ts` (including the WHO cut-offs 115 and 125 and the 6 to 59 month window), for the generator (determinism, schema validity, volume and mix), and for the contrast pairs. `svelte-check` for types. The two-device e2e test adds a patient on one context and reads it on the other.

## Correctness Properties

### Property 1: MUAC bands

*For any* MUAC value and age, the band is `severe` below 115, `moderate` from 115 to under 125, and `normal` from 125, only when the age is 6 to 59 months; otherwise there is no band.

**Validates: Requirements 2.2**

### Property 2: Demo determinism and validity

*For any* seed and reference date, `generateVisitsDemo` returns identical output on repeated calls, every record passes its schema, and no date is after the reference date.

**Validates: Requirements 3.2**

### Property 3: Visits are immutable

*For any* saved visit, a second write to any field other than `voided` is rejected, and voiding twice leaves one effective `voided` value.

**Validates: Requirements 2.6, 2.4**

### Property 4: Follow up filter

*For any* set of patients and visits, the Follow up list is exactly the patients whose most recent non-voided visit has `referred = true`.

**Validates: Requirements 1.3**

### Property 5: Search

*For any* list and query, every result contains the query in its name or village ignoring case and accents, and no matching patient is missing.

**Validates: Requirements 1.2**
