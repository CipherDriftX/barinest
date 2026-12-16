import type { Actions, PageServerLoad } from './$types';
import { error, fail, redirect } from '@sveltejs/kit';
import { getListing, toPublic } from '#lib/server/listings.ts';
import { canRequest, sendRequest, usedToday, DAILY_LIMIT } from '#lib/server/requests.ts';
import { requestPrefill } from '#lib/server/text.ts';
import { one } from '#lib/server/db.ts';

export const load: PageServerLoad = async ({ params, locals, url }) => {
	const me = locals.user;
	if (!me) redirect(303, `/login?next=${encodeURIComponent(url.pathname)}`);
	const l = await getListing(params.id);
	if (!l || l.status === 'removed' || l.status === 'hidden') error(404, 'listing');
	const pub = await toPublic(l);
	const profile = await one('SELECT move_in, facts FROM profiles WHERE user_id = ?', me.id) as { move_in: string | null; facts: string } | undefined;
	return {
		listing: { id: pub.id, kind: pub.kind, district: pub.district, rent_share: pub.rent_share, host: pub.host.first_name, women_only: pub.women_only },
		blocked: await canRequest(me, l),
		intro: requestPrefill(locals.lang, l, pub.host.first_name, me, profile ? { move_in: profile.move_in, facts: JSON.parse(profile.facts) } : undefined),
		left: Math.max(0, DAILY_LIMIT - await usedToday(me.id)),
		max: DAILY_LIMIT
	};
};

export const actions: Actions = {
	default: async ({ params, locals, request, url }) => {
		const me = locals.user;
		if (!me) redirect(303, `/login?next=${encodeURIComponent(url.pathname)}`);
		const f = await request.formData();
		const intro = String(f.get('intro') ?? '');
		const r = await sendRequest(me, params.id, intro, url.origin);
		if (!r.ok) return fail(400, { error: r.error, intro });
		return { sent: true };
	}
};
