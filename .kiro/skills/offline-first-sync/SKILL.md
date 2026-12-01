---
name: offline-first-sync
description: How to reason about merge, idempotence and the byte budget when changing or testing an offline-first sync engine, and how to drive the garage MCP server.
---

# Offline-first sync

## When to use

You are changing code that merges data between devices that may be offline, or testing that it still converges.

## Rules of thumb

1. Merge must be commutative, associative and idempotent. If the order or the number of deliveries can change the result, it is a bug.
2. Prefer append-only records for events. Use per-field last-writer-wins only for small profile fields, and accept that a concurrent edit loses.
3. Order with a hybrid logical clock and break ties with a device id so no two stamps are equal.
4. Every packet fits a byte budget. Cut bundles into chunks that are each valid on their own.
5. External input never throws. Return a typed error and apply nothing from a bad packet.

## Testing with the garage MCP server

The server has three tools. Read its `instructions` first.

1. `cluster` with `action: create` makes N replicas with demo records.
2. `chaos` with `action: partition`, `drop`, `duplicate`, `reorder` or `set` changes the simulated network.
3. `sync` with `action: exchange`, `settle`, `digest` or `assert_converged` moves packets and checks the result.

A standard scenario: create 3 replicas; partition one; write on both sides; set duplicate 30 and drop 30; heal; settle; assert_converged. Record the digest and the result.
