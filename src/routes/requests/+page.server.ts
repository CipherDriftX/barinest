import type { Actions, PageServerLoad } from './$types';
import { fail, redirect } from '@sveltejs/kit';
import { incoming, outgoing, markSeen, decide, block } from '#lib/server/requests.ts';
import { one, run } from '#lib/server/db.ts';

export const load: PageServerLoad = async ({ locals, url }) => {
	const me = locals.user;
	if (!me) redirect(303, '/login?next=/requests');
	const inc = await incoming(me);
	const out = await outgoing(me);
	const hasListings = (await one("SELECT COUNT(*) AS n FROM listings WHERE user_id = ? AND status = 'active'", me.id) as { n: number }).n > 0;
	const tab = url.searchParams.get('tab') === 'sent' || (!hasListings && inc.length === 0) ? 'sent' : 'received';
	if (tab === 'received') await markSeen(me);
	const shares = (await one('SELECT COUNT(*) AS n FROM shares s JOIN listings l ON l.id = s.listing_id WHERE l.user_id = ?', me.id) as { n: number }).n;
	const firstListing = (await one("SELECT id FROM listings WHERE user_id = ? AND status = 'active' ORDER BY created_at DESC LIMIT 1", me.id) as { id: string } | undefined)?.id ?? null;
	return {
		tab,
		received: inc.map((r) => ({
			id: r.id,
			status: r.status,
			intro: r.intro,
			created_at: r.created_at,
			listing: r.listing,
			from: { first_name: r.from.first_name, phone_verified: r.from.phone_verified, google: r.from.google, university: r.from.profile_university ?? r.from.university, student_verified_at: r.from.student_verified_at, student_check: r.from.student_check }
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
		const row = await one('SELECT r.from_user FROM requests r JOIN listings l ON l.id = r.listing_id WHERE r.id = ? AND l.user_id = ?', id, me.id) as { from_user: string } | undefined;
		if (!row) return fail(400, { error: true });
		await block(me, row.from_user);
		await run("UPDATE requests SET status = 'declined', decided_at = datetime('now') WHERE id = ? AND status IN ('sent','seen')", id);
		return { blocked: true };
	},
	decline: async ({ locals, request, url }) => {
		const me = locals.user;
		if (!me) redirect(303, '/login?next=/requests');
		const f = await request.formData();
		const ok = await decide(me, String(f.get('id') ?? ''), false, null, url.origin);
		if (!ok) return fail(400, { error: true });
		return { declined: true };
	}
};
