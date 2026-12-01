#!/usr/bin/env bash
# PreToolUse guard. Event JSON arrives on stdin. Exit 2 blocks the tool call.
input=$(cat)
target="packages/core/src/wire.ts"
[ -f "$target" ] || exit 0
[ -f .kiro/unfreeze ] && exit 0
if printf '%s' "$input" | grep -q "$target"; then
  echo "Blocked: $target holds the frozen wire constants (see .kiro/steering/invariants.md rule 3). To change it on purpose: bump the protocol version, update docs/protocol.md, run 'touch .kiro/unfreeze', log the reason in .kiro/evidence.md, edit, then delete .kiro/unfreeze." >&2
  echo "- blocked edit to wire.ts at $(date -Is)" >> .kiro/evidence.md
  exit 2
fi
exit 0
