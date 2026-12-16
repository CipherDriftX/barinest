import type { PageServerLoad } from './$types';
import { error } from '@sveltejs/kit';
import { getListing, toPublic, toPublicAll, similar } from '#lib/server/listings.ts';
import { recordView } from '#lib/server/views.ts';
import { one } from '#lib/server/db.ts';

export const load: PageServerLoad = async ({ params, locals, request, url }) => {
	const l = await getListing(params.id);
	if (!l || l.status === 'removed' || l.status === 'hidden') error(404, 'listing');
	const pub = await toPublic(l);
	const me = locals.user;
	const own = me?.id === l.user_id;
	if (l.status === 'active' && !own) await recordView(l.id, locals.visitor, request.headers.get('user-agent'), url.searchParams.get('g'));

	let mine: { id: string; status: string } | null = null;
	let requestCount: number | null = null;
	if (me) {
		mine = (await one('SELECT id, status FROM requests WHERE listing_id = ? AND from_user = ?', l.id, me.id) as { id: string; status: string } | undefined) ?? null;
		// P7: the real number of active requests, only to signed-in people.
		requestCount = (await one("SELECT COUNT(*) AS n FROM requests WHERE listing_id = ? AND status IN ('sent','seen','accepted')", l.id) as { n: number }).n;
	}
	return {
		listing: pub,
		own,
		mine,
		requestCount,
		similar: l.status === 'filled' ? await toPublicAll(await similar(l)) : [],
		origin: url.origin
	};
};
