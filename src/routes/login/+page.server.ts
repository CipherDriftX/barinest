import type { Actions, PageServerLoad } from './$types';
import { fail, redirect } from '@sveltejs/kit';
import { startLogin, verifyLogin, SESSION_DAYS } from '#lib/server/auth.ts';
import { providerReady } from '#lib/server/notify.ts';

// Only same-origin paths: '/\\evil.com' and '//evil.com' resolve to another origin and are refused.
function safeNext(n: string | null): string {
	if (!n || !n.startsWith('/')) return '/';
	try {
		const u = new URL(n, 'http://h.invalid');
		return u.origin === 'http://h.invalid' ? u.pathname + u.search : '/';
	} catch {
		return '/';
	}
}

export const load: PageServerLoad = async ({ locals, url }) => {
	if (locals.user) redirect(303, safeNext(url.searchParams.get('next')));
	const wa = providerReady('whatsapp');
	const tg = providerReady('telegram');
	// The hint names the app the code will really come through (auth.ts startLogin picks it).
	const via = wa && tg ? 'both' : tg ? 'telegram' : 'whatsapp';
	return { next: safeNext(url.searchParams.get('next')), devCodes: !wa, via };
};

export const actions: Actions = {
	start: async ({ request, locals }) => {
		const f = await request.formData();
		const phone = String(f.get('phone') ?? '');
		const first_name = String(f.get('first_name') ?? '');
		const gender = String(f.get('gender') ?? '');
		const fromCode = f.get('from') === 'code';
		const r = await startLogin(phone, { first_name, gender, lang: locals.lang });
		if (!r.ok) return fail(400, { step: fromCode && r.error === 'wait' ? ('code' as const) : ('phone' as const), error: r.error, wait: r.wait ?? 0, phone: r.phone ?? phone, first_name, gender, resendIn: r.wait ?? 0 });
		return { step: 'code' as const, phone: r.phone!, resendIn: r.resendIn, channel: r.channel, tgLink: r.tgLink ?? null, tgSent: Boolean(r.tgSent) };
	},
	verify: async ({ request, cookies, url }) => {
		const f = await request.formData();
		const phone = String(f.get('phone') ?? '');
		const code = String(f.get('code') ?? '').replace(/\D/g, '');
		const r = await verifyLogin(phone, code);
		if (!r.ok) return fail(400, { step: 'code' as const, error: r.error, phone, resendIn: 0 });
		cookies.set('s', r.session, {
			path: '/',
			httpOnly: true,
			sameSite: 'lax',
			secure: url.protocol === 'https:',
			maxAge: SESSION_DAYS * 86400
		});
		redirect(303, safeNext(url.searchParams.get('next')));
	}
};
