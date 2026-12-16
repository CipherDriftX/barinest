# Roommate Finder for Iranian Students

Idea saved 2026-12-16. Decision the same day: we build it, together with the Money Exchange WhatsApp Agent.

Original pitch in my own words: `pitch.txt`.

Name: not final. Repo name is hamkhooneh. Candidates discussed 2026-12-16: Hamkhooneh (Persian for roommate, Persian only) and BoşOda (Turkish for "spare room", same method as SpareRoom, works for Iranians and Turks).

## The problem

- Iranian students in Istanbul ask for roommates in WhatsApp groups all day. The groups are noisy and full of strangers.
- The ikamet (residence permit) needs a registered address. Without a roommate, a student pays a lot for a dorm or a pansiyon, or lives somewhere unsafe. It is worse for women.
- Splitting a 30-35k TL kira house between 3 people is about 11.7k TL each (35k / 3).
- My own case: I found 2 roommates through friends, not through WhatsApp. Without them I would still be in a pansiyon or lost in the city.

## The goal

Solve this for Iranians. Money is not the goal. Even 10 dollars a month is too much for students who struggle, so it stays fully free for them.

One number measures success: how many people found a roommate or a home through it.

## The product

- An app in Persian with three choices: I have a room, I need a room, I need a roommate.
- WhatsApp is the engine. Each listing goes out to the groups with a link back to the app. Replies land in the app.
- Trust is the core. I found my roommates through friends, so the app must make a stranger feel like a friend of a friend: verified profile, same university, mutual contacts, women-only rooms.
- Ikamet check for each address: can you register your residence there? Reported in 2026: Istanbul's closed-neighborhood rule was lifted in June 2026, except Fatih and Esenyurt ([Türkiye Today](https://www.turkiyetoday.com/nation/turkiye-reportedly-removes-neighborhood-restrictions-for-foreign-residents-3221437)). I found no official statement, so confirm with Göç İdaresi before showing it in the app.

## Why it can win

- Turkish roommate apps exist ([Roombadi](https://bouncewatch.com/company/roombadi), [Odakiraliyorum](https://www.producthunt.com/posts/odakiraliyorum-com), [OdaNet](https://apps.apple.com/us/app/odanet/id6758238752), [Ev Arkadaşım](https://apps.apple.com/tr/app/ev-arkada%C5%9F%C4%B1m/id6502265681?l=tr)), but they have almost no users. Ev Arkadaşım has 12 App Store ratings. Iranians do not use them, and most Turks do not either.
- The groups win today only because the people are there.
- Nobody has the whole loop: a Persian app, ikamet-ready addresses and distribution through the groups. Using the groups fills an empty app on day one.
- Whoever owns the listings and the group admins wins, and nobody owns them now. A monopoly among Iranians in Istanbul is realistic.

## WhatsApp rule (do not break)

- No bot that auto-posts into dozens of groups. WhatsApp bans bulk messaging, automated messaging and unofficial clients ([FAQ](https://faq.whatsapp.com/5957850900902049/?locale=en_US), [messaging guidelines](https://www.whatsapp.com/legal/messaging-guidelines?lang=en)). The number gets banned, and group admins kick spammers anyway.
- Instead: partner with 10 to 20 group admins, who post a daily digest or let us post.
- Add a one-tap "share to WhatsApp" button so users post their own listing with the link.

## Test before building (no code)

1. Make a Google Form in Persian: I have a room, I need a room, I need a roommate.
2. Ask 3 or 4 group admins to post it.
3. Match people by hand for 2 weeks.
4. Count the matches. With 5 to 10 real matches, build the app around exactly what those people needed.

## Later, only if we want it

The same playbook for other foreign student groups and other cities. If money ever comes, it comes from landlords and agents, never from students.

## Unknown

- How many Iranian students live in Istanbul. Check the YÖK foreign student statistics.
