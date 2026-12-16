import type { Actions, PageServerLoad } from './$types';
import { fail, redirect } from '@sveltejs/kit';
import { db } from '#lib/server/db.ts';
import { longId } from '#lib/server/ids.ts';

// P16: the North Star event, "matches that ended in we live together now".
type Option = { request_id: string; name: string; listing_id: string };

function options(userId: string, listingId: string | null, requestId: string | null): Option[] {
	return db()
		.prepare(
			`SELECT r.id AS request_id, l.id AS listing_id,
			   CASE WHEN l.user_id = ? THEN su.first_name ELSE hu.first_name END AS name
			 FROM requests r JOIN listings l ON l.id = r.listing_id
			 JOIN users su ON su.id = r.from_user JOIN users hu ON hu.id = l.user_id
			 WHERE r.status = 'accepted' AND (l.user_id = ? OR r.from_user = ?)
			 AND (? IS NULL OR l.id = ?) AND (? IS NULL OR r.id = ?)
			 ORDER BY r.decided_at DESC`
		)
		.all(userId, userId, userId, listingId, listingId, requestId, requestId) as Option[];
}

export const load: PageServerLoad = async ({ locals, url }) => {
	const me = locals.user;
	if (!me) redirect(303, `/login?next=${encodeURIComponent(url.pathname + url.search)}`);
	const l = url.searchParams.get('l');
	const r = url.searchParams.get('r');
	return { options: options(me.id, l, r), listing: l, origin: url.origin };
};

export const actions: Actions = {
	default: async ({ locals, request, url }) => {
		const me = locals.user;
		if (!me) redirect(303, '/login?next=/found');
		const f = await request.formData();
		const pick = String(f.get('pick') ?? '');
		const leaseEnd = String(f.get('lease_end') ?? '');
		const listingParam = url.searchParams.get('l');
		const opts = options(me.id, null, null);
		const chosen = opts.find((o) => o.request_id === pick);
		if (!chosen && pick !== 'elsewhere') return fail(400, { error: 'pick' });
		const listingId = chosen?.listing_id ?? listingParam;
		db().prepare(
			'INSERT INTO found_events (id, user_id, listing_id, request_id, elsewhere, lease_end) VALUES (?, ?, ?, ?, ?, ?)'
		).run(longId(), me.id, listingId, chosen?.request_id ?? null, chosen ? 0 : 1, /^\d{4}-\d{2}$/.test(leaseEnd) ? leaseEnd : null);
		// A host marking the room filled closes it, and open requests learn the room is taken.
		if (listingId) {
			const own = db().prepare('SELECT 1 FROM listings WHERE id = ? AND user_id = ?').get(listingId, me.id);
			if (own) {
				db().prepare("UPDATE listings SET status = 'filled', filled_at = datetime('now') WHERE id = ?").run(listingId);
				db().prepare("UPDATE requests SET status = 'filled' WHERE listing_id = ? AND status IN ('sent','seen')").run(listingId);
			}
		}
		return { done: true };
	}
};
