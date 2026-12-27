import type { LayoutServerLoad } from './$types';
import { unreadChats } from '#lib/server/chat.ts';

export const load: LayoutServerLoad = async ({ locals, params }) => {
	const u = locals.user;
	// Chats with something new. The one open right now is being read, so it doesn't count.
	const unread = u ? await unreadChats(u, { except: params.id }) : 0;
	return {
		lang: locals.lang,
		me: u ? { id: u.id, first_name: u.first_name, gender: u.gender } : null,
		unread,
		isOperator: locals.isOperator
	};
};
