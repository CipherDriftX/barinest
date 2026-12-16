# Which skill to use, and when

Date: 2026-12-16. These skills are installed in `~/.claude/skills`. This file says which one to use at each step of the build loop (`docs/loop.md`). Use a skill only where it moves a Definition of Done line. Superpowers skills cite each other as `superpowers:<name>`. Here they are installed under the bare name, so call `test-driven-development`, not `superpowers:test-driven-development`.

## Before the first line of UI

1. `impeccable`: run `~/.claude/skills/impeccable/scripts/impeccable context` from the repo root. Then run `impeccable init` to write `PRODUCT.md` from `PLAN.md` (the product facts only). Run `impeccable hooks on` once so design checks run while we build.
2. `ui-ux-pro-max`: get the design data. Run `python3 ~/.claude/skills/ui-ux-pro-max/scripts/search.py "student housing roommate marketplace trust mobile" --design-system -p Hamkhooneh`. Take its palette, type and UX rules as candidates, not as the answer.
3. `design-taste-frontend` (taste): anti-slop rules. No purple gradients, no stock hero, no fake numbers, no generic cards. The look must come from the product: real listings, rent in TL, area, ikamet answer and trust badges that name their check (D8).
4. Record the chosen direction in `DESIGN.md` with `impeccable`, after the first pages are built, not before.

## Each loop iteration

| Loop step | Skill | Why |
|---|---|---|
| Choose the change | `writing-plans` | Turn the change into small steps with a test for each |
| Build | `test-driven-development`, `ponytail`, `karpathy-guidelines` | Test first. Reuse SvelteKit, SQLite and the platform before writing new code. Make small, surgical edits |
| D1, D2, D4 scenario tests | `e2e-testing`, `browser-testing-with-devtools` | Browser tests for Sara, Ali, and Reza and Mina at 360 px on slow 4G |
| D3 speed | `performance-optimization` | Under 2 s first load on slow 4G, and a rich WhatsApp preview |
| D5 safety | `security-and-hardening` | Women-only rules and number hiding are enforced on the server, never only in the UI |
| D4 dead ends, accessibility | `accessibility-engineering` | Every empty state has a next action. Works with a screen reader |
| Schema changes | `database-migrations` | SQLite migrations, no data loss |
| Bugs | `systematic-debugging` | Find the root cause before fixing |
| Before shipping | `verification-before-completion`, `impeccable` critique and polish | Show evidence, not claims. Fix design defects before the PR |
| End of the stage | `impeccable-finish-reviewer` agent | Review the build against the design direction |

## Not for this stage

- `archify`: only when the code has an architecture worth mapping, for the README.
- `ppt-master`, `diagram-design`, and the video and marketing skills: not needed to reach D1 to D8. Marketing skills may help write the group posts at launch (Persian posts, open question 1 in `PLAN.md`).
