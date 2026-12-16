// Sign in with Google (OAuth 2.0 authorization code flow with PKCE). Free, one tap, no phone and no
// code to type (Aryan, 2026-12-16: Google only for now; the phone comes later).
// Env: GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET. Redirect URI: {ORIGIN}/auth/google/callback.
import { createHash, randomBytes } from 'node:crypto';

export function googleReady(): boolean {
	return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
}

const b64url = (b: Buffer) => b.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

export function newPkce(): { state: string; verifier: string; challenge: string } {
	const verifier = b64url(randomBytes(32));
	return { state: b64url(randomBytes(16)), verifier, challenge: b64url(createHash('sha256').update(verifier).digest()) };
}

export function authUrl(redirectUri: string, state: string, challenge: string): string {
	const u = new URL('https://accounts.google.com/o/oauth2/v2/auth');
	u.searchParams.set('client_id', process.env.GOOGLE_CLIENT_ID!);
	u.searchParams.set('redirect_uri', redirectUri);
	u.searchParams.set('response_type', 'code');
	u.searchParams.set('scope', 'openid email profile');
	u.searchParams.set('state', state);
	u.searchParams.set('code_challenge', challenge);
	u.searchParams.set('code_challenge_method', 'S256');
	u.searchParams.set('prompt', 'select_account');
	return u.toString();
}

export type GoogleProfile = { sub: string; email: string; name: string; picture: string | null };

// The ID token comes straight from Google's token endpoint over TLS, authenticated with our client
// secret, so its claims are trusted after the audience, issuer and expiry checks below.
export async function exchange(code: string, verifier: string, redirectUri: string): Promise<GoogleProfile | null> {
	const r = await fetch('https://oauth2.googleapis.com/token', {
		method: 'POST',
		signal: AbortSignal.timeout(8000),
		headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
		body: new URLSearchParams({
			code,
			code_verifier: verifier,
			client_id: process.env.GOOGLE_CLIENT_ID!,
			client_secret: process.env.GOOGLE_CLIENT_SECRET!,
			redirect_uri: redirectUri,
			grant_type: 'authorization_code'
		})
	});
	const j = (await r.json()) as { id_token?: string };
	if (!j.id_token) return null;
	const c = JSON.parse(Buffer.from(j.id_token.split('.')[1], 'base64url').toString()) as {
		aud: string; iss: string; exp: number; sub: string; email?: string; email_verified?: boolean; given_name?: string; name?: string; picture?: string;
	};
	if (c.aud !== process.env.GOOGLE_CLIENT_ID || !['accounts.google.com', 'https://accounts.google.com'].includes(c.iss) || c.exp * 1000 < Date.now()) return null;
	if (!c.email || !c.email_verified) return null;
	return { sub: c.sub, email: c.email, name: (c.given_name ?? c.name ?? c.email.split('@')[0]).slice(0, 40), picture: c.picture ?? null };
}
