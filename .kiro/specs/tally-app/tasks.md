# Implementation Plan

Agent: `ui-builder`. Milestone M5. Reuse the patterns from Visits; do not import from `apps/visits`.

- [ ] 1. Foundations
  - [x] 1.1 `collections.ts`, `money.ts`, `ledger.ts` with tests for the integer-money, owed, today-totals and sync-equality properties (use two `Replica`s on `MemoryStore` for Property 4).
    - **Property 1; Property 2; Property 3; Property 4**
    - **Validates: Requirements 1.2, 2.1, 3.2, 4.3, 6.3**
  - [x] 1.2 `ossuary.ts`, `+layout.ts` (`ssr = false`), layout with nav, banner, status badge, light and dark tokens from `docs/ux.md`; add the shadcn components from `milestones.md` M0 step 9.
    - _Requirements: 5.5, 6.2_
- [ ] 2. Entries
  - [x] 2.1 `AmountInput`, `TypeTabs`, `CustomerPicker` (search and inline add), `EntryForm`; large touch targets.
    - _Requirements: 1.1, 1.2, 1.3_
  - [x] 2.2 `entries/new` route; save, announce, return; overpayment confirmation.
    - _Requirements: 1.4, 3.5_
  - [x] 2.3 Void entry with confirmation and greyed styling.
    - _Requirements: 1.5_
- [ ] 3. Today and customers
  - [x] 3.1 Today screen: totals card, entries list, empty and loading states, thumb-zone add button.
    - _Requirements: 2.1, 2.2, 2.3, 2.4_
  - [x] 3.2 Customers list sorted by owed with search; customer page with history and Receive payment; paid-ahead wording.
    - _Requirements: 3.1, 3.3, 3.4_
- [ ] 4. Currency and demo
  - [x] 4.1 Currency setting stored in `_circle`; `formatMoney` tests.
    - _Requirements: 4.1, 4.2_
  - [x] 4.2 `demo.ts` generator and property test; load and remove demo data; banner.
    - **Property 5**
    - **Validates: Requirements 5.1**
- [ ] 5. Kit screens and finish
  - [x] 5.1 Mount `/sync`, `/circle`, `/join`, `/lab`; Settings; About with every statement in Requirement 5.4.
    - _Requirements: 5.2, 5.3, 5.4_
  - [x] 5.2 Contrast test for both token sets; keyboard and label pass; states check through the Playwright run.
    - _Requirements: 6.1, 6.2_
- [ ] 6. Gate
  - [x] 6.1 `bunx svelte-check`, Prettier, ESLint, `bun test apps/tally`, `bun run --filter tally build`; record bundle sizes in `.kiro/evidence.md`.
  - [x] 6.2 Progress file and suggested commit message.
