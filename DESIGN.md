# Design

Recorded from the shipped build on 2026-12-16 (iteration 1). Tokens live in `src/app.css`.

## Direction

A notice board you can trust. The listing reads like a well-set rent notice: the rent figure is the headline, the ikamet answer is its own block, and every check is a stamp that says what was checked and when. The look comes from the product's own materials, not from a template.

## Palette

- Ground `#edf1f2` (Bosphorus grey-blue), cards `#ffffff`, lines `#cdd6d9`.
- Ink `#121a1e`, secondary `#3c4a52`, meta `#52616a` (about 5.5:1 on the ground).
- One action colour, the ferry life-ring orange `#b8380f` (white text about 5.9:1). Nothing else is orange except "clash" dots in fit facts.
- Stamp green `#17663a` on `#e0f0e5`, only for real checks and the ikamet answer. Teal `#0b5560` marks women-only. Amber for warnings, red for refusals.
- Dark mode: harbour night `#0e1417` with orange `#ff7a45`.
- Never violet or lavender. Never a warm cream ground.

## Type

- Display: Schibsted Grotesk, self-hosted variable woff2 (47 KB latin, 21 KB latin-ext for Turkish), not preloaded, `font-display: swap`. Used for headings, rent figures and stamps.
- Body: the system UI font, for speed on slow 4G.
- Headline prices use proportional lining digits. Counters use tabular digits.

## Components

- One button pair: primary (orange, one per screen, in the thumb zone) and secondary (white with an outline). A text link for quiet actions.
- One card (radius 22), one choice tile (radius 14, the whole tile is the tap target), one stamp (radius 8, uppercase, icon first).
- Radius scale 8 / 14 / 22. Tap targets 44 px or more. Fields 48 px tall.
- Icons: Tabler outline at a 1.8 stroke, and the real WhatsApp mark. No emoji or glyphs as icons.

## Rules

- Phone first at 360 px. The main action sits in a sticky bar above the bottom nav.
- Pages opened from chat links (listing, login, request) ship no framework JS.
- No kickers, no nested boxes, no fade-in on scroll, no testimonials, no invented numbers.
- `impeccable detect` must return nothing on the rendered signed-out pages (home, listing, find, login, ikamet, safety: checked 2026-12-16). Signed-in pages are not covered by the detector yet; they were checked by eye from screenshots.
