import type { Handle, ServerInit } from '@sveltejs/kit/hooks';
import { redirect } from '@sveltejs/kit';
import { userFromSession, isOperator } from '#lib/server/auth.ts';
import { isLang } from '#lib/i18n/index.ts';
import { longId } from '#lib/server/ids.ts';
import { nudgeHosts } from '#lib/server/alerts.ts';
import { housekeep } from '#lib/server/housekeep.ts';

export const init: ServerInit = async () => {
	// One gentle nudge per request after 48 h without an answer (P9). Serverless functions don't
	// stay alive between requests, so on Vercel a daily cron calls /api/cron/nudge instead.
	if (process.env.VERCEL) return;
	const origin = process.env.ORIGIN ?? 'http://localhost:3000';
	setInterval(() => void nudgeHosts(origin).then(() => housekeep()).catch((e) => console.error('nudge', e)), 3_600_000).unref();
};

const YEAR = 60 * 60 * 24 * 365;

export const handle: Handle = async ({ event, resolve }) => {
	const { url, cookies, request } = event;

	// Language switch: ?lang=tr sets the cookie, then the clean URL loads (rule 7, remembered).
	const q = url.searchParams.get('lang');
	if (isLang(q)) {
		cookies.set('lang', q, { path: '/', maxAge: YEAR, httpOnly: false, sameSite: 'lax' });
		url.searchParams.delete('lang');
		redirect(303, url.pathname + (url.search || ''));
	}
	const fromCookie = cookies.get('lang');
	const accept = request.headers.get('accept-language') ?? '';
	event.locals.lang = isLang(fromCookie) ? fromCookie : /^tr\b/i.test(accept) ? 'tr' : 'en';

	let visitor = cookies.get('v');
	if (!visitor) {
		visitor = longId();
		cookies.set('v', visitor, { path: '/', maxAge: YEAR, httpOnly: true, sameSite: 'lax' });
	}
	event.locals.visitor = visitor;
	event.locals.user = await userFromSession(cookies.get('s'));
	event.locals.isOperator = isOperator(event.locals.user);

	const response = await resolve(event, {
		transformPageChunk: ({ html }) => html.replace('%lang%', event.locals.lang)
	});
	response.headers.set('X-Content-Type-Options', 'nosniff');
	response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
	response.headers.set('X-Frame-Options', 'DENY');
	return response;
};
