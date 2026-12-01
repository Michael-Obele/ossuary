# threat-model.md trim

File: `docs/threat-model.md`

## Section list
- `# Threat model` (only heading)
- One introduction paragraph (names the four limits)
- One table, 8 rows

## Prettier
- `bunx prettier --write docs/threat-model.md`: exit 0
- `bunx prettier --check docs/threat-model.md`: exit 0
- Em/en dash search: none found

## Row comparison with plan/protocol.md section 8
All 8 rows match the plan word for word. Compared by reading and by a diff after collapsing spaces. The only difference is the separator row, where Prettier pads the dashes. No row differs in content.

Removed from the old file: the "Keys cannot be rotated" row, the rewritten wording of the phone, forge and pairing rows, and the "four remaining limits" section.

## Gap in the plan
Section 8 has no separate rows for two of the four limits.
- Key rotation sits inside the lost-phone row ("Key rotation is not supported; make a new circle.").
- The photographed pairing code is the row "Photographed pairing QR | Not handled. Face to face only."

The plan does not say a photographed code lets someone join a Circle. That is stated in section 7 of the plan ("Anyone who photographs the pairing QR can join"), not section 8. I kept the plan rows as they are and named all four limits in the introduction paragraph only.
