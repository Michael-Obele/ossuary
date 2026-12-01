# Requirements Document

## Introduction

Visits is a SvelteKit static PWA in `apps/visits` (port 5181) built on the Ossuary packages. A community health worker records patients and visits offline and hands them to a supervisor's device. All data in the demo is fake and the app says so. Record shapes and derived rules are in `docs/data-model.md`; screens, states, tokens and the accessibility floor are in `docs/ux.md`.

## Requirements

### Requirement 1: Patients

**User Story:** As a health worker, I want to find a patient fast and add a new one in a minute.

#### Acceptance Criteria

1. THE home screen SHALL list patients, newest activity first, each row showing name, age label, village, and the date of the last visit or "No visits yet".
2. WHEN the user types in the search box, THE list SHALL filter by name or village as they type, ignoring case and accents.
3. THE home screen SHALL offer a "Follow up" filter that shows only patients whose latest non-voided visit is referred.
4. WHEN the list is empty, THE screen SHALL show "No patients yet. Add the first one." with the buttons "Add patient" and "Load demo data".
5. WHEN the user saves the add-patient form with a valid name, sex, age and village, THE app SHALL create the patient and open its page; WHEN a field is invalid, THE form SHALL show a message tied to that field and keep what was typed.
6. WHEN another device changes a patient field the user is viewing, THE page SHALL show "Updated on another device" beside it.

### Requirement 2: Visits

**User Story:** As a health worker, I want to record a visit's measurements and see at once if something needs attention.

#### Acceptance Criteria

1. THE new-visit form SHALL take weight (kg), temperature (°C), symptoms (the eight in the data model, as large toggles), notes (160 byte limit with a live counter), and "Refer this patient".
2. WHERE the patient is 6 to 59 months old, THE form SHALL also take MUAC in mm and show the band live: under 115 "Severe", 115 to under 125 "Moderate", 125 and above "Normal", each with a word and an icon, not colour alone.
3. WHEN the temperature is 38.0 or higher, THE form and the visit row SHALL show "High temperature".
4. THE patient page SHALL list visits newest first and offer "Void this visit" with a confirmation; a voided visit stays in the list greyed with "Voided".
5. WHEN the visit is saved, THE app SHALL return to the patient page with a confirmation message that is announced to screen readers.
6. THE visit SHALL be immutable after saving: there is no edit control for any field except voiding.

### Requirement 3: Demo mode

**User Story:** As a judge or a tester, I want realistic data in one tap.

#### Acceptance Criteria

1. WHEN "Load demo data" is chosen, THE app SHALL generate 24 patients and 60 visits from the seeded Nigerian-locale generator, write them as real ops, and show the demo banner.
2. THE generator SHALL be deterministic for a given seed and reference date and SHALL produce only schema-valid records.
3. WHEN "Remove demo data" is chosen, THE app SHALL delete only records it created as demo data.
4. WHILE demo mode is on or no real data exists, THE app SHALL show "Demo data only. Not for real patients." on every screen.

### Requirement 4: Circle and sync

**User Story:** As a health worker, I want to hand the day's records to my supervisor.

#### Acceptance Criteria

1. THE app SHALL render the kit's `/circle`, `/join` and `/sync` screens with Visits' collections.
2. WHEN the user opens `/sync` with no circle, THE app SHALL explain in one sentence and link to `/circle`.
3. THE bottom navigation SHALL show Patients, Sync, Circle, Settings, and the Sync item SHALL carry the status badge.

### Requirement 5: Settings, About, Lab

**User Story:** As a user, I want to know what the app does with my data.

#### Acceptance Criteria

1. THE Settings screen SHALL set the device name and the SMS number, load or remove demo data, and show install help.
2. THE About screen SHALL state what is stored, what is encrypted and what is not, that nothing leaves the device except what the user sends, that the app is a skeleton demo and not a medical device, the licence, the build id, the persistent-storage result, the incomplete-record count, and "Built on Ossuary".
3. THE `/lab` route SHALL render the kit's `NetworkWeather` with Visits' collections and demo generator.

### Requirement 6: Finish

**User Story:** As a judge, I want an app that looks and behaves like a real product.

#### Acceptance Criteria

1. EVERY screen SHALL have loading, empty and error states as specified in `docs/ux.md` section 3.
2. THE app SHALL meet the accessibility floor in `docs/ux.md` section 6 and the contrast test SHALL pass for light and dark tokens.
3. THE app SHALL be installable, load offline after the first visit, and keep its first-load JavaScript within the budget in `docs/ux.md` section 7.
