# Hamkhooneh: instructions for Claude Code

Read these before any work in this repo:

1. `PLAN.md`: goal, scenarios, what we want and don't want, the Definition of Done (D1 to D9).
2. `docs/loop.md`: the build loop. Follow it every session.
3. `docs/pages.md`: the page guide.
4. `docs/research.md`: sources and open research.
5. `docs/skills.md`: which installed skill to use at each step of the loop.

Rules:

- Work toward the Definition of Done. Every status report shows the D1 to D9 table with numbers.
- Never say "not there yet" without naming the failing lines, their causes, and the next change, already started.
- Anything on the don't-want list needs evidence and a `PLAN.md` PR before it's built.
- No fake data in the product.
- Ship every step with `mindsuit tool ship` (issue, PR, review, rebase merge). Author `CipherDriftX <aryan.haghighinew@gmail.com>`.
- Headless Claude runs go through `mindsuit run`.
- The app is in English and Turkish. Every new string gets both.
