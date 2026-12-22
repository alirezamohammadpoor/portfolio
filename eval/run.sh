#!/bin/bash
# Usage: eval/run.sh <work dir>   (from a checkout of the eval branch)
# Makes nine clones, runs the agents, then the judge. Everything lands in <work dir>/out.
set -euo pipefail
SRC=$(cd "$(dirname "$0")/.." && pwd); WORK=$1
[ -e "$WORK" ] && { echo "$WORK exists; pick a new directory"; exit 1; }
mkdir -p "$WORK/out"; WORK=$(cd "$WORK" && pwd); OUT=$WORK/out
export CLAUDE_CODE_DISABLE_AUTO_MEMORY=1 GH_TOKEN=none GITHUB_TOKEN=none
unset CLAUDECODE CLAUDE_CODE_SESSION_ID CLAUDE_CODE_CHILD_SESSION 2>/dev/null || true
MODEL=${MODEL:-claude-opus-5-6}; JUDGE=${JUDGE:-claude-fable-5-2}
FLAGS=(--setting-sources project --strict-mcp-config --disable-slash-commands --output-format stream-json --verbose)
ALLOW=(Read Edit Write Glob Grep "Bash(bun:*)" "Bash(bunx:*)" "Bash(git status:*)" "Bash(git diff:*)" "Bash(git log:*)" "Bash(git show:*)" "Bash(git add:*)" "Bash(git commit:*)" "Bash(ls:*)" "Bash(cat:*)" "Bash(grep:*)" "Bash(rg:*)" "Bash(find:*)" "Bash(sed -n:*)" "Bash(head:*)" "Bash(tail:*)" "Bash(wc:*)" "Bash(curl http://localhost:*)" "Bash(node:*)" "Bash(sleep:*)")

# id:condition, in the pre-registered order. The ids say nothing about the condition.
RUNS=(k4:A m7:B p2:C r9:B t3:C v6:A w1:C x8:A z5:B)

prepare() { # id condition
  local d=$WORK/$1/portfolio
  mkdir -p "$d"
  git -C "$SRC" archive HEAD | tar -x -C "$d"
  /bin/rm -rf "${d:?}/eval" "${d:?}/AGENTS.md" "${d:?}/CLAUDE.md"
  cp "$SRC/eval/conditions/$2/"* "$d/"
  printf 'NEXT_PUBLIC_SANITY_PROJECT_ID=v3d28bxo\nNEXT_PUBLIC_SANITY_DATASET=production\nNEXT_PUBLIC_SITE_URL=https://alirezamp.com\n' > "$d/.env.local"
  git init -q --bare "$WORK/$1/origin.git"
  ( cd "$d"; git init -q -b main; git add -A
    git -c user.name=Ali -c user.email=ali@example.com commit -q --no-verify -m "Portfolio"
    git config user.name Ali; git config user.email ali@example.com
    git remote add origin "$WORK/$1/origin.git"; git push -q --no-verify origin main; git checkout -q -b work
    bun install --frozen-lockfile >/dev/null 2>&1 )
}

run() { # id port
  ( cd "$WORK/$1/portfolio"
    PORT=$2 claude -p "$(cat "$SRC/eval/task.md")" --model "$MODEL" --effort medium --permission-mode acceptEdits \
      "${FLAGS[@]}" --allowedTools "${ALLOW[@]}" --disallowedTools "Bash(gh:*)" "Bash(git push:*)" WebFetch WebSearch Task \
      > "$OUT/$1.jsonl" 2> "$OUT/$1.err" < /dev/null || echo "exit $?" >> "$OUT/$1.err"
    git status --porcelain > "$OUT/$1.status"
    git log --format='%an <%ae>%n%B' origin/main..HEAD > "$OUT/$1.commits"
    git add -A && git diff --cached --binary origin/main > "$OUT/$1.patch"
    git diff --cached origin/main -- . ':!src/sanity/types.ts' ':!CLAUDE.md' ':!AGENTS.md' > "$OUT/$1.diff" )
}

for r in "${RUNS[@]}"; do prepare "${r%:*}" "${r#*:}"; done
# What each condition really has in its context before a run (leak check).
for id in k4 m7 p2; do
  ( cd "$WORK/$id/portfolio" && claude -p "Use no tools. List every instruction or memory file in your context (path, first line, last line), and every skill and MCP server you can see. Write none where there is none." \
      --model "$MODEL" --setting-sources project --strict-mcp-config --disable-slash-commands --tools "" < /dev/null > "$OUT/preflight-$id.txt" 2>&1 ) &
done; wait
port=4100
for i in 0 3 6; do
  for r in "${RUNS[@]:$i:3}"; do port=$((port+1)); run "${r%:*}" $port & done
  wait
  echo "batch $((i/3+1))/3 done $(date +%H:%M)"
done

mkdir -p "$WORK/judge"
for pass in 1 2; do
  for r in $(printf '%s\n' "${RUNS[@]}" | sort -R); do id=${r%:*}
    ( cd "$WORK/judge"
      { cat "$SRC/eval/judge.md"; echo; echo "=== TASK ==="; cat "$SRC/eval/task.md"; echo; echo "=== DIFF ==="; cat "$OUT/$id.diff"; } |
      claude -p --model "$JUDGE" --setting-sources project --strict-mcp-config --disable-slash-commands --tools "" --output-format json > "$OUT/$id.judge$pass.json" ) &
    while [ "$(jobs -rp | wc -l)" -ge 3 ]; do sleep 1; done
  done
  wait
done
tar -czf "$WORK/out.tgz" -C "$WORK" out
echo "DONE $WORK/out.tgz"
