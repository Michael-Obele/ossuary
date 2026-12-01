# Requirements Document

## Introduction

Tally is a SvelteKit static PWA in `apps/tally` (port 5182) built on the same Ossuary packages as Visits. A market trader records every sale, credit and payment, sees who owes what, and hands the books to a second phone. Money is integer kobo. Record shapes and derived rules are in `docs/data-model.md`; screens and finish rules are in `docs/ux.md`.

## Requirements

### Requirement 1: Entries

**User Story:** As a trader, I want to record money in two taps, even in a busy market.

#### Acceptance Criteria

1. THE new-entry screen SHALL offer four types as a large segmented control: Cash sale, Credit sale, Payment received, Expense.
2. THE amount field SHALL be a large numeric input in naira with a live formatted preview; it SHALL reject zero, negatives and more than two decimals, and SHALL store integer kobo.
3. WHEN the type is Credit sale or Payment received, THE screen SHALL require a customer chosen from a searchable list with "Add new customer" inline.
4. WHEN the user saves, THE app SHALL return to the screen it came from and announce "Saved: <type> <amount>".
5. THE entry SHALL be immutable after saving; the only later action is "Void entry" with a confirmation, and a voided entry stays visible greyed with "Voided".

### Requirement 2: Today

**User Story:** As a trader, I want to know how today went at a glance.

#### Acceptance Criteria

1. THE home screen SHALL show, for the device's local day, Cash in, Credit given, Expenses and Net, with Net equal to cash in minus expenses, and a list of today's entries newest first.
2. WHEN there are no entries today, THE screen SHALL show "Nothing recorded today." with "Add an entry" and, if there is no data at all, "Load demo data".
3. THE home screen SHALL offer a "Add entry" button in the thumb zone on phones.
4. Voided entries SHALL NOT count in any total.

### Requirement 3: Customers

**User Story:** As a trader, I want to see who owes me and how much.

#### Acceptance Criteria

1. THE customers screen SHALL list customers sorted by amount owed, largest first, each with name and owed amount, and a search box.
2. THE owed amount SHALL equal credit sales minus payments over non-voided entries, computed on read and never stored.
3. WHEN the owed amount is negative, THE screen SHALL show "Paid ahead" with the absolute amount.
4. THE customer page SHALL show the balance, the history, and a "Receive payment" button that opens the entry form with the customer chosen.
5. WHEN a payment is larger than the amount owed, THE form SHALL ask for confirmation before saving.

### Requirement 4: Currency and formatting

**User Story:** As a trader outside Nigeria, I want my own currency.

#### Acceptance Criteria

1. THE app SHALL default to NGN and offer NGN, GHS, KES, ZAR, USD and EUR in Settings.
2. THE currency SHALL be stored in the `_circle` record so every device in the circle agrees.
3. THE `formatMoney` function SHALL format integer minor units with `Intl.NumberFormat` using the `en-NG` locale and the chosen currency, and SHALL never use floating-point arithmetic for sums.

### Requirement 5: Demo mode, circle, sync, settings, about, lab

**User Story:** As a user, I want the same dependable sync and honesty as Visits.

#### Acceptance Criteria

1. WHEN "Load demo data" is chosen, THE app SHALL generate 12 customers and 90 entries over the last 14 days from the seeded Nigerian-locale generator and show the demo banner; "Remove demo data" SHALL delete only what the demo created.
2. THE app SHALL render the kit's `/circle`, `/join`, `/sync` and `/lab` screens with Tally's collections.
3. THE Settings screen SHALL set the device name, the SMS number, the currency, demo data and install help.
4. THE About screen SHALL state what is stored, what is encrypted and what is not, that nothing leaves the device except what the user sends, the licence, the build id, the persistent-storage result, the incomplete-record count and "Built on Ossuary".
5. THE bottom navigation SHALL show Today, Customers, Sync, Settings; the Sync item carries the status badge.

### Requirement 6: Finish

**User Story:** As a judge, I want a ledger that feels finished.

#### Acceptance Criteria

1. EVERY screen SHALL have loading, empty and error states as in `docs/ux.md` section 3.
2. THE app SHALL meet the accessibility floor in `docs/ux.md` section 6, pass the contrast test for light and dark tokens, be installable, work offline, and meet the performance budget.
3. WHEN two devices sync, THE owed amount for every customer SHALL be identical on both to the kobo.
