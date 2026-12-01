# M6 fix B: NetworkWeather strip position and packet tiles

Date: 2026-11-27. Worker: kirocrew-worker, item it_d1b8af43. Budget: 60 minutes from 11:47 WAT; the second round took about 15 minutes.
Scope: req 4.1 and 4.3 from `.kiro/specs/garage-and-lab/requirements.md`, blockers 2 and 3 in `.kiro/reports/m6-21-12-review.md`.
Ruling from the conductor: add a `reordered` counter to `SimStats` in `packages/core/src/sim.ts`, and draw the swap. Do not touch `packages/core/src/wire.ts` or any other core file.
Not edited: tasks.md, evidence.md, progress.md, tools/garage. No commit, no push.

## Status

- Req 4.1 (strip between the panels): done. Accepted by the conductor.
- Req 4.3 (fade, double, swap): done. Fade (lost tile), double (two copied tiles) and swap (swapped tile) are all drawn.
- Req 4.6 (reduced motion): the `{#if !reduced}` guard is unchanged, so tiles stay hidden. Not re-checked in a browser this round.

## Changes

1. `packages/core/src/sim.ts`
   - `SimStats` gets `reordered: number`, documented as chunks put ahead of at least one queued chunk.
   - The initial counts object gets `reordered: 0`.
   - In `enqueue`, after choosing the position: `if (at < q.length) this.counts.reordered++;`. A chunk that lands at the end of the queue is not a swap, so it is not counted.
   - Why: the kit had no way to see reorders (req 4.3, blocker 2).
2. `packages/core/test/sim-reordered.test.ts` (new)
   - One test: no reorder setting gives `reordered` 0 over 20 sends. Reorder at 100 gives some reorders, and fewer than `sent`.
3. `packages/kit/src/network-weather.ts`
   - `Tile` kind gains `'swapped'`.
   - `tilesFor` reads `after.reordered - before.reordered` as swap tiles, one tile each.
   - Moving tiles are now `max(0, sent - lost - copied - swapped)`. A reorder can hit a duplicate copy, and copies are not in `sent`, so the plain count could otherwise go negative.
4. `packages/kit/src/components/NetworkWeather.svelte`
   - `TILE_CLASS.swapped` is `border-border bg-foreground -translate-y-1.5`. The tile sits higher than its neighbours, so it reads as a move.
   - `ZERO` stats object gets `reordered: 0`.
5. `packages/kit/test/network-weather.test.ts`
   - Stats helper gets `reordered: 0`.
   - New test: a reordered chunk gives one swap tile and the other chunks stay moving.
   - New test: a reordered copy does not push the moving count below zero (3 tiles, 0 moving).

## Why the swap is rare in the demo

The cluster drains a queue after each exchange. A chunk can only be reordered when another chunk is already waiting. That happens for a duplicate copy, or for a response made of several chunks. With duplicates at 0, a run shows no swaps. The browser check used duplicates at 60 to show them.

## Commands

| Command | Exit | Result |
| --- | --- | --- |
| `bun test packages/core/test/sim-reordered.test.ts packages/core/test/sim-property-04-counters.test.ts` | 0 | 2 pass, 0 fail (Property 4 counters still hold) |
| `bun test packages/kit` | 0 | 123 pass, 0 fail, 708 expect calls |
| `bun test packages/core` | 0 | 84 pass, 0 fail, 27 files, 32304 expect calls |
| `bun test tools` | 0 | 4 pass, 0 fail, 1959 expect calls (garage tools read SimStats) |
| `cd packages/kit && bunx svelte-check --tsconfig ./tsconfig.json` | 0 | 0 errors, 0 warnings |
| `cd apps/visits && bunx svelte-check --tsconfig ./tsconfig.json` | 0 | 0 errors, 0 warnings |
| svelte-autofixer on `NetworkWeather.svelte` (version 5), run after the template change | n/a | `{"issues":[],"suggestions":[]}` |
| Playwright on /lab (apps/visits, port 5181): reorder 100, duplicates 60, Run | 0 | Swap tiles rendered during the run (a MutationObserver count of 9 renders, so an approximate sign, not an exact tile count). Status "Both devices agree". |
| Playwright on /lab: reorder 100, duplicates 0, Run | 0 | No swap tiles, as expected from the queue behaviour above. Status "Both devices agree". |

The dev server on port 5181 was stopped after each browser check, and the port was confirmed closed (`curl` returned 000).

## Browser checks (earlier round, still valid)

- Wide (1280 px): panel, strip, panel in one row. Strip x 840 to 888 between panel A (508 to 828) and panel B (900 to 1220).
- Narrow (420 px): stacked panel, strip, panel.
- Drop 40 run: both devices show check code `4f53cd`.
- Screenshots: `/home/node/Documents/GitHub/ossuary/.kiro/reports/m6-fix-b-lab-wide.png`, `/home/node/Documents/GitHub/ossuary/.kiro/reports/m6-fix-b-lab-narrow.png`, and the swap run `/home/node/Documents/GitHub/ossuary/.kiro/reports/m6-fix-b-lab-swap.png`.

## Not checked

- Reduced motion in a browser.
- `bun run verify`, and the Tally app.
- Whether a reorder of a copy (which the counter includes) looks right on screen. It is covered by the unit test only.

Risk: the counter is a new field on a public `SimStats` type. Any other code that builds a `SimStats` literal must add `reordered`. The typecheck passed in kit and visits, and `packages/core` tests pass. `bun test tools` passed (exit 0). `tools/garage` was not run through svelte-check, since it has no Svelte files.
