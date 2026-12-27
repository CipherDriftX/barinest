# Hamkhooneh plan (v2)

Date: 2026-12-16. Status: plan. No product code yet.

This is the master plan. Details live in:

- `docs/research.md`: what other apps did, what worked, what failed, with sources
- `docs/pages.md`: every page, its job, its states, and what not to add
- `docs/loop.md`: the goal-driven build loop Claude Code must follow
- `pitch.txt`: Aryan's original pitch, word for word

Claims are marked **verified** (source in `docs/research.md`), **estimate** (with the assumption), or **unknown** (with what settles it).

## 1. The goal in one line

Help an Iranian student in Istanbul find a safe, affordable place they can register their ikamet at, with a person they can trust, before their deadline, without being scammed.

Success is measured by one number: **matches that ended in "we live together now"**. Not downloads, not time in the app.

## 2. First principles

### 2.1 What the problem really is

Strip it down and a student needs five things at once:

1. **A bed** they can afford. A 2+1 flat costs about 30,000 to 38,000 TL a month in 2026 (estimate: Aryan's own figure and 2026 rent guides disagree). Split three ways, that is about 10,000 to 12,700 TL each.
2. **A registrable address.** The ikamet needs one. Some offices want the student's own name on a notarized lease. Otherwise the host gives a notarized undertaking (taahhütname) (verified, but rules differ by office). Fatih and Esenyurt were reported still closed to new foreign registrations in 2026 (reported, not officially confirmed).
3. **Safety.** A person they can trust inside their home. It's harder for women.
4. **Speed.** There is a deadline: the ikamet appointment, the end of a hostel booking, the start of the semester.
5. **No scam.** Kapora (deposit) scams aimed at students are active in Istanbul in 2026 (verified, news cases).

Today's WhatsApp groups give only the first, badly. A post sinks in an hour. There is no filter for ikamet, gender, budget or area. Strangers DM women. Nobody checks anything.

### 2.2 The three sides of the market

| Side | Who | Desperate want |
|---|---|---|
| Room has | Has a flat, a roommate left, rent is due | Fill the room in 2 weeks with someone reliable who pays on time, without 200 random DMs |
| Room needs | New student in a hostel or pansiyon | A safe room near campus, affordable, ikamet-ready, this week, no scam |
| Team-up | 2 or 3 students with no flat | Find 1 or 2 decent people and rent a whole flat together, all names on the lease |

The **team-up** side matters most for ikamet. When people rent together, every name goes on the lease, and that solves registration cleanly. It is also how Aryan found his own home: with friends. SpareRoom built the same thing and calls it "Buddy Up" (verified). **Hypothesis for the loop to test:** team-up is the main flow, and single rooms are the second.

### 2.3 Why people would leave a busy group for an empty app

They should not have to leave. **"You post here, we post everywhere"** (Aryan's strategy) means:

- One post in Hamkhooneh goes out to many groups as a short text plus a link.
- Everyone in the groups who taps the link lands on a fast web page. They see the full listing with no install and no signup.
- They sign up only when they want to reply, and the reply arrives in the poster's Hamkhooneh inbox.

So the app is useful from day one even if nobody else has joined: it is a **distribution tool for the poster**. Every listing shared into a group pulls new people into the app. That is the growth loop.

At this stage "we post everywhere" is done by:

- group admins who agree to post our listings or a daily digest;
- an operator, one of us, who pastes prepared posts with one-tap copy buttons;
- a Telegram channel where a bot auto-posts every listing (the Telegram Bot API allows this);
- a "share to WhatsApp" button for the poster.

It is **never** done by a bot that auto-posts into WhatsApp groups. WhatsApp bans bulk and automated messaging (verified).

### 2.4 What the platform must be

- **Web first.** A link from WhatsApp has to open in under 2 seconds with no install. A store app adds a wall at the exact moment of interest. The page must render on the server, so WhatsApp shows a rich preview (photo, rent, area).
- **Installable later.** Add-to-home-screen and web push. A store app only if the loop shows the web version is the bottleneck.
- **Languages: English and Turkish** (Aryan's decision). Turkish also opens the supply side: many rooms belong to Turkish hosts and landlords. **Open question**: can the text posted into Iranian groups be in Persian? That's where readers decide to tap.
- **Chat first, then WhatsApp** (changed 2026-12-27, Aryan's decision; the reasons are in section 4.1). The first message opens a chat about that one room, inside the site. When both want to go on in WhatsApp, each shares their own number, and only then do both numbers show.

### 2.5 What to steal from dating apps, and what to refuse

Take every mechanic that gets people **matched faster and safer**:

| Steal | From | Why it fits |
|---|---|---|
| Mutual opt-in before contact | Tinder, Hinge | No number is shown until both say yes. This stops harassment of women. |
| Women control first contact (an option on women-only listings) | Bumble | Safety is the reason women post at all |
| Profile prompts ("I'm strict about...", "A normal weeknight for me is...") | Hinge | Shows a real person in 10 seconds |
| A limited number of requests per day | Hinge (verified: limited likes) | Forces real choices, so hosts get fewer, better requests |
| Instant alerts for new fits | All of them | The one hook that helps: you hear first and act first |
| "It's a match" moment with the next step | All of them | Turns a match into a viewing |
| Designed to be deleted | Hinge (verified) | Our success is a user who leaves matched |

Refuse everything that keeps people scrolling or lies to them:

- **No fake listings, fake profiles, fake activity counts or bought reviews.** Roomster did this and paid for it with an FTC case (verified). An empty app tempts you to do the same, and one exposed fake kills trust in a small community where word spreads fast.
- **No "verified" badge without naming the check behind it.**
- **No fake scarcity.** "2 people requested this room" is shown only when it's true.
- **No paywall on contact.** SpareRoom's "Early Bird" charges to contact new ads (verified). That's wrong for students who are short on money.
- **No notification spam.** Every alert carries a real new fit or a real reply.

Hidden assumption to fix: "keep people inside". A matched user should leave. Retention means coming back at the next move-out and bringing friends. The hook is speed to a match.

## 3. Scenarios

### Sara, room seeker (the hardest case, so the main one)

Sara is 22, a master's student, just arrived from Tehran. She's in a pansiyon in Fatih and her booking ends in 12 days. Her ikamet appointment is in 3 weeks and she needs an address. She's in 7 WhatsApp groups with 2,000 unread messages. Half the posts are from agents asking for commission. Two men have already DMed her late at night. Last week a friend lost a 15,000 TL kapora on a flat that didn't exist. She doesn't speak Turkish.

What she desperately wants: **"Show me, this week, 3 real rooms near my campus that I can afford and register my ikamet at, with women I can trust, and keep me from getting scammed."**

Each word maps to a feature:

| Her words | Feature |
|---|---|
| this week | Move-in date on every listing and request. Instant alerts. |
| 3 real rooms | Phone-verified posters, operator video-checked rooms, freshness date |
| near my campus | Search by university and commute, not by district names she doesn't know |
| afford | Her share of the rent, bills and deposit shown upfront, in TL |
| register my ikamet | Required ikamet field: name on lease / host gives taahhütname / no. Filter on it. Closed-neighborhood warning. |
| women I can trust | Women-only listings. Option: only verified women can request. Prompts and photos of the actual people. |
| not scammed | No contact before mutual accept. A "never pay kapora before viewing" screen at the match. Report in 2 taps. |

### Ali, room has

Ali's flatmate left. He pays 32,000 TL for a 2+1 in Kadıköy and can't afford it alone past next month. He wants: **"Fill my room in 2 weeks with someone reliable, without 200 random DMs."** He gets a 2-minute post form and a ready post text. A status page shows "shared in 14 groups, 410 views, 7 requests". He accepts 2 requests and both get his WhatsApp.

### Reza and Mina, team-up (back on the screens since 2026-12-17, see section 4)

They study at the same university and neither has a flat. They want: **"Find one more person and rent a 3+1 together, all names on the lease."** They make a team, list what they're looking for, and others request to join.

## 4. What we want and what we don't (this stage)

### Want

- A listing page that loads fast from WhatsApp, with a rich preview and no signup to view.
- Post a room in 2 minutes or less: 6 things on one screen (redesign v2, `docs/redesign.md`).
- A required ikamet field on every room listing, and a filter on it.
- A chat per room and person, like the one on classifieds sites, ending in a WhatsApp handoff when both share their number (section 4.1).
- Poster status page showing where the post went and what came back.
- Operator console: post queue per group with copy buttons, verification queue, reports.
- Verification ladder with exact names: phone verified, student verified (university email or a document a human checks, then deletes), room video-checked by the operator.
- Ikamet guide page (documents, taahhütname, closed neighborhoods), useful even with zero listings.
- A closing step: the host marks the room filled, and a matched pair can say "we moved in together" (the success number).
- English and Turkish for every string.
- Team-ups: a group with no flat yet posts its size, a budget each, the area and a move-in date, with no photos and no ikamet question (everyone signs the lease). Others ask to join, the same request and match flow as a room. Back on the screens 2026-12-17, because Aryan wants roommate seekers served from day one, not only room seekers.
- Saved search with email alerts: the sender exists now (Resend email). The button only shows when an email can really be sent.

### Later (cut from the screens in redesign v2, data model kept)

- Seeker profile with house habits and prompts, and the fit facts built on it.
- Verified-women-only listings: back when the student check runs at scale. Women-only stays.
- Lease end date and refer a friend in the closing flow.

### Don't want (this stage)

- No native store app.
- No group chat, no photos or voice in the chat, no online or typing status.
- No payments, no deposits held by us, no paid boosts.
- No swipe deck (a thin deck shows how empty the app is). Show a list sorted by fit and freshness.
- No algorithmic "compatibility %" score. Show the plain facts that match or clash ("both non-smokers", "she goes to bed at 23, you at 2").
- No reviews of people (legal and safety risk) in v1.
- No landlord or agent accounts (agents flood groups today). Agents are banned from posting.
- No cities other than Istanbul. No users outside students until the loop says so.
- No fake anything (section 2.5).

### 4.1 Why the chat moved from "don't want" to "want" (2026-12-27)

The first plan had no chat, because WhatsApp was the messaging layer. That rested on one fact: every account had a phone number. It stopped being true on 2026-12-17.

| Evidence | Source |
|---|---|
| Sign-in is Google only, so accounts have no phone number. A match ends in an email address, not in WhatsApp. | `matchFor()` and `docs/google-signin.md` |
| A host has to answer yes or no after one message, with no way to ask "when do you move in?" first. | `/requests` before this change |
| People in Turkey already know this pattern: sahibinden.com has its own messages and stops phone numbers inside them ("Kişisel bilgi paylaşımı veya farklı siteye yönlendirme işlemi güvenliğiniz için durdurulmuştur"). | User complaints on sikayetvar.com, read 2026-12-27. No official sahibinden page was found |
| The same complaints show what annoys people: a message is blocked only because it says "WhatsApp", and there is no way to move on. | Same |

Rules for the chat:

1. One chat per person and listing. The request message is its first message. The daily limit, women-only and block rules stay on the server.
2. Phone numbers are stopped in messages until both people share theirs with the WhatsApp button. The word "WhatsApp" is fine.
3. Before the other person answers, the sender can write 3 messages at most, so nobody gets flooded.
4. The host can still say no in one tap, and the chat closes. Report stays 2 taps, block is in the chat.
5. An operator can read a chat only when one of the two people reports it. The privacy page says so.
6. One email per unread chat, not one per message.

What would prove this wrong: people swap numbers in the first 2 or 3 messages every time. Then the chat is only a step in the way, and the WhatsApp button should come first.

## 5. Definition of Done for this stage

The stage is "there" only when every line passes. The loop (`docs/loop.md`) checks this table every iteration.

| # | Criterion | Pass line |
|---|---|---|
| D1 | Sara path: from a WhatsApp link to a sent request on a listing that fits her | 6 taps or fewer, 90 s or less including signup, on a mid-range Android |
| D2 | Ali path: from opening the app to a ready post text | 2 min or less |
| D3 | Listing page first load on a slow 4G profile | Under 2 s. Rich preview shows photo, rent and area in WhatsApp. |
| D4 | No dead ends | Every empty, error and "no results" state has a next action |
| D5 | Safety | No number visible before both people share theirs. Report in 2 taps. Women-only rules enforced on the server. |
| D6 | Ikamet | 100% of room listings answer the ikamet field. The filter works. |
| D7 | Languages | 100% of strings in English and Turkish, checked by a native Turkish speaker |
| D8 | Honesty | Zero fake records in the database. Every badge names its check. |
| D9 | Real use | 10 real listings and 5 real matches in the first 2 weeks after launch (from the v1 plan's test) |

D1 to D8 are tested in a browser test for each scenario. D9 is tested with real people. "Done" means D9, not a demo.

## 6. What we have to do first

The riskiest unknown is whether people will post through our link and reply through it. Two things start on day 1, in parallel:

1. **No-code test (starts today).** A Google Form with the three doors (have a room / need a room / team up). Ask 3 or 4 group admins to post it, and match people by hand. This gives real demand data while the app is built. Form entries move into the app at launch, with each person's consent.
2. **Build the core.** The listing page, the post form, request and accept, the operator console, EN and TR. Everything else comes after D1 to D8 pass.

## 7. Risks, ranked by what kills it

| Rank | Risk | Kills because | What to do |
|---|---|---|---|
| 1 | Empty app | Nobody comes back to an empty list | Single-player value (distribution, ikamet guide), operator posting, team-up, launch at 2 or 3 universities first |
| 2 | One scam or harassment case | Trust is the product, and the community is small | Mutual opt-in, verification ladder, kapora warning, fast reports, ban on agents |
| 3 | Admins refuse or groups ban us | The distribution engine stops | Give admins value (a clean daily digest, fewer spam posts in their group), our own Telegram channel, user sharing |
| 4 | Ikamet rules differ by office | Wrong guidance hurts people | Word it as "what this host offers", collect real outcomes, link to official pages, never promise approval |
| 5 | Running costs | WhatsApp API messages and hosting | Estimate: small at this scale. Measure in week 1. Telegram and email alerts are free. |

## 8. Recommended build choices (the engineer decides)

- Server-rendered web app, mobile first. A light stack, since the dev laptop has 3.5 GB RAM (measured): SvelteKit, or Rust with server-rendered HTML.
- SQLite for this stage: one file, no server to run, enough for thousands of users. Move to Postgres only when the loop shows a need.
- Photos resized to WebP on upload, with EXIF location stripped.
- WhatsApp Cloud API for login codes and alerts. Telegram Bot API for the channel and alerts.
- Privacy: Turkey's KVKK applies. Explicit consent text, delete ID documents after review, a privacy page in EN and TR. Unknown: exact obligations, to check with a lawyer before launch.

## 9. Accounts the build will need (Aryan confirms, nothing created yet)

- No domain in stage 1. Use the free subdomain of the host (`hamkhooneh.vercel.app`), $0. Buy a domain only when the name is final.
- Hosting (one small server or a free tier)
- Meta WhatsApp Business account and Cloud API number (login codes and alerts)
- Telegram bot and channel
- Email sender for alerts
- Privacy-friendly analytics (self-hosted)

## 10. Open questions for Aryan

1. Can the posts we put into Iranian groups be in Persian, while the app stays English and Turkish?
2. Which 2 or 3 universities go first?
3. Which group admins do you know personally?
4. Who is the operator in the first month (posting, video checks)?

## 11. Name

- Stage 1 name: **Hamkhooneh** (Persian for "housemate"). The first users are Iranian, so it reads right to them.
- **BoşOda is rejected** (2026-12-16). On an English keyboard it's typed "bosoda" and read "bo-soda", not "bosh oda". And to Iranians, "empty room" suggests a room taken for sex.
- The final name is decided before stage 3, when Turkish users join. It must:
  - be spelled with English letters only (no ş, ı, ğ), and be read the same way by Persian, Turkish and English speakers;
  - have no bad meaning in Persian or Turkish slang, checked by native speakers of both;
  - have a free domain and app-store name.
