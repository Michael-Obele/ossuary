---
inclusion: fileMatch
fileMatchPattern: ["packages/core/**", "packages/transport/**", "tools/garage/**"]
---
# Sync engine invariants

Four rules. Breaking one breaks convergence, so every change to this code is checked against them.

1. **Applying is idempotent and order-free.** The same op set in any order, any number of times, gives the same state. Nothing in `Replica.apply` may depend on arrival order, on wall-clock time (other than the drift guard), or on whether an op was seen before.
2. **Only `Replica.apply` and `Replica.rebuild` write materialised fields.** Local writes build ops and call apply. UI code never touches the `fields` store.
3. **The wire is frozen.** `packages/core/src/wire.ts` holds every constant that appears on the wire. Changing one means bumping the protocol version and updating `docs/protocol.md` in the same change. A hook blocks edits to that file; to change it on purpose, create `.kiro/unfreeze`, log the reason in `.kiro/evidence.md`, make the change, and delete the file.
4. **External input never throws.** Packets, pasted text, files and scanned frames may be wrong, partial, hostile or from another circle. Return a typed error or a report. Never throw across a package boundary for bad input, never apply part of a bad packet.

Also: stamps compare by wall, counter, then device id as a string, and nothing else. Money is integer kobo. Text limits are UTF-8 bytes. `MAX_OP_BYTES` is 300.

When you change `packages/core`, run `bun test packages/core`. When the `garage` MCP server is available, also run the scenario "partition, edit both sides, duplicate, heal, assert converged" and record the result.
