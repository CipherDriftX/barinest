# Sign in with Google

Decided by Aryan on 2026-12-16: Google only for now, no phone, no cost. The phone comes back once there are users.

## How it works

1. `/login` shows one button. `GET /auth/google` sets the cookies `g_state`, `g_verifier` and `g_next` for 10 minutes and redirects to Google (authorization code flow with PKCE).
2. `GET /auth/google/callback` checks the state and trades the code for the profile. A known Google account gets a session, unless it is banned. A new one gets a `google_pending` row for 15 minutes and goes to `/welcome`. Every failure ends on `/login` with a message.
3. `/welcome` asks one question (Woman, Man or Other, for women-only rooms), creates the account and signs it in.

`src/lib/server/google.ts` holds all of it, and `tests/unit/google.test.ts` runs the routes against a fake Google.

## No phone yet

`users.phone` is required and unique, so a Google account stores the placeholder `google:<sub>` there. Nothing may show, export or message it. Check `hasPhone(phone)` first: without a phone there is no "Phone verified" badge and no WhatsApp message, and in a chat the person types the WhatsApp number they want to share (`chat.ts`); nobody's email is shown to another user. Messages to a Google account (a new request, an answer, a 48 h nudge, a room alert) go to its own email through `tell()` in `src/lib/server/contact.ts`, once `RESEND_API_KEY` and `EMAIL_FROM` are set. `phone_verified_at` is also filled, because the column is required, and it means nothing without a phone.

## Setup

1. Google Cloud, Google Auth Platform: create an OAuth client of type "Web application" with the redirect URI `https://barinest.vercel.app/auth/google/callback`. It must match exactly.
2. Vercel, project `barinest`, Production: add `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` and `OPERATOR_EMAILS`, then redeploy. New values reach only new deployments.
3. Consent screen, Audience: press "Publish app". Google says an app "In production" is open to anyone with a Google Account. In "Testing" it is limited to 100 listed test users. The same page says users don't need to be on that list when an app asks only for name, email and profile, as this one does, but that is not tested here. Source: support.google.com/cloud/answer/15549945, read 2026-12-17.
4. Consent screen, Branding: set the home page `https://barinest.vercel.app` and the privacy policy `https://barinest.vercel.app/privacy` (same domain as the home page). Google shows the app name and logo only after brand verification, and brand verification needs the privacy policy linked there: "The privacy policy must be visible to users, hosted within the same domain as your application's home page, and linked to on the OAuth consent screen". Source: developers.google.com/identity/protocols/oauth2/production-readiness/brand-verification and support.google.com/cloud/answer/13463073, read 2026-12-17.
