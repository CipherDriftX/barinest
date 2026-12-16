# Design

Recorded from the shipped build on 2026-12-16 (redesign v2, `docs/redesign.md`). It replaces the iteration 1 "notice board" look. Tokens live in `src/app.css`.

## Direction

The usual, done right. Aryan asked for patterns people already trust instead of an invented look ("steal like an artist, copy perfectly"). So the room page works like an Airbnb listing (photo first, facts with icons, a fixed bar with the price and one button). Home is the list, like Divar. Requests look like WhatsApp chat rows. The room photos carry the colour; the interface stays white and quiet around them.

## Palette

- Ground `#ffffff`, a grey surface `#f4f5f7` for chips, tracks and quiet buttons, a deeper grey `#e9ebef` for avatars and hover, and hairlines `#e4e6ea`.
- Field edges `#8f96a0`, at least 3:1 on white.
- Ink `#15171a`, with secondary text `#5d636e`.
- One action colour, orange `#c2410c` with white text. It is used for the one main button on a screen, the active tab and the request badge. The tint `#fff1e9` marks new items.
- The ikamet answer has three colours: green `#067647` on `#e7f6ec` (your name on the lease), amber `#93370d` on `#fef0c7` (taahhütname), grey (no ikamet). Green also marks real checks ("Phone verified").
- Errors, report and delete use red `#b42318`.
- Dark mode uses ground `#101215` with orange `#fb8a4c`, following the phone's setting.
- Never violet or lavender. Never a cream ground.

## Type

- One face: the phone's own system font (`system-ui`, Roboto, Segoe UI and so on). It costs 0 KB on slow 4G, covers every Turkish letter, and is what WhatsApp and the phone's own apps use. The brief earns this; the craft floor lists a platform sans as a display voice only as a default to justify.
- Sizes: 26 (page title), 20 (section), 18 (prices and names), 16 (body), 15 (secondary), 13 (chips and meta). Weights 400, 600 and 700.
- Prices use tabular figures.

## Components

- Buttons: one filled orange button per screen. Everything else is a grey button (`--bg-2`) or a text link. There are no outlined buttons. Buttons are at least 48 px tall with a 10 px radius.
- The fixed bar sits at the bottom with a soft top shadow. On the room page it holds the price on the left and Request on the right. On forms it holds the submit button. It always sits above the tab bar.
- The tab bar has 4 items (Rooms, Post, Requests, Me), with an icon above a 12 px label. It is hidden on pages opened from chat links.
- Room card: a full-width 4:3 photo (radius 12); then the price and time ago; then the area and the free-from date; then the ikamet chip and "Women only".
- Rows: lists divided by hairlines, never boxed. Each row is 56 px or taller, with an icon, a label and a value or chevron. Used on Me, Your room, the inbox and the match page.
- Facts: a 24 px icon with a line of text and an optional grey line under it.
- Chips are round, 13 px and 600, on one line.
- Choices: big choice rows (the selected one gets a dark 2 px edge), a segmented control (grey track, the selected part white), and a phone-style switch.
- Sheet: a `<dialog>` that slides up from the bottom (220 ms), with the content and one button. It is used for the room filters.
- Avatars are round, showing a photo or an initial.
- Icons are Tabler outline at a 1.8 stroke, plus the real WhatsApp mark. The mark is green on white, and white inside the orange button.
- The radius scale is 8, 10 and 12, plus full round for chips and avatars. Tap targets are 44 px or more.

## Desktop (900 px and up)

- A header replaces the tab bar: logo, Rooms, Requests, your name (or Sign in), the orange "Post a room" button and the language switch. A grey footer holds the guides.
- Home: the room cards sit in a grid, 2 columns from 640 px and 3 from 1100 px, in a 1200 px container.
- Room page, like Airbnb: one big photo and up to four small ones in a 440 px grid. Below it, the details sit on the left, and a sticky card on the right holds the price, Request, the phone-number promise and Share on WhatsApp. A phone gets the 640 px photo; a desktop gets the 1280 px one (`<picture>`).
- Post: the form on the left, with a "What happens next" panel in grey on the right.
- Settings-type pages (Your room, Requests, Me, Match) stay a 720 px column under the header.
- The fixed bottom bars become part of the page, and the filter sheet becomes a centred dialog (from 640 px).

## Rules

- Phone first at 360 px. The main action is always in the thumb zone.
- Pages opened from chat links (room, request, login) ship no framework JS.
- No boxes inside boxes, no kickers above headings, no fade-in on scroll, no testimonials, no invented numbers.
- One idea per screen. A screen gets a second filled button only if the first one is gone.
- The first room photo is the 640 px file, so the room page paints in about 1 s on slow 4G (D3 measured 1,028 ms LCP on 2026-12-16).
- `impeccable detect` returned nothing on 2026-12-16, on the rendered home, room, login, ikamet and safety pages at 360 px and on the source of every route and component.
