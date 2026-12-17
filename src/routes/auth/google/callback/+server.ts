import type { RequestHandler } from './$types';
import { redirect } from '@sveltejs/kit';
import { exchange, googleReady, redirectUri, signIn, type GoogleProfile } from '#lib/server/google.ts';
import { sessionCookie } from '#lib/server/auth.ts';
import { safeNext } from '#lib/server/next.ts';

// Step 2: Google sends the person back here. Every way this can fail ends on /login with a message.
export const GET: RequestHandler = async ({ url, cookies }) => {
	const state = cookies.get('g_state');
	const verifier = cookies.get('g_verifier');
	const next = safeNext(cookies.get('g_next'));
	for (const name of ['g_state', 'g_verifier', 'g_next']) cookies.delete(name, { path: '/auth/google' });
	const back = (e: 'cancelled' | 'google' | 'banned') => redirect(303, `/login?e=${e}&next=${encodeURIComponent(next)}`);

	// No match means the 10 minutes are over, or this link wasn't started in this browser.
	if (!googleReady() || !state || !verifier || url.searchParams.get('state') !== state) back('google');
	if (url.searchParams.get('error') === 'access_denied') back('cancelled');
	const code = url.searchParams.get('code');
	let profile: GoogleProfile | null = null;
	try {
		if (code) profile = await exchange(code, verifier!, redirectUri(url));
	} catch (e) {
		console.error('google sign-in:', e);
	}
	if (!profile) return back('google');

	const r = await signIn(profile);
	if (r.kind === 'banned') return back('banned');
	if (r.kind === 'new') {
		cookies.set('g_pending', r.token, { path: '/', httpOnly: true, sameSite: 'lax', secure: url.protocol === 'https:', maxAge: 900 });
		redirect(303, '/welcome?next=' + encodeURIComponent(next));
	}
	cookies.set('s', r.token, sessionCookie(url));
	redirect(303, next);
};
