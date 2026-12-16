# Loop log

Format: see `docs/loop.md` section 5. Newest entry at the bottom.

## 2026-12-16 iteration 0 (plan only)

No code yet, so D1 to D8 can't be measured. D9 (10 real listings, 5 matches) is 0 of 10 and 0 of 5.

Changed: plan v2, research, page guide, this loop (PRs #4, #6, #8, and this one).
Learned: ikamet rules differ by office; team-up (everyone on the lease) may solve ikamet best; YÖK's August 2026 transfer decision means more Iranian students this year.
Next: start the no-code Google Form test with 3 or 4 group admins, and begin the core build (P0, P2, P4, P8, P9, P10, P17).

## 2026-12-16 iteration 1 (core build)

Measured by `npx playwright test` against the production build (`node build`) on a fresh, empty database, on a 360 px phone with DevTools Slow 4G (150 ms RTT, 1.6 Mbps down, 750 kbps up, 4x CPU). Human times are **estimates** from a Keystroke-Level Model: 1 s per tap, 0.4 s per typed character, 1.35 s per decision, 8 s to read a WhatsApp code, 10 s to pick photos. Only real users settle them.

| D | Pass line | Now | Status |
|---|---|---|---|
| D1 | 6 taps, 90 s | 5 taps; 4.4 s machine on slow 4G + about 26 s human (estimate) | green (estimate) |
| D2 | 2 min | 19 taps, 38 typed characters; 4.9 s machine + about 64 s human (estimate) | green (estimate) |
| D3 | under 2 s on slow 4G, rich preview | FCP 488 ms, LCP 1,320 ms, load 1,902 ms; og:title "Room in Kadıköy · 11,000 TL", JPEG og:image; a WhatsApp-UA fetch adds no view | green (local server; recheck on real hosting) |
| D4 | no dead ends | empty home, empty Find (alerts, ready seeker post, near misses), missing listing, missing match, empty inbox, ikamet guide: each has a next action | green (pages tested: 6) |
| D5 | no number before accept, report in 2 taps, women-only on the server | men refused in the UI and on a forged POST; no phone in listing or sent-requests HTML before accept; wa.me for both after; report in 2 taps without signing in; 8 unit tests on the server rules | green |
| D6 | 100% of rooms answer ikamet, filter works | DB CHECK constraint plus a required field; filter hides "no ikamet" rooms | green |
| D7 | 100% EN + TR, checked by a native Turkish speaker | 479 strings, every key in both languages with the same placeholders (unit test) | **red: native speaker check not done** |
| D8 | zero fake records, every badge names its check | no seed data (tests assert an empty DB at start), proof line hidden under 5 real rooms a week, badges say what was checked and when, preview bots not counted as views | green |
| D9 | 10 real listings, 5 real matches in 2 weeks | 0 of 10, 0 of 5: not launched | **red: needs hosting, the WhatsApp account and the group admins** |

Gave-up points found:
- Sara, slow phone: a number typed before the page's JS loaded was wiped by hydration. Fixed: login and the request sheet are plain HTML forms.
- Sara, slow 4G: the listing page's LCP was 2.3 s. Fixed: no framework JS on the listing page and no font preload (now 1.32 s).
- Anyone: the report button failed (SvelteKit refuses a default action next to a named one). Fixed.

Changed: PRs #18, #20, #22, #24, #26, #28.
Cut: nothing. Deferred with reasons: Telegram alerts (linking a chat needs the bot account), Persian group posts (open question 1), removing photos in edit, alert sends moved to a queue (fine at this scale).
Learned: impeccable flagged the warm cream ground as the reflexive AI surface. The palette is now a Bosphorus grey-blue ground with the ferry life-ring orange as the only action colour.
Next: launch blockers only Aryan can clear. (1) Hosting with a persistent disk: SQLite can't live on Cloudflare Pages, so a small VPS or a host with a volume. (2) The Meta WhatsApp Business account and an OTP template. (3) A native Turkish speaker reads all 479 strings. (4) Open questions 1 to 4 in PLAN.md. Then the real-user check (D9).
