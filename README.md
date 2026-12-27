# BARINEST

Rooms and flatmates for students in Istanbul. Every room says whether you can register your ikamet there, people chat on the site, and phone numbers stay hidden until both share theirs. See `PLAN.md` for the goal and the Definition of Done, `docs/loop-log.md` for where it stands, and `docs/pages.md` for every page.

## Run it

Needs Node 22.17 or newer. The database is SQLite through libSQL: a local file in development and tests, Turso in production. Photos are stored in the same database.

```sh
npm install
npm run dev                 # http://localhost:5173, phone form for local use, codes land in the dev outbox
npm test                    # unit tests: safety rules, i18n parity, group post text
npm run test:e2e            # builds, then runs the Definition of Done scenarios on a fresh DB
```

### Production on Vercel

The build switches to `@sveltejs/adapter-vercel` when `VERCEL=1` is set, which Vercel does. Functions run in `dub1` (Dublin), next to the database.

1. Connect a Turso database in Dublin: `npx vercel integration add tursocloud/database --billing-plan starter --meta region=dub1 -e production`. The Marketplace has no Frankfurt. This sets `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN`. Give Production and Preview separate databases, so a preview can't write into real data.
2. Set `GOOGLE_MAPS_API_KEY` (Geocoding API, Places API (New) and Routes API enabled; restrict it to those three APIs). Each room's walking times are computed once when it is posted or edited and stored in `listing_places`. Without a key no times are shown.
3. Set up sign-in: in Google Cloud, create an OAuth client of type "Web application" with the redirect URI `https://<host>/auth/google/callback`. Set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`. Details are in `docs/google-signin.md`.
4. Set `CRON_SECRET` (any long random string) and `OPERATOR_EMAILS` (the Google accounts that may open `/ops`, comma-separated). Once the Meta account exists, also set `WHATSAPP_TOKEN` and `WHATSAPP_PHONE_ID`.
5. Set up email: verify your domain in Resend, then set `RESEND_API_KEY` and `EMAIL_FROM` (an address on that domain). Without them, nobody hears about a new request or an answer until they open the site.
6. Set `DATA_CONTROLLER` (the person or company responsible for the data under KVKK) and `CONTACT_EMAIL` (where people write about their data). `/privacy` shows them; without them it leaves both lines out. Google's consent screen needs the `/privacy` link for the app name and logo to show.
7. Deploy. The schema is created on the first request. `vercel.json` runs the 48 h host nudge and the data cleanup (`housekeep.ts`) once a day.

Sign-in is "Continue with Google" only. Without the two Google keys the login page says that sign-in opens soon. The phone form is for development and tests. Never set `DEV_OUTBOX=1` on a public deployment: it brings the phone form back and shows its codes in the operator console.

Request bodies are capped at 4.5 MB on Vercel. Phones shrink photos before upload (`src/lib/shrink.ts`), and the e2e tests run with the same cap.

### Production on a plain Node server

```sh
npm run build
DATA_DIR=/var/lib/barinest ORIGIN=https://your.host BODY_SIZE_LIMIT=4500000 \
GOOGLE_CLIENT_ID=... GOOGLE_CLIENT_SECRET=... OPERATOR_EMAILS=you@gmail.com \
node build
```

Without `TURSO_DATABASE_URL`, the database is a file in `DATA_DIR`, which then needs a persistent disk. The nudge runs hourly in the process.

## Layout

- `src/lib/server/`: database and migrations, Google sign-in and sessions, listings, who may write to whom (`requests.ts`), the chat (`chat.ts`), alerts, photos, operator queries
- `src/lib/i18n/`: every string in English and Turkish
- `src/routes/`: one folder per page (P0 is `r/[id]`, P17 is `ops`)
- `tests/unit/`, `tests/e2e/`: unit tests and the scenario tests
