// Sign in with Google (OAuth 2.0 authorization code flow with PKCE). Free, one tap, no phone and no
// code to type (Aryan, 2026-12-16: Google only for now; the phone comes later).
// Env: GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET. Redirect URI: {ORIGIN}/auth/google/callback.
import { createHash, randomBytes } from 'node:crypto';
import { one, run, batch } from './db.ts';
import { longId, sha256, shortId } from './ids.ts';
import { createSession, type Gender } from './auth.ts';

const PENDING_MIN = 15;

export function googleReady(): boolean {
	return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
}

const b64url = (b: Buffer) => b.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

// Google compares this string with the one registered in Google Cloud, and the token exchange must
// repeat it exactly, so both routes build it here.
export function redirectUri(url: URL): string {
	return url.origin + '/auth/google/callback';
}

export function newPkce(): { state: string; verifier: string; challenge: string } {
	const verifier = b64url(randomBytes(32));
	return { state: b64url(randomBytes(16)), verifier, challenge: b64url(createHash('sha256').update(verifier).digest()) };
}

export function authUrl(redirect: string, state: string, challenge: string): string {
	const u = new URL('https://accounts.google.com/o/oauth2/v2/auth');
	u.searchParams.set('client_id', process.env.GOOGLE_CLIENT_ID!);
	u.searchParams.set('redirect_uri', redirect);
	u.searchParams.set('response_type', 'code');
	u.searchParams.set('scope', 'openid email profile');
	u.searchParams.set('state', state);
	u.searchParams.set('code_challenge', challenge);
	u.searchParams.set('code_challenge_method', 'S256');
	u.searchParams.set('prompt', 'select_account');
	return u.toString();
}

export type GoogleProfile = { sub: string; email: string; name: string };

// The ID token comes straight from Google's token endpoint over TLS, authenticated with our client
// secret, so its claims are trusted after the audience, issuer and expiry checks below.
export async function exchange(code: string, verifier: string, redirect: string): Promise<GoogleProfile | null> {
	const r = await fetch('https://oauth2.googleapis.com/token', {
		method: 'POST',
		signal: AbortSignal.timeout(8000),
		headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
		body: new URLSearchParams({
			code,
			code_verifier: verifier,
			client_id: process.env.GOOGLE_CLIENT_ID!,
			client_secret: process.env.GOOGLE_CLIENT_SECRET!,
			redirect_uri: redirect,
			grant_type: 'authorization_code'
		})
	});
	const j = (await r.json()) as { id_token?: string; error?: string };
	if (!j.id_token) {
		console.error('google token:', r.status, j.error); // for example invalid_client: a wrong key in the environment
		return null;
	}
	const c = JSON.parse(Buffer.from(j.id_token.split('.')[1], 'base64url').toString()) as {
		aud: string; iss: string; exp: number; sub: string; email?: string; email_verified?: boolean; given_name?: string; name?: string;
	};
	if (c.aud !== process.env.GOOGLE_CLIENT_ID || !['accounts.google.com', 'https://accounts.google.com'].includes(c.iss) || c.exp * 1000 < Date.now()) return null;
	if (!c.email || !c.email_verified) return null;
	// The first name is public on listings, so it never falls back to the full name or the email.
	const name = c.given_name?.trim() || c.name?.trim().split(/\s+/)[0] || 'Guest';
	return { sub: c.sub, email: c.email, name: name.slice(0, 40) };
}

export type SignIn = { kind: 'session'; token: string } | { kind: 'new'; token: string } | { kind: 'banned' };

// A known Google account gets a session. A new one waits in google_pending until /welcome has asked
// the one question we need.
export async function signIn(p: GoogleProfile): Promise<SignIn> {
	const u = (await one('SELECT id, email, banned_at FROM users WHERE google_sub = ?', p.sub)) as { id: string; email: string | null; banned_at: string | null } | undefined;
	if (u) {
		if (u.banned_at) return { kind: 'banned' };
		if (u.email !== p.email) await run('UPDATE users SET email = ? WHERE id = ?', p.email, u.id);
		return { kind: 'session', token: await createSession(u.id) };
	}
	const token = longId();
	const now = Date.now();
	await batch([
		['DELETE FROM google_pending WHERE expires_at < ?', new Date(now).toISOString()],
		['INSERT INTO google_pending (token, sub, email, name, expires_at) VALUES (?, ?, ?, ?, ?)', sha256(token), p.sub, p.email, p.name, new Date(now + PENDING_MIN * 60_000).toISOString()]
	]);
	return { kind: 'new', token };
}

export async function pendingSignup(token: string | undefined): Promise<{ sub: string; email: string; name: string } | null> {
	if (!token) return null;
	const row = await one('SELECT sub, email, name FROM google_pending WHERE token = ? AND expires_at > ?', sha256(token), new Date().toISOString());
	return (row as { sub: string; email: string; name: string } | undefined) ?? null;
}

// Creates the account and signs it in. Safe to run twice (a double tap): the second insert does
// nothing and both requests get a session for the same user. Null when the 15 minutes are over.
export async function finishSignup(token: string | undefined, gender: Gender, lang: string): Promise<string | null> {
	const p = await pendingSignup(token);
	if (!p) return null;
	await run(
		`INSERT INTO users (id, phone, email, google_sub, first_name, gender, lang, phone_verified_at) VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now')) ON CONFLICT DO NOTHING`,
		shortId(10),
		'google:' + p.sub,
		p.email,
		p.sub,
		p.name,
		gender,
		lang === 'tr' ? 'tr' : 'en'
	);
	const u = (await one('SELECT id, banned_at FROM users WHERE google_sub = ?', p.sub)) as { id: string; banned_at: string | null } | undefined;
	if (!u || u.banned_at) return null;
	const session = await createSession(u.id);
	await run('DELETE FROM google_pending WHERE sub = ?', p.sub);
	return session;
}
