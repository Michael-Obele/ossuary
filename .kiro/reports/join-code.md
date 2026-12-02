# Typed join code (T5)

Commits (local, not pushed): `2c5279a feat(core): add typed join code`, `90953f7 docs: describe the typed join code`.

## What was built

- `packages/core/src/join-code.ts`: `joinCode(circle)` returns a string. `parseJoinCode(text)` and `readJoinInput(text)` return typed results and never throw. Constants sit in this file, with a top comment saying why they are not in `wire.ts`.
- `packages/core/src/join-warnings.ts`: `JOIN_CHANNEL_WARNINGS` (four channel texts from brief 5.3, plus the "do not send it by the same way you sync" rule).
- `packages/core/src/circle.ts`: the pairing byte layout moved into `packCircle` and `unpackCircle` so the link and the code share it. `LINK_TOKEN` is now exported. `parsePairingLink` behaves as before (its six tests pass).
- `docs/protocol.md`: new 7.1 (constants table, check rule, sample, reading rules, error rates), section 7 last bullet, section 8 row. `docs/threat-model.md`: row and intro sentence.
- `wire.ts` and `.kiro/wire.sha256`: `git diff` is empty. The `wire-freeze` step of verify passes.

## Check design

Two characters from the data alphabet (10 bits), weighted sum modulo the prime 1021. Weight of position i is `456^(i+1) mod 1021`. The sum also starts from the line number and the line count. No `* ~ $ = U`.

- Any single wrong character, and any swap of two different neighbours, are caught always. The swap case includes the data/check boundary (proved: the change is `(w + 32) * (c1 - v)`, never 0 modulo 1021) and swapping the two check characters. Tests run every position, every replacement character, in line mode and in one-long-line mode, and check the line number.
- Two wrong characters on one line, both in the 16 data characters: exact count, 46,002 of 118,087,680 = **0.0390%** (about 1 in 2,570).
- Two wrong characters anywhere on an 18 character line, through the real reader: 155 missed of 400,000 seeded trials = **0.039%**. A smaller seeded run inside the test: 12 of 30,000.
- A missing or extra line changes every line's sum, so it is caught, and the reader reports the line count as wrong.

## Real counterexamples fast-check found

1. First check design (weights 1 to 16, seed = line number): the fuzz "damaged real code never decodes to another circle" failed at run 953 with a circle whose key was `00 00 00 00 02 80 00...`. The edit was one inserted `6` and one removed character. On line 2, `0000-0500-...` became `00006-000-...`. Two neighbouring characters changed by +6 and -5, and `5*6 + 6*(-5) = 0`. The reader accepted a circle with a different key. With small plain weights, two typos cancel as ordinary integers, since the sum never reaches 1021. Fix: weights are powers of 456 (best base from trying all 1020; plain positions miss 0.36%, this one 0.039%).
2. Dropping the last line of a code can leave a valid shorter code (the name just gets shorter) when padding bits happen to be zero. Fix: the line count is part of every line's sum.

After the fixes, three runs with `FC_NUM_RUNS=2000` found no counterexample.

## Decisions to know

- `joinCode` returns a plain string, like `pairingLink`. The circle comes from our own code, so there is nothing to type. The readers return typed results.
- A first character that is a number other than 1 gives `UnsupportedVersion`. A first letter gives `NotACode`, because a letter cannot be told from a word. So a typo in the first character shows as "newer version" or "not a code", not as a line number.
- A pasted box is read whole when it starts with a number. Otherwise the reader finds a run of 18 character lines (plus one shorter last line) inside the text. A code pasted as one long line inside a sentence is not found.
- If a repeated last line is appended, the reader uses the first valid lines and ignores the repeat. It treats it as trailing text.
- `README.md` line 60 still says "Pair face to face." I did not touch it (outside the item).

## Test and check results (seen in this session)

- `bun test packages/core/test/join-code.test.ts`: 34 pass, 0 fail.
- `bun test packages/core`: 119 pass, 0 fail, exit 0.
- `bunx prettier --write` and `bunx eslint` on the touched files: no findings.
- `bun scripts/verify.ts --fast`: wire-freeze pass, format pass, types pass, unit tests pass, **lint fails** on `apps/landing` only (3 errors in `+layout.svelte` and `+page.svelte`, the third worker's area). No error in my files. The script exited with a failure step, so the fast check is not green overall.
- Not run: e2e, app builds, the garage MCP scenario.
