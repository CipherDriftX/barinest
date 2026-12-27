# Design

Recorded from the shipped build on 2026-12-16 (redesign v3, `docs/redesign-v3.md`, on top of v2, `docs/redesign.md`). Tokens live in `src/app.css`.

## Direction

The pomegranate theme, light only. The layout patterns stay the ones students already trust (an Airbnb-style room page, a Divar-style list, a WhatsApp-style chat with the room pinned on top, like classifieds sites). The brand is Aryan's pomegranate mark: a Persian symbol of home and plenty, drawn in one pomegranate red. Screens carry enough information to decide without clicking (v3), but stop well short of classifieds clutter.

## Brand

- Mark: `static/logo/mark.svg` (red fruit with a white highlight), `tile.svg` (white fruit on a red tile, also `favicon.svg`), `tile-512.png` and `apple-touch-icon.png`. Drawn from Aryan's image; the red is sampled from it.
- The mark sits at 32 px next to the wordmark "BARINEST" (700, letter-spacing 0.08em). The tagline "Find your place. Make it home." sits in the footer and on the share image (`static/og-default.jpg`, 1200 x 630, skyline photo on the right).

## Palette

Light only (`color-scheme: light`, no dark mode).

- Ground `#ffffff`, panels and footer `#f7f5f4`, deeper `#eeeae8`, hairlines `#ebe7e5`.
- Ink `#15171a` (the logo's dark tile), secondary `#5f6368`, field edges `#8f96a0`.
- Pomegranate `#a3211f` (hover `#8a1b19`, white text about 7:1) for the one main button, active nav, the women-only flag and focus rings; tint `#fbeeed` for avatars and new items. Seed red `#e2574c` is reserved for tiny accents.
- Ikamet: green `#067647` on `#e7f6ec` (name on the lease), amber `#93370d` on `#fef0c7` (taahhütname), grey (no ikamet). Green also marks real checks.
- Errors, report and delete: `#b42318`.
- Never violet, never a cream ground, no gradients.

## Type

- One face: the phone's own system font (`system-ui`, Roboto, Segoe UI and so on). It costs 0 KB on slow 4G, covers every Turkish letter, and is what WhatsApp and the phone's own apps use. The brief earns this; the craft floor lists a platform sans as a display voice only as a default to justify.
- Sizes: 26 (page title), 20 (section), 18 (prices and names), 16 (body), 15 (secondary), 13 (chips and meta). Weights 400, 600 and 700.
- Prices use tabular figures.

## Components

- Buttons: one filled pomegranate button per screen. Everything else is a grey button (`--bg-2`) or a text link. There are no outlined buttons. Buttons are at least 48 px tall with a 10 px radius.
- The fixed bar sits at the bottom with a soft top shadow. On the room page it holds the price on the left and Request on the right. On forms it holds the submit button. It always sits above the tab bar.
- The tab bar has 4 items (Rooms, Post, Messages, Me), with an icon above a 12 px label. It is hidden on pages opened from chat links and in an open chat.
- Room card (dense, v3): a 4:3 photo (radius 12) with a photo-count badge and a women-only flag; the price with time ago; bills and deposit when given; neighbourhood, area and the university commute; the free-from date; the ikamet chip; a footer row with the host and a check, and how many people wrote when it is 1 or more. Empty fields are left out.
- Room page key facts: a hairline grid of label and value (rent, bills, deposit, free from, minimum stay), 2 columns on a phone and one row on desktop. The ikamet answer follows as a tinted panel (green, amber or grey).
- Home summary: one line of real counts ("12 rooms · 9 with ikamet · 4 women only"); with filters on, the fit count.
- Post page (desktop): a live preview card of the room as seekers will see it, above a compact "what happens next".
- Chat: the person on top, then the room with its price, then the messages (yours in the pomegranate tint on the right, theirs in grey on the left, `dir="auto"` for Persian), then the WhatsApp step in grey, then the message field with the one filled button. On a phone it fills the screen and follows the keyboard.
- Rows: lists divided by hairlines, never boxed. Each row is 56 px or taller, with an icon, a label and a value or chevron. Used on Me, Your room, the message list and the match page.
- Facts: a 24 px icon with a line of text and an optional grey line under it.
- Chips are round, 13 px and 600, on one line.
- Choices: big choice rows (the selected one gets a dark 2 px edge), a segmented control (grey track, the selected part white), and a phone-style switch.
- Sheet: a `<dialog>` that slides up from the bottom (220 ms), with the content and one button. It is used for the room filters.
- Avatars are round, showing a photo or an initial.
- Icons are Tabler outline at a 1.8 stroke, plus the real WhatsApp mark. The mark is green on white, and white inside the red button.
- The radius scale is 8, 10 and 12, plus full round for chips and avatars. Tap targets are 44 px or more.

## Desktop (900 px and up)

- A header replaces the tab bar: logo, Rooms, Messages, your name (or Sign in), the red "Post a room" button and the language switch. A grey footer holds the guides.
- Home: a sticky filter rail on the left (area, max rent, ikamet only, women only), and the room cards in a grid on the right, 2 columns from 640 px and 3 from 1180 px, in a 1200 px container.
- Room page, like Airbnb: one big photo and up to four small ones in a 440 px grid. Below it, the details sit on the left, and a sticky card on the right holds the price, Request, the phone-number promise and Share on WhatsApp. A phone gets the 640 px photo; a desktop gets the 1280 px one (`<picture>`).
- Post: the form on the left, with a "What happens next" panel in grey on the right.
- Messages: the list (360 px) on the left, the open chat on the right, no footer.
- Settings-type pages (Your room, Me, Match) stay a 720 px column under the header.
- The fixed bottom bars become part of the page, and the filter sheet becomes a centred dialog (from 640 px).

## Home sections (2026-12-17)

Aryan asked for more layout, then for less empty space, and for the product's own words. The home is a stack of full-width bands, content in the 1200 px wrap:

1. Hero on warm grey: "Find a room or roommates in Istanbul", `clamp(2.125rem, ..., 3.5rem)`, -0.035em, and the drawn scene on desktop.
2. The list: tabs Rooms / Roommates (anchored at `#list`, so switching keeps the list in view), filters and cards.
3. One grey band, two columns on desktop: How BARINEST works (three red numerals) and the four safety rules.
4. Roommates on ink (`--ink`), rooms tab only, with a white "Find roommates" button.
5. A column footer on desktop: mark and tagline, then Find, Post and Guides. The last band meets it with no white strip.

The hero card uses a real room photo, `static/img/hero-room.webp`: Mitchell Luo on Unsplash (https://unsplash.com/photos/-bujWNpNegs, Unsplash License, free, credit not required). Our mark sits on it in a white pill, bottom left, like a trademark.

Bands: 40 px padding on a phone, 64 px on desktop. Ikamet is one fact on every card and a filter, not the headline: most seekers never had a room without it.

Words: the tab is "Roommates" (TR "Ev arkadaşı"), the ad is a "roommate ad" ("ev arkadaşı ilanı"), and every button for it says "rent together" ("Find people to rent with", "I need people to rent a flat with"), so someone with a spare room picks "Post a room" instead. Students say roommate and ev arkadaşı; SpareRoom calls the same thing "Buddy ups" (its "Flatmates" tab lists people who need a room), Whomie says "Find Housemates & Rental Rooms" (read 2026-12-17). Never "team-up" in the interface.

## Rules

- Phone first at 360 px. The main action is always in the thumb zone.
- Pages opened from chat links (room, request, login) ship no framework JS.
- No boxes inside boxes, no kickers above headings, no fade-in on scroll, no testimonials, no invented numbers.
- One idea per screen. A screen gets a second filled button only if the first one is gone.
- The first room photo is the 640 px file, so the room page paints in about 1 s on slow 4G (D3 measured 1,028 ms LCP on 2026-12-16).
- `impeccable detect` returned nothing on 2026-12-16, on the rendered home, room, login, ikamet and safety pages at 360 px and on the source of every route and component.
