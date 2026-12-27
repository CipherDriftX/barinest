import type { Actions, PageServerLoad } from './$types';
import { error, redirect } from '@sveltejs/kit';
import { getListing } from '#lib/server/listings.ts';
import { groupPost } from '#lib/server/text.ts';
import { viewStats } from '#lib/server/views.ts';
import { all, one, run } from '#lib/server/db.ts';
import { unreadChats } from '#lib/server/chat.ts';
import { markFilled } from '#lib/server/found.ts';
import { groupCount } from '#lib/server/groups.ts';

async function own(id: string, user: App.Locals['user']) {
	const l = await getListing(id);
	if (!l || l.status === 'removed') error(404, 'listing');
	if (!user) redirect(303, `/login?next=/p/${id}`);
	if (l.user_id !== user.id) error(404, 'listing');
	// A room still waiting for its owner has no status page: it is hidden and must not be shared.
	if ((l as typeof l & { claim_hash?: string | null }).claim_hash) redirect(303, '/ops?tab=claims');
	return l;
}

export const load: PageServerLoad = async ({ params, locals, url }) => {
	const l = await own(params.id, locals.user);
	const chats = (await one('SELECT COUNT(*) AS n FROM requests WHERE listing_id = ?', l.id)) as { n: number };
	const views = await viewStats(l.id);
	const photo = (await all('SELECT file FROM photos WHERE listing_id = ? ORDER BY idx LIMIT 1', l.id)) as { file: string }[];
	// Where our team posted it (PLAN: the status page shows where the post went).
	const shares = (await all('SELECT t.name FROM shares s JOIN share_targets t ON t.id = s.target_id WHERE s.listing_id = ? ORDER BY s.posted_at', l.id)) as { name: string }[];
	return {
		listing: { id: l.id, kind: l.kind, team_size: l.team_size, district: l.district, status: l.status, rent_share: l.rent_share, photo: photo[0]?.file ?? null },
		isNew: url.searchParams.has('new'),
		groups: await groupCount(),
		posts: { en: groupPost(l, 'en', url.origin), tr: groupPost(l, 'tr', url.origin) },
		views: views.total,
		shares: shares.map((s) => s.name),
		chats: { total: chats.n, unread: await unreadChats(locals.user!, { listing: l.id }) }
	};
};

export const actions: Actions = {
	filled: async ({ params, locals }) => {
		const l = await own(params.id, locals.user);
		await markFilled(locals.user!.id, l.id);
		return { filled: true };
	},
	reopen: async ({ params, locals }) => {
		const l = await own(params.id, locals.user);
		await run("UPDATE listings SET status = 'active', filled_at = NULL, updated_at = datetime('now') WHERE id = ?", l.id);
		return { reopened: true };
	}
};
