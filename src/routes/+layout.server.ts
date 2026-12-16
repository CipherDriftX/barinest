import type { LayoutServerLoad } from './$types';
import { one } from '#lib/server/db.ts';

export const load: LayoutServerLoad = async ({ locals }) => {
	const u = locals.user;
	let pending = 0;
	if (u) {
		// Same rules as the inbox (incoming()): no blocked or banned senders.
		const r = (await one(
			`SELECT COUNT(*) AS n FROM requests r JOIN listings l ON l.id = r.listing_id JOIN users su ON su.id = r.from_user
			 WHERE l.user_id = ? AND r.status IN ('sent','seen') AND su.banned_at IS NULL
			 AND NOT EXISTS (SELECT 1 FROM blocks b WHERE (b.blocker = ? AND b.blocked = r.from_user) OR (b.blocker = r.from_user AND b.blocked = ?))`,
			u.id,
			u.id,
			u.id
		)) as { n: number };
		pending = r.n;
	}
	return {
		lang: locals.lang,
		me: u ? { id: u.id, first_name: u.first_name, gender: u.gender } : null,
		pending,
		isOperator: locals.isOperator
	};
};
