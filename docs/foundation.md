# BARINEST foundation: everything needed before the first real user

Written 2026-12-16. The model for launch is **distribution first**: BARINEST collects rooms and room requests, checks them, and posts them into channels people already use (WhatsApp groups, Telegram, Instagram, university offices). Every post links back to a BARINEST page, where the request and the contact step happen. The site is the engine behind the posts, not a marketplace people must find first.

"Foundation" means real systems and real content, with no mocks, no example data and no "later" in the user's path. Every fact below that is marked **verify** must be checked against a primary source (Göç İdaresi, Resmî Gazete, a Turkish lawyer) before it ships, with the source and date stored next to it.

## 1. Legal and compliance

1. KVKK: a privacy notice (aydınlatma metni) in EN, TR and FA, explicit consent where needed, and a data inventory (what we store, why, how long). **Verify:** whether VERBİS registration applies to us, and the cross-border transfer rules for data stored with Vercel and Turso in Dublin (the 2024 KVKK amendment).
2. Terms of use and community rules: no agents, no fees, no deposit before a viewing, no discrimination beyond women-only safety rooms. **Verify** that women-only rooms are lawful.
3. Real-estate intermediation: **verify** that a free service which never takes a fee falls outside the 2018 Taşınmaz Ticareti regulation (the authorization certificate).
4. A legal entity or a sole proprietorship (şahıs şirketi). Meta business verification needs one, and so do invoices later.
5. A retention policy, with delete and export working for every table (both already exist; extend them to the new tables).

## 2. Ikamet and housing facts (the content moat)

Each item is stored with its source URL, date and language, reviewed monthly.

1. Student residence-permit steps: e-İkamet application, appointment, the document list, fees for the current year, health insurance, timeline. **Verify** all of it.
2. Address proof: a notarized lease vs a notarized taahhütname. What each costs at a notary, who must attend, what to bring. **Verify.**
3. Closed areas: the official list is per neighbourhood (mahalle), not per district. Store the full mahalle list with its date, and check every listing against it. **Verify** whether students are exempt.
4. Address registration (adres beyanı) after moving in: where, the deadline, documents. **Verify.**
5. Renting basics: deposit norms, stamp duty on leases, the rent-increase rule, aidat, bills, the tax number (vergi numarası). **Verify.**
6. A glossary (kapora, depozito, aidat, taahhütname, noter, e-Devlet) and a scams guide.
7. The +98 problem: WhatsApp Business cannot deliver to Iranian numbers (verified: Meta, Twilio 63058).

## 3. Accounts and channels to create

1. Meta Business account, verification, a WhatsApp Business number, approved display name, and message templates: login code, new request, accepted, declined, 48 h nudge, still-available check.
2. A second login channel for +98 numbers: a **Telegram bot** (login link plus notifications), with email codes as the fallback.
3. A sending domain for email: needs a domain, so buying barinest.com becomes a launch blocker.
4. Own channels: a BARINEST Telegram channel, a WhatsApp Channel and an Instagram account, each posting in EN, TR and FA.
5. A support line (WhatsApp plus Telegram) and a support email.

## 4. Distribution system (day 1 engine)

1. Channel registry: every group and channel with its admin, member count, language, rules, posting cap per day, and the date we were allowed in.
2. An admin partnership kit: what the admin gets (a clean daily digest instead of spam), the posting rules, and an opt-out.
3. Intake from everywhere: the web form, a WhatsApp number, and the Telegram bot. People can send a room as free text and photos; an operator turns it into a listing and the poster confirms it with one tap.
4. Seeker briefs: "I'm looking" with budget, area, date, ikamet need, women-only and language. These are posted (anonymized) and matched by an operator.
5. Post builder: the 5-line post in EN, TR and **FA**, a digest format (top rooms of the day), and image cards for Instagram.
6. Tracking: one link per channel per post (exists), then views, requests and matches per channel.

## 5. Operations (humans first)

1. Verification ladder: phone verified (exists), ikamet confirmed (the host confirms in writing what they will sign), room video call, and student document (exists).
2. Freshness: every listing expires after 14 days unless the host taps "still available". Stale listings leave every channel.
3. Fraud playbook: red flags, how to verify, ban and warn steps, response within 24 h.
4. Daily operator routine: intake queue, checks, posts per channel, reports, matches to follow up.
5. Outcome follow-up: 7 days after a match, ask "did you move in?". That records the success number.

## 6. Data model additions

| Table | Holds |
|---|---|
| `channels` (extend `share_targets`) | admin contact, members, language, rules, daily cap, status |
| `intake` | raw text and photos, source, operator, resulting listing, status |
| `seeker_briefs` | budget, areas, move date, ikamet need, women-only, language, contact channel, status |
| `listing_checks` | check type, result, operator, evidence note, date |
| `listings` (new columns) | `mahalle`, rounded lat/lng, `expires_at`, `last_confirmed_at` |
| `places` | districts, mahalle with closed status and source, universities and transit stations with coordinates |
| `facts` | each ikamet and housing fact: text in EN/TR/FA, source URL, checked date |
| `consents` | user, document, version, date |
| `audit_log` | every operator action |
| `events` | funnel events per channel |
| `telegram_links` | user and Telegram chat id |

Backups: a nightly export of Turso to private storage, plus a tested restore.

## 7. Product features needed before the first real user

1. Login that works for Turkish and Iranian numbers (WhatsApp plus Telegram).
2. Persian (FA) interface with right-to-left layout, alongside EN and TR.
3. Proximity on every room: walking minutes to the nearest Marmaray, metro and metrobus stop and to the chosen university, computed from the room's mahalle location. Labelled as an estimate until it is measured.
4. The mahalle-level closed-area check on posting and on the room page.
5. Listing expiry and the "still available?" tap.
6. Seeker brief form, and match notifications sent by an operator.
7. Remove the example rooms and the example hero scene once 5 real rooms are live.
8. Privacy, terms and community-rules pages, with consent recorded.
9. Rate limits on login and requests, an error tracker, uptime alerts, and privacy-friendly analytics.
10. A native-speaker review of TR and FA (D7).

## 8. Order

1. Legal checks (1.1 to 1.4) and the fact research (section 2), in parallel.
2. Accounts (section 3) and the domain.
3. Data model (section 6) and the operator tools (sections 4 and 5).
4. Product (section 7).
5. Soft launch: 2 groups, 10 rooms, then widen by channel.
