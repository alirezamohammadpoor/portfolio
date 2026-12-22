#!/bin/bash
# Usage: eval/rejudge.sh <dir with out/*.patch> <new output dir>
set -euo pipefail
SRC=$(cd "$(dirname "$0")/.." && pwd); IN=$(cd "$1" && pwd); mkdir "$2"; OUT=$(cd "$2" && pwd)
export CLAUDE_CODE_DISABLE_AUTO_MEMORY=1; unset CLAUDECODE CLAUDE_CODE_SESSION_ID CLAUDE_CODE_CHILD_SESSION 2>/dev/null || true
EMPTY=$(mktemp -d)
for pass in 1 2; do
  for id in $(printf '%s\n' k4 m7 p2 r9 t3 v6 w1 x8 z5 | sort -R); do
    ( cd "$EMPTY"
      { cat "$SRC/eval/judge.md"; echo; echo "=== TASK ==="; cat "$SRC/eval/task.md"; echo; echo "=== DIFF ==="; cat "$IN/$id.patch"; } |
      claude -p --model "${JUDGE:-claude-fable-5-2}" --setting-sources project --strict-mcp-config --disable-slash-commands --tools "" --output-format json > "$OUT/$id.judge$pass.json" ) &
    while [ "$(jobs -rp | wc -l)" -ge 3 ]; do sleep 1; done
  done
  wait
done
tar -czf "$OUT.tgz" -C "$(dirname "$OUT")" "$(basename "$OUT")"
echo "DONE $OUT.tgz"
