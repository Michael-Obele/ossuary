# M7 task 23.2: app icons (release-finish 1.2)

## Files added

| File | Bytes | Dimensions |
| --- | --- | --- |
| apps/visits/static/icon.svg | source | 512 x 512 viewBox |
| apps/visits/static/icon-192.png | 1761 | 192 x 192 |
| apps/visits/static/icon-512.png | 7951 | 512 x 512 |
| apps/visits/static/icon-maskable-192.png | 1761 | 192 x 192 |
| apps/visits/static/icon-maskable-512.png | 7951 | 512 x 512 |
| apps/tally/static/icon.svg | source | 512 x 512 viewBox |
| apps/tally/static/icon-192.png | 2474 | 192 x 192 |
| apps/tally/static/icon-512.png | 10592 | 512 x 512 |
| apps/tally/static/icon-maskable-192.png | 2474 | 192 x 192 |
| apps/tally/static/icon-maskable-512.png | 10592 | 512 x 512 |

## Design

- Visits: teal `#006768` (the `--primary` light token, oklch(0.46 0.09 195), converted to hex). White medical plus.
- Tally: amber `#915200` (the `--primary` light token, oklch(0.5 0.12 65), converted to hex; matches the manifest theme_color). White tally marks: four bars and a fifth bar across them.
- The mark sits inside the central 80 percent, so the maskable files keep it in the safe zone. The background is full bleed, so the maskable and any files are pixel-identical.
- No text in the artwork. No dashes.

## How the PNGs were made

Rendered with `sharp` 0.35.5 (already a root devDependency) from each app's `icon.svg`, by a throwaway script at /tmp/render-icons.ts. The script is not in the repo.

## Commands and exit codes

| Command | Exit |
| --- | --- |
| bun /tmp/render-icons.ts | 0 |
| bun run --filter visits build | 0 |
| bun run --filter tally build | 0 |

Manifest icon paths in build output (all present, all PNG with the right dimensions):
- visits: /icon-192.png, /icon-512.png, /icon-maskable-192.png, /icon-maskable-512.png
- tally: same four paths

## Not done

- scripts/make-icons.ts (spec 1.2) was not added. The brief limited file changes to the PNGs and one SVG per app.
- The spec's 180 px touch icon and favicon were not made. They were not in the brief.
- Nothing was committed or pushed. No servers were started.
- The maskable files are not a separate design. Both sets come from one artwork with a safe zone.

## Follow-up: scripts/make-icons.ts and the extra icons

Requirement 2.1 asks for a 180 px touch icon and a favicon, so both were added.

### New files

- scripts/make-icons.ts: renders six PNGs per app from `apps/<app>/static/icon.svg` with `sharp`, using Bun. It exists so the repo can regenerate the icons without a throwaway script.
- apps/visits/static/apple-touch-icon.png (180 x 180, 1565 bytes)
- apps/visits/static/favicon-32.png (32 x 32, 274 bytes)
- apps/tally/static/apple-touch-icon.png (180 x 180, 2701 bytes)
- apps/tally/static/favicon-32.png (32 x 32, 456 bytes)

Neither new icon is linked from `app.html` or the manifest yet. The brief kept those files out of scope, so wiring them is a separate change.

### Regeneration check

- `bun scripts/make-icons.ts` exit 0. It wrote all six PNGs for both apps.
- The four earlier PNGs per app are byte-identical to the files from before the rerun (`cmp` exit 0 for icon-192 and icon-512 in both apps). Maskable files match their "any" twins, as before.
- Dimensions confirmed with `file`: 192, 512, 180 and 32 px as specified.

### Build commands

| Command | Exit |
| --- | --- |
| bun scripts/make-icons.ts | 0 |
| bun run --filter visits build | 0 |
| bun run --filter tally build | 0 |

Nothing was committed or pushed. tasks.md, evidence.md, progress.md and the manifest were not edited.
