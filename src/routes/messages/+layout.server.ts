import type { LayoutServerLoad } from './$types';
import { redirect } from '@sveltejs/kit';
import { chats } from '#lib/server/chat.ts';
import { one } from '#lib/server/db.ts';

export const load: LayoutServerLoad = async ({ locals, params, url }) => {
	const me = locals.user;
	if (!me) redirect(303, `/login?next=${encodeURIComponent(url.pathname)}`);
	const list = await chats(me);
	const listing = list.length ? null : ((await one("SELECT id FROM listings WHERE user_id = ? AND status = 'active' ORDER BY created_at DESC LIMIT 1", me.id)) as { id: string } | undefined);
	return {
		// The open chat is being read right now.
		chats: list.map((c) => (c.id === params.id ? { ...c, unread: false } : c)),
		myListing: listing?.id ?? null
	};
};
