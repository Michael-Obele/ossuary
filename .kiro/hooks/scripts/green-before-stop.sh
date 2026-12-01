#!/usr/bin/env bash
# Stop hook. While the fast verify fails, tell the agent to keep going. Three tries, then let go.
[ -f scripts/verify.ts ] || exit 0
count_file=/tmp/ossuary-stop-count
n=$(cat "$count_file" 2>/dev/null || echo 0)
out=$(timeout 540 bun scripts/verify.ts --fast 2>&1)
code=$?
if [ "$code" -eq 0 ]; then rm -f "$count_file"; exit 0; fi
n=$((n + 1))
if [ "$n" -ge 3 ]; then
  rm -f "$count_file"
  echo "- verify still failing at stop after 3 tries, $(date -Is)" >> .kiro/evidence.md
  exit 0
fi
echo "$n" > "$count_file"
msg="Verification failed (try $n of 3). Fix these failures, then finish. Last output: $(printf '%s' "$out" | tail -40)"
bun -e 'console.log(JSON.stringify({decision:"block",reason:process.argv[1]}))' "$msg"
exit 0
