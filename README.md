# Hamkhooneh

Rooms and flatmates for students in Istanbul. Every room says whether you can register your ikamet there, and phone numbers stay hidden until both people accept. See `PLAN.md` for the goal and the Definition of Done, `docs/loop-log.md` for where it stands, and `docs/pages.md` for every page.

## Run it

Needs Node 22.17 or newer. The database is SQLite through libSQL: a local file in development and tests, Turso in production. Photos are stored in the same database.

```sh
npm install
npm run dev                 # http://localhost:5173, codes land in the dev outbox
npm test                    # unit tests: safety rules, i18n parity, group post text
npm run test:e2e            # builds, then runs the Definition of Done scenarios on a fresh DB
```

### Production on Vercel

The build switches to `@sveltejs/adapter-vercel` when `VERCEL=1` is set, which Vercel does. Functions run in `dub1` (Dublin), next to the database.

1. Connect a Turso database in Dublin: `npx vercel integration add tursocloud/database --billing-plan starter --meta region=dub1 -e production`. The Marketplace has no Frankfurt. This sets `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN`. Give Production and Preview separate databases, so a preview can't write into real data.
2. Set `GOOGLE_MAPS_API_KEY` (Geocoding API, Places API (New) and Routes API enabled; restrict it to those three APIs). Each room's walking times are computed once when it is posted or edited and stored in `listing_places`. Without a key no times are shown.
3. Set `CRON_SECRET` (any long random string) and `OPERATOR_PHONES`. Once the Meta account exists, also set `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_ID` and `WHATSAPP_OTP_TEMPLATE`.
4. Telegram login: create a bot with @BotFather, then set `TELEGRAM_BOT_TOKEN`, `TELEGRAM_BOT_USERNAME` and `TELEGRAM_WEBHOOK_SECRET`. After deploying, point the bot at the site once: `curl -H "Authorization: Bearer $CRON_SECRET" https://<site>/api/telegram/setup`.
5. Deploy. The schema is created on the first request. `vercel.json` runs the 48 h host nudge once a day.

Never set `DEV_OUTBOX=1` on a public deployment: it shows login codes in the operator console. Without a WhatsApp account, production refuses to send login codes instead of pretending, so nobody can log in until it exists.

Request bodies are capped at 4.5 MB on Vercel. Phones shrink photos before upload (`src/lib/shrink.ts`), and the e2e tests run with the same cap.

### Production on a plain Node server

```sh
npm run build
DATA_DIR=/var/lib/hamkhooneh ORIGIN=https://your.host BODY_SIZE_LIMIT=4500000 \
OPERATOR_PHONES=+90... WHATSAPP_TOKEN=... WHATSAPP_PHONE_ID=... WHATSAPP_OTP_TEMPLATE=... \
node build
```

Without `TURSO_DATABASE_URL`, the database is a file in `DATA_DIR`, which then needs a persistent disk. The nudge runs hourly in the process.

## Layout

- `src/lib/server/`: database and migrations, phone login, listings, requests and the safety rules, alerts, photos, operator queries
- `src/lib/i18n/`: every string in English and Turkish
- `src/routes/`: one folder per page (P0 is `r/[id]`, P17 is `ops`)
- `tests/unit/`, `tests/e2e/`: unit tests and the scenario tests
