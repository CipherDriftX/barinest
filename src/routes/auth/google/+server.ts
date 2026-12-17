import type { RequestHandler } from './$types';
import { redirect } from '@sveltejs/kit';
import { authUrl, googleReady, newPkce, redirectUri } from '#lib/server/google.ts';
import { safeNext } from '#lib/server/next.ts';

// Step 1: remember where to return and the PKCE secrets for 10 minutes, then go to Google.
export const GET: RequestHandler = ({ url, cookies, locals }) => {
	const next = safeNext(url.searchParams.get('next'));
	if (locals.user) redirect(303, next);
	if (!googleReady()) redirect(303, '/login?next=' + encodeURIComponent(next));
	const { state, verifier, challenge } = newPkce();
	// 'lax' still sends these when Google redirects back, because that is a top-level GET.
	const opts = { path: '/auth/google', httpOnly: true, sameSite: 'lax' as const, secure: url.protocol === 'https:', maxAge: 600 };
	cookies.set('g_state', state, opts);
	cookies.set('g_verifier', verifier, opts);
	cookies.set('g_next', next, opts);
	redirect(303, authUrl(redirectUri(url), state, challenge), { external: ['https://accounts.google.com'] });
};
