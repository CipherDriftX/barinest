# Hamkhooneh

Rooms and flatmates for students in Istanbul. Every room says whether you can register your ikamet there, and phone numbers stay hidden until both people accept. See `PLAN.md` for the goal and the Definition of Done, `docs/loop-log.md` for where it stands, and `docs/pages.md` for every page.

## Run it

Needs Node 22.17 or newer (uses the built-in `node:sqlite`).

```sh
npm install
npm run dev                 # http://localhost:5173, codes land in the dev outbox
npm test                    # unit tests: safety rules, i18n parity, group post text
npm run test:e2e            # builds, then runs the Definition of Done scenarios on a fresh DB
```

Production:

```sh
npm run build
DATA_DIR=/var/lib/hamkhooneh ORIGIN=https://your.host BODY_SIZE_LIMIT=64M \
OPERATOR_PHONES=+90... WHATSAPP_TOKEN=... WHATSAPP_PHONE_ID=... WHATSAPP_OTP_TEMPLATE=... \
node build
```

`DATA_DIR` holds the SQLite file and uploaded photos, so it needs a persistent disk. Without a WhatsApp account, production refuses to send login codes instead of pretending. For a staging run, `DEV_OUTBOX=1` puts codes in the operator console.

## Layout

- `src/lib/server/`: database and migrations, phone login, listings, requests and the safety rules, alerts, photos, operator queries
- `src/lib/i18n/`: every string in English and Turkish
- `src/routes/`: one folder per page (P0 is `r/[id]`, P17 is `ops`)
- `tests/unit/`, `tests/e2e/`: unit tests and the scenario tests
