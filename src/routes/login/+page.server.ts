import type { Actions, PageServerLoad } from './$types';
import { fail, redirect } from '@sveltejs/kit';
import { startLogin, verifyLogin, SESSION_DAYS } from '#lib/server/auth.ts';
import { providerReady } from '#lib/server/notify.ts';

const safeNext = (n: string | null) => (n && n.startsWith('/') && !n.startsWith('//') ? n : '/find');

export const load: PageServerLoad = async ({ locals, url }) => {
	if (locals.user) redirect(303, safeNext(url.searchParams.get('next')));
	return { next: safeNext(url.searchParams.get('next')), devCodes: !providerReady('whatsapp') };
};

export const actions: Actions = {
	start: async ({ request, locals }) => {
		const f = await request.formData();
		const phone = String(f.get('phone') ?? '');
		const first_name = String(f.get('first_name') ?? '');
		const gender = String(f.get('gender') ?? '');
		const r = await startLogin(phone, { first_name, gender, lang: locals.lang });
		if (!r.ok) return fail(400, { step: 'phone' as const, error: r.error, wait: r.wait ?? 0, phone, first_name, gender });
		return { step: 'code' as const, phone: r.phone!, resendIn: r.resendIn };
	},
	verify: async ({ request, cookies, url }) => {
		const f = await request.formData();
		const phone = String(f.get('phone') ?? '');
		const code = String(f.get('code') ?? '').replace(/\D/g, '');
		const r = verifyLogin(phone, code);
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
