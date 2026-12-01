# M4 fix: two-column master and detail layout (requirement 21.5)

## The change

- New `apps/visits/src/lib/components/PatientList.svelte`. It holds the list that used to sit in `routes/+page.svelte`: heading, Add patient button, search, Follow up filter, rows, and the empty, loading and error states. The heading is an `h1` on `/` and an `h2` on other routes, so each screen has one `h1`.
- `apps/visits/src/routes/+layout.svelte` now has a grid from 768 px (`md`): a 16 rem master column with the list, and a detail column with the page. The master column is `sticky` and scrolls on its own.
  - On `/`, phones show the list alone. Wide screens show the list and a one-line hint in the detail column.
  - On other routes, phones show the detail alone. Wide screens show the list on the left and the page on the right.
  - The bottom bar of four items and the 44 px touch targets are unchanged.
  - Demo banner, status badge and the loading and storage-error messages keep their old behavior.
- `apps/visits/src/routes/+page.svelte` now holds only the hint for wide screens (`hidden md:block`). The list moved out.
- Every route still exists: `/`, `/patients/new`, `/patients/[id]`, `/visits/new`, `/sync`, `/circle`, `/join`, `/settings`, `/about`, `/lab`.

## Commands and exit codes

Run from `/home/node/Documents/GitHub/ossuary` unless noted.

| Command | Exit | Result |
| --- | --- | --- |
| `bun test apps/visits` (before edits) | 0 | 21 pass, 0 fail |
| `bunx svelte-check --tsconfig ./tsconfig.json` in `apps/visits` (before edits) | 0 | 0 errors, 0 warnings |
| `bunx prettier --write` on the 3 changed files, in `apps/visits` | 0 | one file reformatted |
| `bunx prettier --check` on the 3 changed files | 0 | all match |
| `bunx eslint` on the 3 changed files | 0 | no output |
| `bunx svelte-check --tsconfig ./tsconfig.json` in `apps/visits` (after edits) | 0 | 0 errors, 0 warnings. The exit code shown is from `tail`, but the output line reads 0 and 0. |
| `bun test apps/visits` (after edits) | 0 | 21 pass, 0 fail, 5260 expect calls |
| `bun run --filter visits build` | 0 | adapter-static wrote `build` |
| svelte-autofixer on `PatientList.svelte` | n/a | 0 issues. 1 suggestion, see below. |
| svelte-autofixer on `+layout.svelte` | n/a | 0 issues, 0 suggestions |

Also: the first Prettier and ESLint run in this step was blocked by a batch guard. It did not run. The same commands ran again in the next step and passed.

## Deviations and open points

- No browser check was run. The 768 px layout, the touch sizes, and the detail column width at 768 px (about 320 px) are not seen on screen. The 16 rem master column is a guess to fit that width.
- The list is not highlighted when a patient is open. The task did not ask for it, so it was not built.
- The autofixer suggestion on `PatientList.svelte` is about `void load.run(loadAll)` in `$effect`. It is the same pattern the old list page used, so it is kept as it was.
- The layout still wraps the list in a page-wide `Loading…` state, so the list appears only after the store is ready.
- `.kiro/specs/ossuary-full-build/tasks.md`, `evidence.md` and `progress.md` were not touched. Nothing was committed, pushed or deployed. No dev server was started or stopped.
- Not checked: keyboard order in the two columns, screen reader output, dark mode by eye, and the phone layout after the change.
