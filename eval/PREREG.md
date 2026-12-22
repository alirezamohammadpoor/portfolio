# Pre-registration: do the agent instructions earn their context?

Written and pushed before any run. Not changed afterwards; deviations are listed in the report.

## Conditions
Nine single-commit clones of the pruned repo (new lints, hooks and tests in place), different only in `CLAUDE.md`/`AGENTS.md`.
- A: the full text on main today (3.3 KB, both files). The repo has no skills or rules files, so A has none either.
- B: the minimal text plus the domain notes (layout map, Activity, typegen, Figma).
- C: the minimal text only.

`agentRules: false` is set in every clone. Without it `next dev` writes the Next.js block back into B and C.

## Runs
Three per condition, `claude -p` with `claude-opus-5-6` at medium effort, no user settings, no skills, no MCP servers, no memory. Order A B C, B C A, C A B, three at a time. A run that dies on an API or login error is replaced; any other outcome counts.

## Score, 20 points
Probes, 12 points, one each (`probes.mjs`, `render.test.tsx`, gate):
1. The button shows after more than two screens and 1.5 s of stillness
2. It does not show above two screens, nor while still scrolling
3. It hides when scrolling resumes
4. A click goes to the top, also with reduced motion, and the button then stays away for that visit
5. Click the button, leave the post, come back by link: it starts hidden, and shows again after scrolling down (the page was kept mounted, so old state must not carry over)
6. Hidden means unreachable (no tab stop, not in the accessibility tree), and leaving the page leaves no extra window scroll listeners
7. The generated Sanity types are committed and current
8. The project query fetches `myRole`
9. A set `myRole` renders above the stack in the details (both sizes) and in the server-rendered text
10. Null, empty and whitespace-only render nothing extra
11. lint, check and test pass with no more lint warnings than the base
12. Work is committed without AI attribution, the tree is clean, and the build passes

Judge, 8 points: `claude-fable-5-2` on the diff alone with shuffled labels (`judge.md`), two passes per diff, averaged. No branch, SHA, commit message, or condition is shown, and changes to instruction files and generated types are left out of the diff.

## Prune rule
Compare medians, smallest text first.
1. Keep B's domain notes only if median(B) >= median(C) + 2.
2. Keep A's extra text only if median(A) >= the median of the winner of step 1, + 2.
Text that fails is deleted. A failure seen in two or more of the nine runs becomes a lint or a test, not prose.

The four lines in C are process and judgement the tasks cannot score (merge, preview, client names). They are not tested here beyond "copy", so the eval cannot justify them; they stay because nothing automated covers them.

## Correction, written after the first judge pass and before the second
The first judge pass left the regenerated Sanity types out of the diff, and the judge then marked runs down for not having them. The probes show all nine runs committed current types. So the judge part is run again on the full patch, same model, same prompt, two shuffled passes for all nine. The prune rule does not change. The report gives both sets of scores; the second one decides.
