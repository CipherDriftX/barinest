# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

delegated: SvelteKit 3, server-rendered, on Vercel (adapter-vercel, `dub1`) with adapter-node for local runs and tests. SQLite through libSQL: Turso in production, a local file in development; photos are stored in the same database. sharp for WebP photos. Why: `PLAN.md` section 8 names SvelteKit. The dev laptop has about 820 MB of free RAM (measured 2026-12-16), so there is no native compile and no client framework beyond Svelte.

## Users

- **Room seeker** (main): an Iranian student who has just arrived in Istanbul, in a pansiyon or hostel, often a woman. She is on a mid-range Android phone with slow mobile data. She arrives from a link in a crowded WhatsApp group, has a deadline (hostel booking, ikamet appointment), doesn't speak Turkish, and fears scams and harassment.
- **Room has**: a student whose flatmate left. Rent is due and they want the room filled in 2 weeks without 200 random DMs.
- **Team-up**: 2 or 3 students with no flat who want to rent a whole flat together, with every name on the lease.
- **Operator** (internal, desktop): one of us, posting listings into groups by hand, checking student documents and handling reports.

## Product Purpose

Help an Iranian student in Istanbul find a safe, affordable place where they can register their ikamet, with a person they can trust, before their deadline, without being scammed. Success is one number: matches that ended in "we live together now".

## Positioning

"You post here, we post everywhere." One post becomes a short text plus a link that goes out to many groups. The link opens a fast page with no signup needed. Contact is mutual opt-in: no number is shown until both people accept. Every room answers the ikamet question. No neighbouring app does all of this for this group.

## Operating Context

WhatsApp groups (thousands of unread messages, agent spam) are where people read. Telegram channels come second. The ikamet office, notary (taahhütname), kapora (deposit) culture, Turkish leases. Phones on slow 4G, often at night.

## Capabilities and Constraints

- English and Turkish for every string. Persian only for group post text, and only after Aryan approves (PLAN open question 1).
- A chat per room, no group chat (PLAN 4.1). No payments. No swipe deck. No compatibility score. No reviews of people. No agents or landlords. Istanbul only.
- WhatsApp is the messaging layer. A match ends in a `wa.me` handoff.
- Accounts not created yet (PLAN section 9): WhatsApp Cloud API, Telegram bot, email sender, hosting. Until then, login codes and alerts go to a local dev outbox.

## Brand Commitments

- Name: BARINEST (from 2026-12-16; was Hamkhooneh, Persian for "housemate"). From Turkish barınmak (to dwell, take shelter) plus "nest". Tagline: "Find your place. Make it home." Strategy: ~/Desktop/BARINEST_Complete_Strategy.md. The domain barinest.com is not bought (Aryan, 2026-12-16).
- Voice: plain, short sentences. Kind and calm, like a friend who has done this before. Never hype.
- Look (Aryan, 2026-12-16, standing): proven patterns from apps students already use, not invented UI. Reference products: Airbnb (room page), Divar (the list as home), WhatsApp (inbox rows). "Steal like an artist, copy perfectly … something people use and it's perfectly working."

## Evidence on Hand

- Research with sources: `docs/research.md` (ikamet rules, kapora scam cases, SpareRoom, Roomster FTC case).
- No real listings, users, photos, testimonials or numbers exist yet. **Do not invent any.** Empty states are first-run screens and must be designed as main screens.

## Product Principles

1. Trust is the product. Every badge names its check and its date. Never fake activity.
2. Speed to a safe match beats time in the app. A matched user leaving is success.
3. Money and ikamet are answered before anything else on every listing.
4. Safety for women is enforced on the server, not suggested in the UI.
5. No dead ends: every empty or error state shows the next action.

## Accessibility & Inclusion

WCAG AA contrast, tap targets of 44 px or more, works at 200% system font, every image has a text label. Readers may be in their second or third language: plain words, and housing terms (kapora, taahhütname, aidat) are explained in one line.
