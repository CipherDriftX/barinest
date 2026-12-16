import type { Actions, PageServerLoad } from './$types';
import { fail, redirect } from '@sveltejs/kit';
import { incoming, outgoing, markSeen, decide, block } from '#lib/server/requests.ts';
import { fitFacts } from '#lib/server/text.ts';
import { db } from '#lib/server/db.ts';
import type { Facts } from '#lib/server/listings.ts';

export const load: PageServerLoad = async ({ locals, url }) => {
	const me = locals.user;
	if (!me) redirect(303, '/login?next=/requests');
	const inc = incoming(me);
	const out = outgoing(me);
	const hasListings = (db().prepare("SELECT COUNT(*) AS n FROM listings WHERE user_id = ? AND status = 'active'").get(me.id) as { n: number }).n > 0;
	const tab = url.searchParams.get('tab') === 'sent' || (!hasListings && inc.length === 0) ? 'sent' : 'received';
	if (tab === 'received') markSeen(me);
	const shares = (db().prepare('SELECT COUNT(*) AS n FROM shares s JOIN listings l ON l.id = s.listing_id WHERE l.user_id = ?').get(me.id) as { n: number }).n;
	const firstListing = (db().prepare("SELECT id FROM listings WHERE user_id = ? AND status = 'active' ORDER BY created_at DESC LIMIT 1").get(me.id) as { id: string } | undefined)?.id ?? null;
	const listingFacts = new Map<string, { rent_share: number; move_in: string; facts: string }>();
	for (const r of inc) {
		if (!listingFacts.has(r.listing_id))
			listingFacts.set(r.listing_id, db().prepare('SELECT rent_share, move_in, facts FROM listings WHERE id = ?').get(r.listing_id) as { rent_share: number; move_in: string; facts: string });
	}
	return {
		tab,
		received: inc.map((r) => ({
			id: r.id,
			status: r.status,
			intro: r.intro,
			created_at: r.created_at,
			listing: r.listing,
			from: { first_name: r.from.first_name, university: r.from.profile_university ?? r.from.university, student_verified_at: r.from.student_verified_at, student_check: r.from.student_check },
			fit: fitFacts(listingFacts.get(r.listing_id)!, { facts: r.from.profile_facts ? (JSON.parse(r.from.profile_facts) as Facts) : {}, move_in: r.from.profile_move_in })
		})),
		sent: out.map((r) => ({ id: r.id, status: r.status, created_at: r.created_at, listing: r.listing })),
		shares,
		firstListing
	};
};

export const actions: Actions = {
	accept: async ({ locals, request, url }) => {
		const me = locals.user;
		if (!me) redirect(303, '/login?next=/requests');
		const id = String((await request.formData()).get('id') ?? '');
		if (!(await decide(me, id, true, null, url.origin))) return fail(400, { error: true });
		redirect(303, `/match/${id}`);
	},
	block: async ({ locals, request }) => {
		const me = locals.user;
		if (!me) redirect(303, '/login?next=/requests');
		const id = String((await request.formData()).get('id') ?? '');
		const row = db()
			.prepare('SELECT r.from_user FROM requests r JOIN listings l ON l.id = r.listing_id WHERE r.id = ? AND l.user_id = ?')
			.get(id, me.id) as { from_user: string } | undefined;
		if (!row) return fail(400, { error: true });
		block(me, row.from_user);
		db().prepare("UPDATE requests SET status = 'declined', decided_at = datetime('now') WHERE id = ? AND status IN ('sent','seen')").run(id);
		return { blocked: true };
	},
	decline: async ({ locals, request, url }) => {
		const me = locals.user;
		if (!me) redirect(303, '/login?next=/requests');
		const f = await request.formData();
		const ok = await decide(me, String(f.get('id') ?? ''), false, String(f.get('reason') ?? '') || null, url.origin);
		if (!ok) return fail(400, { error: true });
		return { declined: true };
	}
};
