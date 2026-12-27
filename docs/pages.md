# Pages and UX guide

Date: 2026-12-16. This is the road guide for the designer and the engineer. For each page it fixes the job, the content that must be there, the states and the limits. Layout, visuals, motion and words are for the designer to decide. Where this file says "must", the Definition of Done in `PLAN.md` depends on it.

## 1. Rules for every page

1. **One job per page, one main button.** The main button sits in the thumb zone at the bottom.
2. **Phone first.** Design for a 360 px wide Android screen on slow 4G. Desktop exists only for the operator console.
3. **Fast.** The listing page must load in under 2 s on slow 4G (D3). No heavy fonts, no big scripts, and photos lazy-loaded as WebP.
4. **No dead ends.** Every empty, error and "no results" state shows the next action (D4).
5. **Plain words.** Short sentences in English and Turkish. No housing jargon without a one-line explanation (kapora, taahhütname, aidat).
6. **Money is always clear**: your share of the rent per month, bills (included or about how much), deposit, all in TL.
7. **Language switch** (EN / TR) on every page, remembered on the device.
8. **Trust is visible.** Every badge says exactly what was checked, and tapping it explains how.
9. **Accessible.** Contrast AA, tap targets 44 px or larger, works with large system fonts, every image has a text label.
10. **Signup only at the moment of action.** Anyone can view. Signup appears when a person sends a request, posts, or saves a search.

Navigation for signed-in users: a bottom bar with 4 tabs: **Find**, **Post**, **Requests** (with a count), **Me**.

## 2. Pages

### P0. Shared listing page (the most important page)

- **Who arrives**: someone in a WhatsApp or Telegram group tapped our link. Often their first contact with Hamkhooneh.
- **Job**: in 10 seconds they should know whether this room fits, and be able to request it in a few taps.
- **Must show, top first**: photos of the room; their share of the rent per month; area and the nearest university with commute time; move-in date; the ikamet answer; women-only or mixed; who lives there now (first name, photo, university, 1 or 2 prompts); house facts (smoking, guests, cleanliness, quiet hours, bills); verification badges; date posted.
- **Main action**: "Request this room". Tapping it opens signup (P2) if needed, then the request sheet (P8).
- **Second actions**: share (WhatsApp, copy link), "Get rooms like this" (saved search, P12), "I have a room too" (P4).
- **Link preview** (when the link is pasted into WhatsApp): photo, rent share, area, move-in date. Rendered on the server.
- **States**: room filled (say so, show 3 similar rooms and a saved-search button); listing removed (same); slow network (text first, photos after).
- **Metric**: % of link visitors who send a request or save a search.
- **Don't add**: a signup wall before viewing, an app-install banner, ads, or anything that hides the price.

### P1. Welcome: three doors

- **Who arrives**: someone opening the home URL directly.
- **Job**: get them to their door in one tap.
- **Must show**: three big choices: "I have a room", "I need a room", "Team up to rent together". One line on what Hamkhooneh is, and one line of real proof (live numbers only, for example "23 rooms this week"). Hide the proof line until it's true and worth showing.
- **Don't add**: an onboarding carousel or a feature tour.

### P2. Signup

- **Job**: verify a real person in under 30 seconds.
- **Now (Aryan, 2026-12-16)**: "Continue with Google" only, then one question (Woman, Man or Other). The phone flow below comes back once there are users. See `docs/google-signin.md`.
- **Flow**: phone number, then a code by WhatsApp (SMS fallback), then first name and gender. Gender is required for women-only rules, and the screen explains why in one line.
- **Must show**: why we ask, and the promise "your number is never shown until you both accept".
- **States**: wrong code; code not arriving (resend after 30 s, switch channel); number already used.
- **Don't add**: passwords, email required, social login walls.

### P3. Seeker profile (90 seconds or less)

- **Job**: give hosts enough to say yes, and give us enough to alert them about fits.
- **Fields**: budget (their share, a range); universities or areas (search by university name); move-in date; ikamet need (yes / no / not sure); women-only preference; the 6 house facts (cleanliness, sleep time, guests, smoking, bills style, food sharing); 2 prompts from a short list; one photo.
- **Must show**: a progress bar, and a skip on every optional field. The profile works with only the required fields.
- **Finish**: go to results (P6) with alerts already on.
- **Don't add**: a personality test, a long "about me" box, or a lifestyle score.

### P4. Post a room (2 minutes or less, D2)

- **Job**: a complete, honest listing in 2 minutes, then the post goes out.
- **Fields**: photos (3 to 8, the room first); rent share per month, deposit, bills; address (exact for us, shown to others only as the area, until match); move-in date and minimum stay; **ikamet answer (required)**: your name can go on the lease / I give a notarized taahhütname / not possible; women-only or mixed; option: only verified women can request; current flatmates (first name, photo, university, a prompt each); house facts.
- **Closed-area check**: if the address is in a closed neighborhood, show a warning before posting.
- **After posting**: the ready group post text (EN, TR, and FA if Aryan approves) with copy and share buttons, then the status page (P11).
- **Rules**: agents and landlords who don't live there are not allowed, stated in one line with a checkbox.
- **Don't add**: price suggestions, paid boosts, or a long description field before the facts.

### P5. Team-up

- **Job**: let 2 or 3 people with no flat find each other and rent together.
- **Create**: `/post?kind=team` (the "Start a team-up" button on the Team-ups tab). Team size when complete (2 to 4), budget per person, one area, move-in date, women-only or mixed, a short note about the team. No photos, no ikamet question. Editing adds the current members.
- **Join**: the Team-ups tab on home (`/?kind=team`), the team page `/r/[id]` with "Ask to join this team". Same request, accept and match flow as rooms.
- **Must show**: a short "how renting together works" guide: everyone on the lease, which documents, how to split the deposit.
- **Don't add**: group chat (WhatsApp group is the handoff).

### P6. Find (results)

- **Job**: show fitting rooms and teams, newest and best fit first.
- **Must show**: cards with photo, rent share, area plus commute, move-in date, ikamet answer, women-only marker, freshness ("posted 2 days ago"); filters for budget, area or university, move-in date, ikamet-ready, women-only, room or team.
- **Fit facts on each card**: up to 2 plain matches or clashes, for example "both non-smokers" or "quiet hours after 23".
- **Empty state**: "No rooms fit yet." Then three actions: turn on alerts (on by default), share your seeker profile to the groups (we write the post), and see rooms that almost fit (with what doesn't match).
- **Don't add**: a swipe deck, a compatibility percentage, sponsored cards.

### P7. Listing detail (signed in)

Same as P0, plus: fit facts with your profile, whether you already requested it, and how many active requests it has (only the real number).

### P8. Request sheet

- **Job**: send a short, good first message in one tap.
- **Must show**: a prefilled intro built from the profile ("Hi, I'm Sara, master's at Boğaziçi, moving 1 Feb, non-smoker, quiet after 23") that they can edit; the daily request limit left (for example "4 of 5 left today"); and the promise that numbers show only after both people share them.
- **After sending**: it opens the chat (P9b), with this text as the first message.

### P9. Messages (`/messages`)

- **Job**: one list of every chat, newest first, for hosts and seekers alike.
- **Must show**: the room photo, the person's first name, the room, the last message, the time, and a mark on unread chats. On a desktop the list stays on the left and the open chat sits on the right.
- **Empty state**: a host goes to their room's page, everyone else to the rooms.
- A nudge goes to the host after 48 h with no answer.

### P9b. Chat (`/messages/<id>`)

- **Job**: let two people settle the questions, then move to WhatsApp if they want.
- **Must show**: the person, the room with its price on top (tap to open it), the messages with their times, "Seen" under your last message, one safety line about kapora, and "Continue on WhatsApp".
- **WhatsApp step**: a person types their number and shares it. The other person sees "wants to continue on WhatsApp", never the number. When both have shared, both get a button that opens WhatsApp, and P10. Until then the number can be taken back.
- **Rules**: PLAN 4.1. The number is typed by its owner and not checked by us, and the page says so.
- **Don't add**: photos, voice, online status, typing dots, group chat.

### P10. It's a match

- **Job**: turn the match into a safe viewing.
- **Must show**: both first names and photos; a button to open WhatsApp with a prefilled first message; the safety checklist: never pay kapora before seeing the room in person, meet in daylight or bring a friend, check the person's ID matches the profile, report anything wrong. It also says which documents to ask about for the ikamet.
- **Don't add**: confetti that hides the safety text.

### P11. My post status (the poster's proof)

- **Job**: show the "we post everywhere" engine working, so posters trust us and stay.
- **Must show**: where it was shared (groups and channels by name, with time), views, requests, and a timeline. Buttons: share again, edit, mark as filled.
- **States**: no views yet (explain when the next group digest goes out).

### P12. Alerts (saved search)

- **Job**: they hear first about every new fit.
- **Channels**: WhatsApp message, Telegram or email, the user's choice. Instant, or a daily summary.
- **Rule**: an alert only when there is a real new fit or a real reply. Never "we miss you".

### P13. Ikamet guide

- **Job**: be useful even when there are zero listings, and show we know the hard part.
- **Must show**: what an address needs for a student ikamet (own lease or the host's notarized taahhütname); a closed-neighborhood checker; the deadlines; links to official pages; and real outcomes reported by users ("Kadıköy office accepted a taahhütname, Jan 2027").
- **Rule**: say "what people report" and "check with your office". Never promise approval.

### P14. Safety center and report

- **Report** from any profile or listing in 2 taps (D5): pick a reason, add an optional note, send. The reporter sees what happens next.
- **Block** hides both people from each other everywhere.
- **Safety center**: the anti-scam rules, what each badge means, how to report, emergency numbers in Turkey.

### P15. Me: profile and verification

- **Must show**: the profile, a preview of how others see it, the verification ladder with what each step checks:
  - **Phone verified**: a code was sent to this number.
  - **Student verified**: a code to a university email, or a student document checked by a person and then deleted.
  - **Room video-checked**: an operator walked through the room on a video call on this date.
- Delete account, download my data, language, alert settings.

### P16. Found it (closing flow)

- **Trigger**: a host marks the room filled, or a seeker says "I found a place".
- **Asks**: who did you match with (pick from your matches, or "found elsewhere"); a short thanks screen; "share Hamkhooneh with a friend who's still looking"; "when does your lease end?" (for a reminder next year).
- **Metric**: this is the North Star event (matches that ended in "we live together now").

### P17. Operator console (desktop, internal)

- **Post queue**: each new listing with its group post text in EN, TR (and FA), one copy button per group, and a "posted" tick per group with time. Each group gets its own tracked link, so P11 can show where views came from.
- **Verification queue**: student documents (view, approve, reject, then the image is deleted automatically) and video-check scheduling.
- **Reports**: queue with actions (warn, hide, ban) and a log.
- **Numbers**: new listings, requests, matches, found-it events, time to first request, by university and by group.
- **Waiting for owners**: rooms the team posted for their owner from `/post?for=owner`, after the owner said yes on WhatsApp. Each stays hidden (no public page, no board, no queue, no alerts) until the owner opens the claim link and signs in with Google. The link works once, for 14 days; "New link" makes a fresh one and kills the old one. Only the token's sha256 is stored (`src/lib/server/claims.ts`).

### P17b. Claim a room (`/claim/<token>`)

The owner sees their room (photo, area, rent, date) and one button: "Put my room live". Not signed in, the button goes through Google sign-in and comes back. After the claim the room is theirs and live, its walking times and alerts run, and the owner lands on their status page (P11) with the ready group post. A used or old link says so and offers the rooms.

### P18. The group post (the text that goes into WhatsApp and Telegram)

It's the most-read "page" we have, and it's 5 lines:

1. What and where: "Room in Kadıköy, 10 min to Marmara Göztepe"
2. Money: "11,000 TL/month, bills ~1,500, deposit 1 month"
3. Fit: "Women only · ikamet: host gives taahhütname · from 1 Feb"
4. People: "2 Iranian students, non-smokers"
5. The link: "Photos + request: hamkhooneh.app/r/abc12"

**Rules**: no phone numbers in the post, and the link is always last. The text stays under the length WhatsApp folds behind "Read more".

## 3. Notifications (WhatsApp, Telegram, email)

A real phone number gets WhatsApp once a WhatsApp sender exists. Everyone else, which is every Google account, gets email at their own address through `tell()` in `src/lib/server/contact.ts` once `RESEND_API_KEY` and `EMAIL_FROM` are set.

| Event | To | Message job |
|---|---|---|
| New message | The other person | Who and which room, one link to the chat. One email per unread chat, and none while they have the chat open. The message text stays on the site |
| Both shared their number | The one who asked first | Link to the chat |
| New fit | Seeker or team | One new room or team, link to it |
| No reply in 48 h | Host | Gentle nudge, one tap to answer |
| Post shared | Poster | "Your room is in 12 groups now" (once per day at most) |
| Lease end coming | Past user | "Your lease ends in 6 weeks. Need a room or a roommate?" |

## 4. What the designer owns

Visual identity, layout, typography, colour, motion, illustration, the exact words in EN and TR, and the feel of the match moment. The limits are the rules in this file and the Definition of Done in `PLAN.md`.
