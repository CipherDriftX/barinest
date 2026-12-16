import type { LayoutServerLoad } from './$types';
import { db } from '#lib/server/db.ts';

export const load: LayoutServerLoad = async ({ locals }) => {
	const u = locals.user;
	let pending = 0;
	if (u) {
		const r = db()
			.prepare(
				`SELECT COUNT(*) AS n FROM requests r JOIN listings l ON l.id = r.listing_id
				 WHERE l.user_id = ? AND r.status IN ('sent','seen')`
			)
			.get(u.id) as { n: number };
		pending = r.n;
	}
	return {
		lang: locals.lang,
		me: u ? { id: u.id, first_name: u.first_name, gender: u.gender } : null,
		pending,
		isOperator: locals.isOperator
	};
};
