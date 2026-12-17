import type { Actions, PageServerLoad } from './$types';
import { error, fail, redirect } from '@sveltejs/kit';
import { startLogin, verifyLogin, sessionCookie } from '#lib/server/auth.ts';
import { devDelivery, providerReady } from '#lib/server/notify.ts';
import { googleReady } from '#lib/server/google.ts';
import { safeNext } from '#lib/server/next.ts';
import { gatewayReady } from '#lib/server/gateway.ts';

// What the Google routes and /welcome send back as ?e=.
const MESSAGES = ['cancelled', 'google', 'banned', 'welcome'] as const;

export const load: PageServerLoad = async ({ locals, url }) => {
	if (locals.user) redirect(303, safeNext(url.searchParams.get('next')));
	const e = url.searchParams.get('e');
	// The page names the app the code really comes on (auth.ts startLogin makes the same choice).
	const via = !providerReady('whatsapp') && gatewayReady() ? 'telegram' : 'whatsapp';
	return {
		next: safeNext(url.searchParams.get('next')),
		google: googleReady(),
		phone: devDelivery(), // development and tests only: people sign in with Google
		problem: MESSAGES.find((m) => m === e) ?? null,
		devCodes: !providerReady('whatsapp') && !gatewayReady(),
		via
	};
};

export const actions: Actions = {
	start: async ({ request, locals }) => {
		if (!devDelivery()) error(404);
		const f = await request.formData();
		const phone = String(f.get('phone') ?? '');
		const first_name = String(f.get('first_name') ?? '');
		const gender = String(f.get('gender') ?? '');
		const fromCode = f.get('from') === 'code';
		const r = await startLogin(phone, { first_name, gender, lang: locals.lang });
		if (!r.ok) return fail(400, { step: fromCode && r.error === 'wait' ? ('code' as const) : ('phone' as const), error: r.error, wait: r.wait ?? 0, phone: r.phone ?? phone, first_name, gender, resendIn: r.wait ?? 0 });
		return { step: 'code' as const, phone: r.phone!, resendIn: r.resendIn };
	},
	verify: async ({ request, cookies, url }) => {
		if (!devDelivery()) error(404);
		const f = await request.formData();
		const phone = String(f.get('phone') ?? '');
		const code = String(f.get('code') ?? '').replace(/\D/g, '');
		const r = await verifyLogin(phone, code);
		if (!r.ok) return fail(400, { step: 'code' as const, error: r.error, phone, resendIn: 0 });
		cookies.set('s', r.session, sessionCookie(url));
		redirect(303, safeNext(url.searchParams.get('next')));
	}
};
