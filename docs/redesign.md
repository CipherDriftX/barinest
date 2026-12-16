# Redesign v2: fewer choices, proven patterns

Written 2026-12-16 and built the same day (sections 4 to 7 are live; section 8 holds the measured numbers). Aryan asked for a full redesign: "too much options, too much friction, too much AI slop". His answers to the three questions:

1. What to cut: "you decide, like an expert designer … something people can count on and use effectively".
2. Posting: **6 things, one screen**.
3. Look: "steal like an artist, copy perfectly, not just invent our own stuff … something people use and it's PERFECTLY WORKING".

So the visual direction is pinned to proven patterns, not a new invention. Product truth (PLAN.md goal, D1 to D9, the safety rules, ikamet, EN/TR, no fake data) stays.

## 1. What the audit found (360 px, every page, before)

| Page | Problem |
|---|---|
| Home | 3 big choice cards before any room. The seeker, who is most visitors, sees no room on the first screen. |
| Find | A boxed filter form (kind tabs, budget, area, "Filters", "Show results") above 1 result. |
| Listing | 6 actions at once: Request, Share on WhatsApp, Copy link, Get rooms like this, I have a room too, Report. The trust block is a box of uppercase badges. |
| Post | About 30 fields, 4,000 px tall, 11 dropdowns that default to "Not given", two "Add another person" links. |
| Me | A 2,600 px form: verification, profile, 2 prompts, 7 more dropdowns, listings, a 6-item menu, delete. |
| Your post | 3 stat boxes, a "Shared in" card, a "What happened" log and 3 outlined buttons. |
| Everywhere | Boxes inside boxes on a grey-blue ground, a display font that looks like a landing page, outlined buttons competing with the main one. |

## 2. Research: what the platforms people already trust do

| Source | Finding | What we take |
|---|---|---|
| Airbnb listing page ([Baymard teardown](https://baymard.com/ecommerce-design-examples/41-product-page/11332-airbnb), [Airbnb on listing pages](https://www.airbnb.com/resources/hosting-homes/a/how-to-set-up-an-effective-listing-page-12)) | Photos first, then title and key facts, a host card, and the price with one "Reserve" button fixed at the bottom on mobile. "The title and cover photo are the first things guests notice." | Photo-first listing, a facts list with icons, a host row, a fixed bottom bar with price and **Request**. |
| Badi ([listers page](https://badi.com/listers), [App Store](https://apps.apple.com/app/id1008653746)) | Free listing; the seeker sends a request, "when the lister accepts your request, it's a match". Profile photo and a short bio raise the chance of a match. | Our request, accept, match flow is already Badi's. Keep it and make the inbox look like a messenger list. |
| Divar (the classifieds app every Iranian uses for rentals) | Opens straight on a list of ads: photo on the side, price, area, time. Very few filters, posting in a few steps. | Home is the list. No landing page between the visitor and the rooms. |
| WhatsApp | Where our users already live: list rows with avatar, name, last line and time. | The inbox reuses that row shape, so it needs no learning. |
| [Baymard on forms](https://baymard.com/blog/avoid-multi-column-forms) | Single-column forms cause fewer skipped fields and errors. Two or three inputs on one line are fine only when they are one thing. | One column; rent and bills sit together as one thing. |
| [AMA 2026, eBay's top-rated badge](https://www.ama.org/2026/04/21/when-a-trust-badge-changes-what-sellers-do/) | A trust signal works more when it moves into the main decision path, not by adding more signals. | Trust lines sit next to the Request button and the host's name, not in a separate box. |
| SpareRoom (docs/research.md) | Free to post, the seeker pays nothing. Roomster was sued for fake listings and reviews. | No fake anything, no reviews, honest empty states. |

Rejected suggestion: ui-ux-pro-max's generated system proposed violet with Playfair Display and a testimonials carousel. Violet is the reflexive AI palette (tasteskill bans it), and testimonials would be invented (D8). We use only its UX rules: 44 px targets, labels above fields, an empty state with an action, a fixed bar that never covers content.

## 3. What we cut, keep and defer

Keep (the core loop and the D lines): rooms, the ikamet answer and filter, request then accept, the hidden phone until both say yes, report and block, the WhatsApp group post text, the operator console, the ikamet and safety guides, EN/TR, marking a room filled.

Cut from the screens (the data model stays, so they can come back):

| Cut | Why |
|---|---|
| Team-ups (a second listing type) | It doubles every form and every string, and D9 counts rooms and matches. Back when there are rooms to fill a team. |
| Saved-search alerts | No provider can send them yet (email and Telegram senders don't exist, WhatsApp isn't set up). Showing a button that can't deliver breaks trust. |
| House habits, prompts, seeker profile | 11 dropdowns that default to "Not given". The request message carries what a host needs. |
| Verified-women-only switch | It depends on a manual student check that won't exist at launch. Women-only stays and is enforced on the server. |
| "Get rooms like this", "I have a room too", the stats boxes, the "What happened" log, "Shared in" when it is 0 | Extra choices on the decision screen. |
| Lease end date, refer a friend | Later, once there are real matches. |

Moved off the main path: the student check upload becomes one row on Me. The deposit, the minimum stay, who lives there and the note are optional, under "More details" on the edit page.

## 4. Site map

```
/                 Rooms (home = the list, filters in a sheet)
/r/[id]           Room (from WhatsApp links, no JS)
/r/[id]/request   Send a request (no JS)
/login            Phone, then code (no JS)
/post             Post a room: 6 things
/p/[id]           Your room: share it, see requests
/p/[id]/edit      Edit, with "More details"
/requests         Inbox: received and sent
/match/[id]       It's a match: WhatsApp button, address
/report           Report (2 taps)
/me               Me: name, phone check, student check, sign out, delete
/ikamet  /safety  Guides
/ops              Operator (desktop, restyled only)
```

Gone: `/find` (redirects to `/`), `/alerts` (redirects to `/`), `/found` (redirects to `/requests`; "We moved in" lives on the match page, "Mark as filled" on Your room).

Bottom bar on every signed-in app page: **Rooms · Post · Requests · Me** (4 items, icon above label). Pages opened from chat links (room, request, login) show only the top bar.

## 5. The visual system

Direction: the usual, done right. White ground, the room photos carry the colour, one orange for the one action on a screen, the phone's own system font. It should feel like a known app (Airbnb's listing, Divar's list, WhatsApp's inbox), not like a landing page.

| Token | Light | Dark | Use |
|---|---|---|---|
| `--bg` | #FFFFFF | #101215 | Page |
| `--bg-2` | #F4F5F7 | #1A1D21 | Chips, the filter bar, the sheet handle area |
| `--ink` | #15171A | #F2F3F5 | Text |
| `--ink-2` | #5D636E | #A9AFB9 | Secondary text |
| `--line` | #E4E6EA | #2A2E34 | Dividers (hairlines between rows, never boxes) |
| `--accent` | #C2410C | #FB8A4C | The one main button on a screen, the active tab, links in body text |
| `--on-accent` | #FFFFFF | #1A0C04 | Text on the main button |
| `--ok` / `--ok-bg` | #067647 / #E7F6EC | #6CD49A / #12301F | Ikamet with your name on the lease, phone verified |
| `--mid` / `--mid-bg` | #93370D / #FEF0C7 | #F5C46B / #33270F | Ikamet with a taahhütname |
| `--no` / `--no-bg` | #5D636E / #F4F5F7 | #A9AFB9 / #1A1D21 | No ikamet |
| `--bad` | #B42318 | #F97066 | Errors, report, delete |

- Type: `system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans", sans-serif`. No web font: it is what the phone already shows, it costs 0 KB on slow 4G, and it has every Turkish letter. Sizes: 13 (meta), 15 (secondary), 16 (body), 18 (row titles), 22 (price), 26 (page title). Weights 400, 600, 700. Numbers use tabular figures.
- Spacing: 4, 8, 12, 16, 24, 32. Page side gutter 16.
- Radius: 12 for photos and sheets, 10 for buttons and fields, round for chips and avatars.
- Depth: no card boxes. Rows are split by hairlines. Only the fixed bottom bars and the sheet have a shadow.
- Icons: Tabler line icons, 20 px, plus the WhatsApp mark. No icon tiles.
- Motion: only the filter sheet sliding up (200 ms) and a button press. Nothing animates on scroll.
- Buttons: one filled orange button per screen. Everything else is a plain text button or a grey (`--bg-2`) button. No outlined buttons.

## 6. Components

| Component | Spec |
|---|---|
| Top bar | 56 px. Left: the house mark and "Hamkhooneh" (on home), or a back arrow (inner pages). Right: the language switch "TR" or "EN", plus share on the room page. |
| Bottom tab bar | 64 px plus the safe area, 4 tabs, icon over a 12 px label, active in `--accent`. |
| Room card | Full-width photo 4:3, radius 12. Under it: line 1 "12,000 TL / month" (18, 700) and the time ago on the right; line 2 "Room in Beşiktaş · from 15 Feb" (15, `--ink-2`); line 3 the ikamet chip, plus "Women only" if set. The whole card is one link. |
| Ikamet chip | Round, 13 px, 600, icon plus words: "Ikamet: your name on the lease" (ok), "Ikamet: taahhütname" (mid), "No ikamet" (no). |
| Fact row | 20 px icon, then the fact in 16 px, and a 15 px grey line under it when needed. |
| Host row | 48 px avatar (photo or initial), first name, "Phone verified" in green with a check, "Student checked" when true. |
| Fixed action bar | White, top hairline, 16 px padding plus the safe area. Left: price; right: the main button. |
| Sheet | Slides up from the bottom, radius 12 on top, a handle, a title, the content, and the main button at the bottom. It's a `<dialog>`, so it also works without our JS. |
| List row (inbox) | 48 px avatar, name (600), one-line room, last line of the message, time on the right, a status chip. |
| Field | Label above (15, 600), 48 px input, help or error under it. No placeholder used as a label. |
| Segmented choice | 2 or 3 options in a grey track with the selected one white. Used for bills and for the ikamet answer. |

## 7. Every page

Wireframes are at 360 px. `[ ]` is a button, `( )` a choice, `▢` a photo.

### 7.1 Rooms (`/`), the home

```
┌────────────────────────────────┐
│ ⌂ Hamkhooneh               TR │ top bar
│ Rooms in Istanbul             │ 26 px title
│ You can register ikamet at    │ 15 px, ink-2, one line of why
│ every room marked green.      │
│ [⚲ Area ▾] [Max rent ▾] [⚙ 2] │ chip row; opens the sheet
│ ▢▢▢▢▢▢▢▢▢▢▢▢▢▢▢▢▢▢▢▢▢▢▢▢▢▢▢▢ │
│ ▢        room photo 4:3      ▢ │
│ 12,000 TL / month      2 h ago│
│ Room in Beşiktaş · from 15 Feb│
│ (✓ Ikamet: name on lease) (♀) │
│ ───────────────────────────── │
│ next card …                   │
├────────────────────────────────┤
│ Rooms   Post   Requests   Me  │ bottom bar
└────────────────────────────────┘
```

- Default sort: newest first, rooms only.
- The filter sheet has: Area (district list), Max rent (number, TL), Women only (switch), "Only rooms where I can register ikamet" (switch, on by default when coming from the ikamet guide), then [Show N rooms] as the one button.
- Empty (0 rooms anywhere): "No rooms yet. The first ones come from the student groups this week." [Post a room] plus a grey link "What offices ask for ikamet". Empty after filters: "No room fits all of that." Then the near misses (up to 5) with what doesn't fit ("1,000 TL over your max"), plus [Clear filters].
- Signed-out visitors see the same page. The bottom bar shows; Post, Requests and Me ask for a login when tapped.

### 7.2 Room (`/r/[id]`), no JS

```
┌────────────────────────────────┐
│ ←                         ⇪  │ back, share (WhatsApp share link)
│▢▢▢▢▢▢▢▢▢▢▢▢▢▢▢▢▢▢▢▢▢▢▢▢▢▢▢▢▢▢│ full-bleed photo, swipe (scroll-snap), "1 / 5"
│ Room in Beşiktaş              │ 22 px
│ Near Boğaziçi, 15 min         │ 15 px grey (if given)
│ ───────────────────────────── │
│ ✓ Ikamet: your name can go    │ fact rows, ikamet first
│   on the lease                │
│   A lease in your name is the │
│   address proof offices take. │
│ ◷ Free from 15 February       │
│ ♀ Women only                  │
│ ₺ Bills extra, about 1,200 TL │
│ ───────────────────────────── │
│ (L) Leila                     │ host row
│     ✓ Phone verified          │
│ "Quiet flat, 2 min to metro…" │ the note, if any
│ ───────────────────────────── │
│ ⚠ Never pay before you see    │ one safety line, link to /safety
│   the room and meet in person.│
│ Report this room              │ grey link, 2 taps total
├────────────────────────────────┤
│ 12,000 TL / month  [Request]  │ fixed bar
└────────────────────────────────┘
```

- Copy link and Share on WhatsApp move into the share button (a link to `wa.me/?text=`, no JS). No other actions.
- Signed out: [Request] goes to login with `next`, then straight to the request page.
- Filled: the bar becomes "This room is taken" plus [See other rooms].
- Women-only and a man signed in: the bar says "Only women can request this room", with no button. The server still refuses (D5).

### 7.3 Request (`/r/[id]/request`), no JS

```
│ ← Room in Beşiktaş · 12,000 TL│
│ Message to Leila              │ 26 px
│ ┌───────────────────────────┐ │
│ │Hi Leila, I'm Sara. I'd    │ │ prefilled, editable
│ │like to move in on 15 Feb. │ │
│ └───────────────────────────┘ │
│ 🔒 Your number stays hidden    │ 15 px, ok colour
│   until you both say yes.     │
│ 4 of 5 requests left today    │ 13 px grey
│ [        Send request       ] │ fixed bottom
```

### 7.4 Login (`/login`), no JS

Step 1: "Your phone number" field (inputmode tel, "+90 5xx" hint), "First name" and "I am: woman / man / prefer not to say" shown only after the server learns it's a new number (today's behaviour), [Send code by WhatsApp]. Step 2: "Enter the 6-digit code we sent to +90 532 … 67", a big one-time-code field that submits itself at 6 digits, "Send a new code in 30 s". Nothing else on the page.

### 7.5 Post a room (`/post`): the 6 things, one screen

```
│ ← Post a room                 │
│ Photos                        │
│ [▢ + Add 3 to 8 photos     ]  │ big drop area; thumbnails after
│ Rent for this room            │
│ [ 12000          ] TL / month │
│ Bills  ( Included | Extra )   │ segmented
│ Area                          │
│ [ Beşiktaş               ▾ ]  │ select; closed areas flagged
│ Can they register ikamet here?│
│ ( ✓ Their name on the lease ) │ 3 big choices with one line each
│ ( Host gives a taahhütname  ) │
│ ( No ikamet at this address ) │
│ Free from                     │
│ [ 15 Feb 2027          📅 ]   │
│ Women only        [  switch ] │
│ By posting you confirm you    │ 13 px grey, replaces the checkbox
│ live there or rent it, and    │
│ are not an agent.             │
│ [          Post room        ] │ fixed bottom
```

- The required fields are photos (3 or more), rent, area, ikamet and the date. "Women only" defaults to off. University, commute, deposit, minimum stay, who lives there and the note move to "More details" on the edit page.
- The "not an agent" checkbox becomes the confirmation line above the button. The server still records the confirmation.

### 7.6 Your room (`/p/[id]`)

```
│ ← Your room                   │
│ ✓ Your room is live           │ 26 px, ok icon
│ ▢ thumb  Room in Beşiktaş     │
│          12,000 TL · 3 views  │
│ Share it in your groups       │
│ ┌───────────────────────────┐ │ the 5-line group post, EN|TR toggle
│ │Room in Beşiktaş …         │ │
│ └───────────────────────────┘ │
│ [ (WhatsApp) Share on WhatsApp]│ the one filled button
│ Copy text                     │ grey button
│ ───────────────────────────── │
│ Requests (2)               ›  │ row to /requests
│ Edit room                  ›  │
│ Mark as filled             ›  │
```

### 7.7 Requests (`/requests`)

Tabs "Received | Sent" (segmented). WhatsApp-style rows: avatar, name, "Room in Beşiktaş", the first line of the message, the time, a status chip (New, Accepted, Declined).

A received row expands in place (`<details>`, no JS) to the full message, the phone-verified line, and two buttons: [Accept] (filled) and [Decline] (grey). The "⋯" menu holds "Report Nazanin" and "Block Nazanin" (2 taps to report, D5).

Empty: "No requests yet. Share your room in your groups to get some." [Share my room]. For seekers: "You haven't sent a request yet." [See rooms].

### 7.8 Match (`/match/[id]`)

"You and Leila both said yes." Big avatar pair, the phone number, [Message on WhatsApp] (the one filled button, a wa.me link with a first line), the exact address if the host gave it, the safety line. At the bottom: grey "We moved in together" (records the success event) and "Report".

### 7.9 Me (`/me`)

```
│ Me                            │
│ (S) Sara                      │ avatar, tap to change photo
│     ✓ Phone verified          │
│ ───────────────────────────── │
│ University        Boğaziçi ›  │ rows
│ Student check     Get it   ›  │ one row → the upload page
│ Language          English  ›  │
│ ───────────────────────────── │
│ Your rooms                 ›  │ (if any)
│ Ikamet guide               ›  │
│ Staying safe               ›  │
│ Download my data           ›  │
│ Sign out                      │
│ Delete my account             │ red text, confirm on its own page
```

### 7.10 Guides (`/ikamet`, `/safety`)

Plain reading pages: 26 px title, 17 px body, numbered steps, a sources line. One button at the end: [See rooms with ikamet] (goes to `/?ikamet=1`).

### 7.11 Errors and 404

The top bar, one sentence of what happened, and one button back to Rooms. Already exists; restyled.

### 7.12 Operator (`/ops`)

Same functions, restyled with the new tokens. Not redesigned: one person uses it on a laptop.

## 8. Tap counts after the redesign (targets, to be measured)

| Path | Before | Target |
|---|---|---|
| D1 Sara: link → sent request (new user) | 6 | measured 6 (Request, gender choice, Send code, read the code (counted as 2), Send request) |
| D2 Ali: open → ready post text | 20 taps, about 67 s | measured 13 taps, about 53 s (estimate); the 10-tap target was missed because photos (2), the area list (2) and the date picker (2) count as taps |
| D5 report from a room | 2 | 2 |
| D5 report from the inbox | 2 | 2 (⋯ then Report) |

## 9. Build order (one PR each)

1. The plan (this file) plus PLAN.md updates for the cuts.
2. Tokens, the shell (top bar, bottom bar), the buttons, the fields, the chips, the sheet; the old font and the grey-blue ground removed.
3. Rooms home with the room card and the filter sheet; `/find` and `/alerts` redirect.
4. The room page, with the fixed bar, the share link and the photo strip.
5. Post with 6 things, Your room, Edit with "More details".
6. Request, Requests inbox, Match.
7. Login, Me, the guides, errors, the student check page, ops restyle.
8. Tests updated (D1 to D8 again), copy pass with humanizer, `impeccable detect`, the finish review, DESIGN.md rewritten.

## 10. Copy rules

- Buttons are a verb plus a thing: "Request this room", "Post room", "Send code by WhatsApp".
- One idea per sentence. No "seamless", "effortless", no exclamation marks except "It's a match".
- Every badge says what was checked: "Phone verified" means a code reached this number.
- Turkish strings get the native-speaker check (D7) after the copy pass.
