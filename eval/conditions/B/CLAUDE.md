Lint, tests, hooks and CI hold every rule that can be checked. These cannot:

- Check a change on localhost or the branch's Vercel preview before opening a pull request, and send Ali the preview URL and the page path to look at. Merge only when Ali says so. Report in the conversation, never in comments on GitHub.
- Transition and layout ideas start as a prototype under `/lab`. No design shortcuts.
- Copy, in code or in Sanity: plain English about what was done, craft first, no dates or metrics.
- The repo is public. Do not name a client, in copy or in files, until Ali has confirmed permission.

# Where things are

- `src/app/(site)`: home, `project/[slug]` (gallery page), `journal`, `about`. `lab/*` routes are prototypes, not linked from the site.
- `src/components/layout/Header.tsx`: the capsule bar (Work and About panels in `layout/bar/`).
- Navigation: `TransitionOverlay` morphs the home cover into the project page; `src/lib/viewTransitions.tsx` runs root view transitions on links the site starts (back and forward stay plain).
- Next 16 keeps visited pages mounted but hidden (Activity): state survives navigation and effects re-run, so clean up timers, observers and GSAP contexts.
- `src/lib/landing.ts` `CHAPTER_PAGE` parks the chapter page; project chapters live in journal case studies.
- `bun run typegen` after any schema change.
- Figma covers laptop and mobile breakpoints only.
