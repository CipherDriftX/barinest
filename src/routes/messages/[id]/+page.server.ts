import type { Actions, PageServerLoad } from './$types';
import { error, fail, redirect } from '@sveltejs/kit';
import { chat, decline, markRead, myNumber, say, shareNumber, takeBackNumber, waLink, MAX_TEXT } from '#lib/server/chat.ts';
import { block } from '#lib/server/requests.ts';
import { reach } from '#lib/server/contact.ts';
import { one } from '#lib/server/db.ts';
import { translator } from '#lib/i18n/index.ts';

export const load: PageServerLoad = async ({ locals, params }) => {
	const me = locals.user;
	if (!me) redirect(303, `/login?next=/messages/${params.id}`);
	const c = await chat(me, params.id);
	if (!c) error(404, 'chat');
	await markRead(me, c);
	return {
		chat: c,
		maxText: MAX_TEXT,
		wa: c.number.theirs ? waLink(c.number.theirs, translator(locals.lang)('match.wa_text', { name: c.other.first_name, me: me.first_name })) : null,
		myNumber: c.number.mine ?? (await myNumber(me)),
		// Only promise a message when one can really be sent to this account.
		told: reach(me) !== null
	};
};

function user(locals: App.Locals, id: string) {
	if (!locals.user) redirect(303, `/login?next=/messages/${id}`);
	return locals.user;
}

export const actions: Actions = {
	send: async ({ locals, params, request, url }) => {
		const me = user(locals, params.id);
		const text = String((await request.formData()).get('text') ?? '');
		const r = await say(me, params.id, text, url.origin);
		if (!r.ok) return fail(400, { error: r.error, text });
		return { sent: r.id };
	},
	number: async ({ locals, params, request, url }) => {
		const me = user(locals, params.id);
		const typed = String((await request.formData()).get('number') ?? '');
		const r = await shareNumber(me, params.id, typed, url.origin);
		if (!r.ok) return fail(400, { error: r.error, typed });
		return { shared: true };
	},
	take_back: async ({ locals, params }) => {
		await takeBackNumber(user(locals, params.id), params.id);
	},
	decline: async ({ locals, params, url }) => {
		await decline(user(locals, params.id), params.id, url.origin);
	},
	block: async ({ locals, params }) => {
		const me = user(locals, params.id);
		if (await chat(me, params.id)) {
			const other = (await one('SELECT user_id FROM chat_members WHERE request_id = ? AND user_id != ?', params.id, me.id)) as { user_id: string };
			await block(me, other.user_id);
		}
		redirect(303, '/messages');
	}
};
