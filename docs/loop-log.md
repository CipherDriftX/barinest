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
| D1 | 6 taps, 90 s | 6 taps (Request, gender, Send code, read the code (2), Send request); 5.9 s machine on slow 4G + about 27 s human (estimate), redesign v2 run of 2026-12-16 | green, at the line (estimate) |
| D2 | 2 min | 13 taps (was 20 before redesign v2), 31 typed characters; 1.9 s machine + about 52 s human (estimate) | green (estimate) |
| D3 | under 2 s on slow 4G, rich preview | FCP 440 ms, LCP 1,028 ms (first photo is the 640 px file), load 3,588 ms (redesign v2, local run); og:title "Room in Kadıköy · 11,000 TL", JPEG og:image; a WhatsApp-UA fetch adds no view | green on the local server; **not yet measured on Vercel** |
| D4 | no dead ends | empty home, empty Find (alerts, ready seeker post, near misses), missing listing, missing match, empty inbox, ikamet guide: each has a next action | green (pages tested: 6) |
| D5 | no number before accept, report in 2 taps, women-only on the server | men refused in the UI and on a forged POST; no phone in listing or sent-requests HTML before accept; wa.me for both after; report in 2 taps from a listing without signing in, and in 2 taps from a requester's card in the host's inbox; block hides the card; 8 unit tests on the server rules | green |
| D6 | 100% of rooms answer ikamet, filter works | DB CHECK constraint plus a required field; filter hides "no ikamet" rooms | green |
| D7 | 100% EN + TR, checked by a native Turkish speaker | 480 strings, every key in both languages with the same placeholders (unit test); side-by-side review file `docs/strings-en-tr.md` ready | **red: native speaker check not done** |
| D8 | zero fake records, every badge names its check | no seed data (tests assert an empty DB at start), proof line hidden under 5 real rooms a week, badges say what was checked and when, preview bots not counted as views | green |
| D9 | 10 real listings, 5 real matches in 2 weeks | 0 of 10, 0 of 5: not launched | **red: needs Turso connected on Vercel, the WhatsApp account and the group admins** |

Gave-up points found:
- Sara, slow phone: a number typed before the page's JS loaded was wiped by hydration. Fixed: login and the request sheet are plain HTML forms.
- Sara, slow 4G: the listing page's LCP was 2.3 s. Fixed: no framework JS on the listing page and no font preload (now 1.32 s).
- Anyone: the report button failed (SvelteKit refuses a default action next to a named one). Fixed.
- Sara, code didn't arrive: "Send a new code" bounced a new user back to the first screen with "Write your first name". Fixed: the resend keeps what she typed and stays on the code screen.
- Host: a requester's card had no report or block, and that card is the channel for harassment. Fixed: report in 2 taps and block from the card.
- Security: the login `next` link accepted `/\evil.com` (an open redirect, in a product fighting link scams). Fixed: only same-origin paths.

Changed: PRs #18, #20, #22, #24, #26, #28.
Cut: the "tell us what your office accepted" line on P13 had no way to answer (a D4 dead end). The page now says there are no reports yet and to check with the office.
Deferred, not built yet (PLAN section 6 lets them wait until D1 to D8 pass):

| Page | Missing |
|---|---|
| P2 | SMS fallback and "switch channel" (see the +98 blocker below) |
| P0, P4, P10 | Photos of the people (only names, universities and prompts now) |
| P3, P6 | A 90-second seeker profile flow with a progress bar, and alerts on by default after it (the profile is now a section of the Me page) |
| P12 | Daily summary, and Telegram alerts (linking a chat needs the bot account) |
| Section 3 | "Lease ends soon" and "your post was shared" messages |
| P18 | Persian group post text (open question 1) |
| P11 | Removing photos in edit |
Learned: impeccable flagged the warm cream ground as the reflexive AI surface. The palette is now a Bosphorus grey-blue ground with the ferry life-ring orange as the only action colour.
Next: launch blockers only Aryan can clear.
1. **+98 numbers can't get WhatsApp login codes.** Meta's WhatsApp Business Platform doesn't deliver to users in Iran (developers.facebook.com, WhatsApp Business Platform support page), and Twilio's error 63058 says this covers every number starting with +98. A student who just arrived and still uses an Iranian WhatsApp number can't sign in. Before launch, a second code channel is needed: email codes or a Telegram bot. This needs a decision and a PLAN.md PR.
2. Hosting: Aryan chose Vercel (free Hobby plan). PRs #34 to #40 made the app run there: the database is libSQL (Turso in production), photos live in the database, phones shrink photos to fit Vercel's 4.5 MB request cap, and a daily cron sends the 48 h nudge. The build deploys to `dub1` (Dublin), where the Marketplace Turso database lives. Every page that needs the database returns 500 until a Turso database is connected in the Vercel project (README, "Production on Vercel"). Then measure D3 on Vercel.
3. The Meta WhatsApp Business account and an OTP template, for Turkish numbers.
4. A native Turkish speaker reads `docs/strings-en-tr.md`.
5. Open questions 1 to 4 in PLAN.md.

Then the real-user check (D9).

## 2026-12-17 iteration 2 (Google sign-in)

Measured the same way as iteration 1, on the run of 2026-12-17: 13 e2e scenarios and 39 unit tests pass.

| D | Pass line | Now | Status |
|---|---|---|---|
| D1 | 6 taps, 90 s | Not measured on the real path. The test still signs up by phone (6 taps, about 31 s, estimate), which production no longer offers. With Google: 5 taps on our pages (Request, Continue with Google, gender, Continue, Send request) plus the taps on Google's own page, which nobody has counted | **red: needs one timed run with the real Google keys** |
| D2 | 2 min | 13 taps, 31 typed characters, about 53 s (estimate), signed in by phone in the test | green for the post form (estimate); sign-in as in D1 |
| D3 | under 2 s on slow 4G | FCP 432 ms, LCP 1,096 ms, local server | green on the local server; not measured on Vercel |
| D4 | no dead ends | home, old Find links, missing listing and ikamet guide have a next action; every failed Google sign-in ends on `/login` with a message | green, but `/login` on the live site is a wait until the keys exist |
| D5 | no number before accept, report in 2 taps, women-only on the server | as before, and the same for the email of a Google account | green |
| D6 | 100% of rooms answer ikamet, filter works | unchanged | green |
| D7 | checked by a native Turkish speaker | every key in both languages; `docs/strings-en-tr.md` regenerated with the new texts | **red: native speaker check not done** |
| D8 | zero fake records, every badge names its check | the example rooms lost their invented times, request counts and verified marks; Google accounts show "Google account", never "Phone verified" | green |
| D9 | 10 real listings, 5 real matches in 2 weeks | 0 of 10, 0 of 5 | **red: nobody can sign in until the Google keys are on Vercel** |

Changed: PRs #96 (Google sign-in), #98 (example rooms), #100 (texts that promised WhatsApp messages), #102 (repo name).
Cut: the phone form in production. It comes back once there are users.
Learned: this SvelteKit version refuses `redirect()` to another site unless that site is allowed by name. Google's rules for "Testing" and "In production" are in `docs/google-signin.md`.
Open: nobody is told about a new request or an answer until they open the site, because there is no email sender.
Next: Aryan adds the Google keys (`docs/google-signin.md`, Setup), then one timed sign-in on a real phone for D1.

## 2026-12-17 iteration 3 (first rooms by hand: email, claim links, alerts)

Measured on the e2e run of 2026-12-17: 15 e2e scenarios and 48 unit tests pass.

| D | Pass line | Now | Status |
|---|---|---|---|
| D1 | 6 taps, 90 s | The test path is still the phone form (6 taps, about 31 s, estimate). The Google path has not been timed: the keys are not on Vercel | **red: needs one timed run with the real Google keys** |
| D2 | 2 min | 13 taps, 31 typed characters, about 53 s (estimate). A room the team posts for its owner costs the owner 2 taps on our pages (open the link, "Put my room live") plus Google's own page | green (estimate) |
| D3 | under 2 s on slow 4G | FCP 420 ms, LCP 1,116 ms, local server | green on the local server; not measured on Vercel |
| D4 | no dead ends | a used or old claim link says so and offers the rooms; `/alerts` without an email sender says alerts can't be sent yet | green |
| D5 | no number before accept, report in 2 taps, women-only on the server | emails go only to their owner's address and never carry the other person's (unit and e2e tests); a room waiting for its owner shows no host at all | green |
| D6 | 100% of rooms answer ikamet, filter works | unchanged; the team's form for an owner asks the same ikamet question | green |
| D7 | checked by a native Turkish speaker | 677 keys, every one in both languages; `docs/strings-en-tr.md` regenerated | **red: native speaker check not done** |
| D8 | zero fake records, every badge names its check | the example room cards are gone: an empty board lists no rooms. The desktop hero still draws one made-up room and request ("Elif", 12,000 TL, Altunizade) as an illustration, with no label since #112 | green for the board; the hero drawing is Aryan's call |
| D9 | 10 real listings, 5 real matches in 2 weeks | 0 of 10, 0 of 5 | **red: needs the Google keys and the email sender on Vercel, then rooms collected by hand** |

Changed: PRs #106 (email to accounts without a phone), #108 (post a room for its owner, claim link), #110 (email alerts), #112 (no example rooms, no city photos, no credits line).
Cut: the example rooms and the two CC BY city photos, so nothing needs a credit.
Learned: Resend sends only from a verified domain ("You must add and verify at least one domain to send emails with Resend.", resend.com/docs/dashboard/domains/introduction). Free plan: 3,000 emails a month, 100 a day (resend.com/pricing).
Open: email has never gone through the real Resend; Google sign-in has never run against the real Google.
Next: Aryan buys the domain, adds the Google and Resend keys, then posts the first rooms for their owners from `/post?for=owner`.

## 2026-12-17 iteration 4 (ready for real seekers: team-ups, the poster promise, privacy)

Measured on the e2e run of 2026-12-17: 17 e2e scenarios and 49 unit tests pass.

| D | Pass line | Now | Status |
|---|---|---|---|
| D1 | 6 taps, 90 s | The test path is still the phone form (6 taps, about 31 s, estimate). The Google path has not been timed: the keys are not on Vercel | **red: needs one timed run with the real Google keys** |
| D2 | 2 min | Room: 13 taps, 31 typed characters, about 54 s (estimate). A team-up has 5 fields and no photos, so it is shorter; not timed separately | green (estimate) |
| D3 | under 2 s on slow 4G | FCP 424 ms, LCP 1,104 ms, local server | green on the local server; not measured on Vercel |
| D4 | no dead ends | the Team-ups tab with no teams explains what one is and offers "Start a team-up"; `/privacy` is linked from login and the footer | green |
| D5 | no number before accept, report in 2 taps, women-only on the server | unchanged, and a team-up goes through the same request and accept flow (e2e). Deleting an account now also removes our copies of messages to that person | green |
| D6 | 100% of rooms answer ikamet, filter works | rooms unchanged. A team-up has no flat yet, so it asks no ikamet question; its page explains that everyone signs the lease | green |
| D7 | checked by a native Turkish speaker | 729 keys, every one in both languages; `docs/strings-en-tr.md` is now built by `node scripts/strings-doc.ts` | **red: native speaker check not done** |
| D8 | zero fake records, every badge names its check | "We share it in N student groups" shows only when N active groups exist in /ops (0 on the live site today, so it is hidden). The old "We also post it in the student groups we work with" line, shown with no groups, is gone | green; the hero drawing is still Aryan's call |
| D9 | 10 real listings, 5 real matches in 2 weeks | 0 of 10, 0 of 5 | **red: needs the Google keys and the email sender on Vercel, then rooms collected by hand** |

Changed: PRs #118 (team-ups on screen), #120 (the real group count for posters), #122 (privacy page and data cleanup), #124 (sitemap and robots), #128 (start a team-up from a full tab, and a room or team-up switch on /post).
Cut: nothing. Team-ups and email alerts moved out of "Later" in PLAN.md.
Learned: Google shows an app's name and logo on its consent screen only after brand verification, and that needs a privacy policy on the same domain as the home page (developers.google.com/identity/protocols/oauth2/production-readiness/brand-verification).
Open: the claim flow is rooms only (a team-up can't be posted for someone else yet). The privacy page is plain words from the code, not checked by a lawyer.
Next: Aryan sets `DATA_CONTROLLER` and `CONTACT_EMAIL`, adds the Google and Resend keys, adds the student groups in /ops, then posts the first rooms for their owners.

## 2026-12-27 iteration 5 (the chat, then WhatsApp)

Aryan asked for a chat like sahibinden's, with WhatsApp as the next step. Measured on the e2e run of 2026-12-27: 18 e2e scenarios and 59 unit tests.

| D | Pass line | Now | Status |
|---|---|---|---|
| D1 | 6 taps, 90 s | 6 taps, about 48 s (estimate, laptop under load) on the test's phone form; it now ends in the open chat. The Google path has not been timed: the keys are not on Vercel | **red: needs one timed run with the real Google keys** |
| D2 | 2 min | 13 taps, 31 typed characters, about 57 s (estimate, laptop under load) | green (estimate) |
| D3 | under 2 s on slow 4G | FCP 540 ms, LCP 1,020 ms, local server, laptop under load | green on the local server; not measured on Vercel |
| D4 | no dead ends | an empty Messages page points a host to their listing and a seeker to the rooms; a closed chat and an unknown chat link both offer a way on | green |
| D5 | no number before both share theirs, report in 2 taps, women-only on the server | numbers typed in a message are stopped, also in Persian digits; an offer never carries the number; a chat report takes 2 taps and copies the last 30 messages; strangers get a 404 on the chat and on its news check | green |
| D6 | 100% of rooms answer ikamet, filter works | unchanged | green |
| D7 | checked by a native Turkish speaker | 733 keys, every one in both languages | **red: native speaker check not done** |
| D8 | zero fake records, every badge names its check | the chat says the WhatsApp number was typed by its owner and not checked by us | green; the hero drawing is still Aryan's call |
| D9 | 10 real listings, 5 real matches in 2 weeks | 0 of 10, 0 of 5 | **red: needs the Google keys and the email sender on Vercel, then rooms collected by hand** |

Changed: PR #144 (plan: why the chat left the don't-want list), PR #146 (chat rules on the server), and the PR that adds this entry (screens).
Cut: Accept and Decline in the inbox, the "Request sent" page, and showing an email address after a match. Sharing numbers replaces Accept.
Learned: sahibinden.com stops phone numbers in its messages, and users complain that the word "WhatsApp" alone is blocked (sikayetvar.com, user reports). Ours lets the word through and gives a button for it.
Open: the chat has not been tried on a real iPhone or Android keyboard, only in a phone-sized browser. An open chat asks for news every 4 s, every 15 s when quiet; watch the Vercel and Turso usage once people use it.
Next: Aryan adds the Google and Resend keys. Without the first nobody can sign in, so nobody can chat; without the second nobody hears about a new message until they open the site.
