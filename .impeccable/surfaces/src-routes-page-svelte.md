---
version: 1
slug: "src-routes-page-svelte"
primary_target: "src/routes/+page.svelte"
related_targets: ["src/routes/r","src/routes/post","src/routes/requests","src/routes/me"]
---

Scope: every user-facing page of Hamkhooneh (rooms home, room, request, login, post, your room, requests, match, me, guides, errors); ops restyled only.
Mode: Operate (the room page is the decision screen of a marketplace).
Audience and job: see PRODUCT.md. Plan with every page: docs/redesign.md. Flow: docs/redesign-flow.html.
Constraints: 360 px first; chat-link pages ship no framework JS; EN and TR for every string; no fake data; D1 to D8 tests stay green.

## Direction contract

THESIS: A room app that behaves like the apps students already trust. Airbnb's photo-first room page, Divar's list as the home, WhatsApp's inbox rows. It refuses the landing-page look: no choice cards, no boxed sections, no display type.

OWN-WORLD: White ground, hairline rows instead of cards, the room photos carry the colour. One orange (#C2410C) button per screen. Green, amber and grey chips answer the ikamet question. The phone's system font, Tabler line icons, a fixed bottom bar with price and Request.

STORY: Sara taps a link in a group, sees the photo, the rent and whether she can register ikamet, taps Request, verifies her phone, sends a prefilled message. Ali posts 6 things and shares the ready text. They accept, get each other's WhatsApp, and move in.

FIRST VIEWPORT: Home shows the title "Rooms in Istanbul", one line on ikamet, a chip row of filters and the first room photo with its price. Room page: a full-bleed photo, the title, the ikamet fact first, and the fixed bar with price and [Request] always visible.

FORM: The usual (category standard), executed at full fidelity; reference products Airbnb (listing), Divar (list), WhatsApp (inbox). seed: none (pinned) "we have to steal like an artist, copy perfectly, not just invent our own stuff - we need something people use and its PERFECTLY WORKING"

FINISH: "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
