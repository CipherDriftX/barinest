# Google sign-in: build notes (branch feat/google-signin)

Asked by Aryan 2026-12-16: Google only for now, no phone, no cost. Phone comes later.

Done: `src/lib/server/google.ts` (PKCE, authUrl, exchange), migration 7 (users.email, users.google_sub, google_pending).

To build:
1. `src/lib/server/next.ts`: move `safeNext` out of the login route and reuse it.
2. `/auth/google` (GET): PKCE, cookies g_state, g_verifier, g_next (httpOnly, sameSite lax, 10 min), redirect to Google. Same redirect_uri string here and in exchange().
3. `/auth/google/callback`: handle ?error=access_denied and a throwing exchange() by redirecting to /login with a message. Known google_sub: check banned_at, createSession, cookie 's', redirect. New: google_pending row (15 min), cookie g_pending, redirect /welcome. Delete g_* cookies.
4. `/welcome`: name from Google, one gender choice, Continue. Creates the user with phone = 'google:<sub>' (placeholder, never shown), email, google_sub, phone_verified_at = now.
5. Login page: Google button; phone form only when devDelivery() (e2e uses it). DEV_OUTBOX is not set on production (checked 2026-12-17).
6. auth.ts: hasPhone(phone); isOperator also reads OPERATOR_EMAILS against user.email.
7. No false badge: listings.ts toPublicAll selects phone and sets phone_verified only when hasPhone; gate badge.phone on requests (line 54) and me (line 42); add an honest "Google account" badge, EN and TR.
8. Guard every send('whatsapp', phone) with hasPhone: requests.ts lines 70 and 138, alerts.ts lines 59 and 77.
9. Match: select email in matchFor; mailto when the other side has no phone, never wa.me/google:. Add email to the me/data export.
10. Strings EN+TR, unit test for exchange() with a stubbed fetch, .env.example + README (GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, OPERATOR_EMAILS), svelte-check, npm test, test:e2e, ship.

Aryan's setup after shipping: Google Cloud OAuth client, type Web application, redirect URI https://barinest.vercel.app/auth/google/callback, add both keys to Vercel project barinest, check the consent screen publishing status (Testing may limit sign-in to listed test users; unverified).
