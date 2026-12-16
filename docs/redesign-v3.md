# Redesign v3: the pomegranate theme, light, dense, premium

Asked by Aryan on 2026-12-16 with the pomegranate logo (anar, `static/logo/`). His words: a theme, "ultra premium", light only, "like a 5000 dollars application rather than an AI slop". Keep the features and the core. More information on screen ("not as dense as Sahibinden, but not empty"). Engineer every step from the customer's side: what they want to see first, then next, then next.

The features, the flows, the D1 to D8 tests and the server rules stay. This changes look, density and order.

## 1. Brand

- Mark: the pomegranate from Aryan's image. Body and crown are filled; the highlight is a cut-out drop on the right. The colour is pomegranate red `#a3211f`, sampled from the image. Versions: the plain mark, white on a red tile (app icon, favicon), and red on ink `#15171a` (dark tile).
- Name: "Hamkhooneh" set next to the mark. The pomegranate is a Persian symbol of home and plenty, so it suits a home-finding app for Iranian students. No tagline under the logo.
- Light theme only. Dark mode is removed (`color-scheme: light`).

## 2. Palette (light)

| Role | Value | Use |
|---|---|---|
| Ground | `#ffffff` | Page |
| Ground 2 | `#f7f5f4` (neutral, the slightest warmth from the red) | Panels, the filter rail, the footer |
| Line | `#ebe7e5` | Hairlines |
| Ink | `#15171a` | Text (the logo's dark tile) |
| Ink 2 | `#5f6368` | Secondary text |
| Pomegranate | `#a3211f`, hover `#8a1b19` | Primary button, the mark, active nav, price emphasis |
| Pomegranate tint | `#fbeeed` | Selected filter, new badge, focus wash |
| Seed | `#e2574c` (the fruit's seeds, used rarely) | Small accents: the count dot, the progress line |
| Green | `#067647` on `#e7f6ec` | Ikamet with name on the lease; real checks |
| Amber | `#93370d` on `#fef0c7` | Taahhütname |

No violet, no cream ground, no gradients standing in for design.

## 3. Type

- The phone's system UI font for everything: 0 KB on slow 4G, and every Turkish letter.
- Headings and prices at 700 with tight tracking (-0.02em); numbers in tabular figures.
- Sizes: page titles 32 on desktop and 26 on phones, sections 20, card prices 17, body on dense cards 15, meta 13.

## 4. The customer's eyes, step by step

### Sara, room seeker (main)
1. She lands from a WhatsApp link on a room. Right away: the photo, the price, where it is, and **can I register ikamet here**. Then: when it's free, women-only or not, bills and deposit, who posted it and whether they are verified. Then: one Request button. Then: the safety line.
2. She opens the home (the list). Right away: how many rooms there are now, and how many allow ikamet, as real counts. Then: the filters she cares about (area, max rent, ikamet, women only) are visible as a row, not hidden. Then: each card shows enough to decide without opening it: price, area and neighbourhood, distance to a university, free-from date, the ikamet chip, women only, bills included or about how much, deposit, the host's verification, photo count and posted time.
3. She sends a request. Then she needs to know what happens next: the host gets it now, she gets a WhatsApp message when they answer, and she has 4 of 5 requests left today.
4. On Requests she sees each request's status at a glance: waiting, accepted (with the WhatsApp button), declined.

### Ali, host
1. Post: the 6 things, a live preview card of how the room will look, then "what happens next".
2. Your room: is it live, how many people saw it, how many requests (new), the share text, and one big Share on WhatsApp.
3. Requests: who, their message, verified or not, Accept or Decline in one tap.

## 5. Density rules

- Room card (list): a photo with a photo-count badge, then three lines:
  - price, and "bills incl." or "+~1,500 bills" when given;
  - neighbourhood and area, plus the university and minutes when given;
  - free from, women only, and the ikamet chip.

  Under them, a meta row: verified host, time posted, requests count when it's 1 or more.
- Desktop home: a filter rail on the left (area, max rent, ikamet, women only, with live counts) and the cards on the right, 3 columns. A summary line above the cards: "12 rooms · 9 with ikamet · 4 women only".
- Phone home: a filter chip row and a summary line, then cards with the same lines as desktop.
- Room page: a key-facts strip under the title (rent, bills, deposit, free from, minimum stay), shown as label-value pairs in a 2-column grid on phones and 4 columns on desktop. The ikamet block follows.
- Every number shown is real. A field the host didn't give is not shown; no "not given" filler.

## 6. Order of work (one PR each)

1. The logo files (SVG mark, tile, favicon, apple-touch-icon, og fallback), the palette tokens, light only.
2. Dense room card plus the home summary line and the desktop filter rail.
3. Room page key-facts strip and the brand polish.
4. Post: a live preview card.
5. Request sent: the "what happens next" panel. Requests: a status line per row.
6. Screens at 390 and 1440, `impeccable detect`, the finish review, DESIGN.md.

## 7. Status

- 2026-12-16 16:40: plan written.
- Step 1 done (PR "pomegranate theme"): `static/logo/mark.svg`, `tile.svg`, `tile-512.png`, `favicon.svg`, `apple-touch-icon.png`; tokens in `src/app.css`; dark mode removed. 
- Step 2 done (PR "dense cards"): room card shows price, bills and deposit, neighbourhood and university, free-from, the ikamet chip, women-only flag on the photo, photo count, host with check, open requests; the home has a real summary line and a sticky filter rail on desktop. 
- Step 3 done (PR "room key facts"): a key-facts grid (rent, bills, deposit, free from, minimum stay; only what was given), the ikamet answer as a tinted panel with a link to the guide. 
- Step 5 done (PR "request next steps"): after sending, a 3-step "what happens next" list and the requests left today; each sent request shows its state in words. 
- Step 4 done (PR "post preview"): on desktop the post page shows a live card of how seekers will see the room (photo, price, bills, area, date, ikamet, women only) above a compact "what happens next". 
- Step 6 done: `impeccable detect` 0 findings on home, room, login and ikamet at 390 px, home and room at 1440 px, and all source; DESIGN.md rewritten for v3.

## 8. Next: the home hero (asked 2026-12-16 20:04)

Aryan: the hero photo is "so random, just a shot of Istanbul"; take from Airbnb and others; make it incredible.

What strong home pages do (Airbnb, Booking, Badi): the first screen *is the product*. Airbnb leads with the search bar, not a postcard. Badi shows a phone with real profiles. So the photo goes, and the hero shows BARINEST working.

Build:
1. Left: the h1 "Rooms in Istanbul", one line of lede, then a large search bar (Airbnb-style, one pill on desktop, stacked on a phone): Area (district select) | Max rent | "Ikamet only" switch | red search button. It submits the same GET form as the filter rail (`/?near=&budget=&ikamet=1`). It replaces the 3-step list, which moves under the bar as one muted line.
2. Right (desktop only): a composed product scene in HTML and CSS, not a photo:
   - an example room card (photo, price 12,000 TL, "Ikamet: name on lease" chip) tilted 0 degrees and sitting flat;
   - behind it, offset up and right, a smaller "Request" card showing the prefilled message ("Hi Elif, I'm Sara…") with a lock line "Number hidden until you both say yes";
   - in front, bottom left, a green WhatsApp pill: "It's a match · Message Elif".
   All three are labelled as an example (one small "Example" tag on the group). Soft shadow, 16 px radius, no gradients.
3. Motion: the three pieces settle in once (translate only, staggered 80 ms), never fading content.
4. Phone: the scene is hidden; the search bar sits under the title, full width.
5. Remove `istanbul-skyline` from the hero; keep it only as the share-image photo. Keep the credits line while any city photo is used.

Check: 1440 and 390 screenshots, no gap under the hero, e2e 12/12, impeccable detect 0.
