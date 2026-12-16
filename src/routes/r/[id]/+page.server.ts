import type { PageServerLoad } from './$types';
import { error } from '@sveltejs/kit';
import { getListing, toPublic, similar } from '#lib/server/listings.ts';
import { recordView } from '#lib/server/views.ts';
import { fitFacts } from '#lib/server/text.ts';
import { db } from '#lib/server/db.ts';

export const load: PageServerLoad = async ({ params, locals, request, url }) => {
	const l = getListing(params.id);
	if (!l || l.status === 'removed' || l.status === 'hidden') error(404, 'listing');
	const pub = toPublic(l);
	const me = locals.user;
	const own = me?.id === l.user_id;
	if (l.status === 'active' && !own) recordView(l.id, locals.visitor, request.headers.get('user-agent'), url.searchParams.get('g'));

	let mine: { id: string; status: string } | null = null;
	let fit: ReturnType<typeof fitFacts> = [];
	let requestCount: number | null = null;
	if (me) {
		mine = (db().prepare('SELECT id, status FROM requests WHERE listing_id = ? AND from_user = ?').get(l.id, me.id) as { id: string; status: string } | undefined) ?? null;
		const p = db().prepare('SELECT budget_max, move_in, facts FROM profiles WHERE user_id = ?').get(me.id) as { budget_max: number | null; move_in: string | null; facts: string } | undefined;
		if (p && !own) fit = fitFacts(l, { budget_max: p.budget_max, move_in: p.move_in, facts: JSON.parse(p.facts) });
		// P7: the real number of active requests, only to signed-in people.
		requestCount = (db().prepare("SELECT COUNT(*) AS n FROM requests WHERE listing_id = ? AND status IN ('sent','seen','accepted')").get(l.id) as { n: number }).n;
	}
	return {
		listing: pub,
		own,
		mine,
		fit,
		requestCount,
		similar: l.status === 'filled' ? similar(l).map(toPublic) : [],
		origin: url.origin
	};
};
