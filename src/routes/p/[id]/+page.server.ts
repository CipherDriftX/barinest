import type { Actions, PageServerLoad } from './$types';
import { error, redirect } from '@sveltejs/kit';
import { getListing } from '#lib/server/listings.ts';
import { groupPost } from '#lib/server/text.ts';
import { viewStats } from '#lib/server/views.ts';
import { all, run } from '#lib/server/db.ts';

async function own(id: string, user: App.Locals['user']) {
	const l = await getListing(id);
	if (!l || l.status === 'removed') error(404, 'listing');
	if (!user) redirect(303, `/login?next=/p/${id}`);
	if (l.user_id !== user.id) error(404, 'listing');
	return l;
}

export const load: PageServerLoad = async ({ params, locals, url }) => {
	const l = await own(params.id, locals.user);
	const shares = await all('SELECT t.name, t.kind, t.code, s.posted_at FROM shares s JOIN share_targets t ON t.id = s.target_id WHERE s.listing_id = ? ORDER BY s.posted_at', l.id) as { name: string; kind: string; code: string; posted_at: string }[];
	const requests = await all('SELECT r.status, r.created_at, u.first_name FROM requests r JOIN users u ON u.id = r.from_user WHERE r.listing_id = ? ORDER BY r.created_at', l.id) as { status: string; created_at: string; first_name: string }[];
	const views = await viewStats(l.id);
	const names = new Map(shares.map((s) => [s.code, s.name]));
	const timeline = [
		{ at: l.created_at, key: 'status.ev_posted' as const, name: '' },
		...shares.map((s) => ({ at: s.posted_at, key: 'status.ev_shared' as const, name: s.name })),
		...requests.map((r) => ({ at: r.created_at, key: 'status.ev_request' as const, name: r.first_name })),
		...(l.filled_at ? [{ at: l.filled_at, key: 'status.ev_filled' as const, name: '' }] : [])
	].sort((a, b) => (a.at < b.at ? 1 : -1));
	return {
		listing: { id: l.id, kind: l.kind, district: l.district, status: l.status, rent_share: l.rent_share },
		isNew: url.searchParams.has('new'),
		posts: { en: groupPost(l, 'en', url.origin), tr: groupPost(l, 'tr', url.origin) },
		shares,
		views: { total: views.total, byTarget: views.byTarget.map((v) => ({ name: v.code ? (names.get(v.code) ?? v.code) : null, n: v.n })) },
		requests: { total: requests.length, open: requests.filter((r) => r.status === 'sent' || r.status === 'seen').length },
		timeline
	};
};

export const actions: Actions = {
	reopen: async ({ params, locals }) => {
		const l = await own(params.id, locals.user);
		await run("UPDATE listings SET status = 'active', filled_at = NULL, updated_at = datetime('now') WHERE id = ?", l.id);
		return { reopened: true };
	}
};
