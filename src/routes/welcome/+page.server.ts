import type { Actions, PageServerLoad } from './$types';
import { fail, redirect } from '@sveltejs/kit';
import { finishSignup, pendingSignup } from '#lib/server/google.ts';
import { sessionCookie, type Gender } from '#lib/server/auth.ts';
import { safeNext } from '#lib/server/next.ts';

export const load: PageServerLoad = async ({ locals, cookies, url }) => {
	const next = safeNext(url.searchParams.get('next'));
	if (locals.user) redirect(303, next);
	const p = await pendingSignup(cookies.get('g_pending'));
	if (!p) redirect(303, '/login?e=welcome&next=' + encodeURIComponent(next));
	return { name: p.name };
};

export const actions: Actions = {
	default: async ({ request, locals, cookies, url }) => {
		const next = safeNext(url.searchParams.get('next'));
		if (locals.user) redirect(303, next);
		const gender = String((await request.formData()).get('gender') ?? '');
		if (!['f', 'm', 'x'].includes(gender)) return fail(400, { error: 'gender' as const });
		const session = await finishSignup(cookies.get('g_pending'), gender as Gender, locals.lang);
		cookies.delete('g_pending', { path: '/' });
		if (!session) redirect(303, '/login?e=welcome&next=' + encodeURIComponent(next));
		cookies.set('s', session, sessionCookie(url));
		redirect(303, next);
	}
};
