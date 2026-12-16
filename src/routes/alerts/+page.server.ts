import type { Actions, PageServerLoad } from './$types';
import { fail, redirect } from '@sveltejs/kit';
import { filtersFromQuery, filtersFromListing, saveSearch, listSaved, deleteSaved, queryFromFilters } from '#lib/server/alerts.ts';
import { getListing, type Filters } from '#lib/server/listings.ts';
import { channelsAvailable, type Channel } from '#lib/server/notify.ts';

async function pending(url: URL): Promise<Filters | null> {
	const from = url.searchParams.get('from');
	if (from) {
		const l = await getListing(from);
		return l ? filtersFromListing(l) : null;
	}
	const f = filtersFromQuery(url.searchParams);
	return Object.keys(f).length ? f : null;
}

export const load: PageServerLoad = async ({ locals, url }) => {
	if (!locals.user) redirect(303, `/login?next=${encodeURIComponent(url.pathname + url.search)}`);
	// Telegram needs the user to start our bot first; that flow comes with the bot account.
	const channels = channelsAvailable().filter((c) => c !== 'telegram');
	const p = await pending(url);
	return { pending: p, query: p ? queryFromFilters(p) : '', channels, saved: await listSaved(locals.user.id), justSaved: url.searchParams.has('saved') };
};

export const actions: Actions = {
	save: async ({ locals, request, url }) => {
		if (!locals.user) redirect(303, '/login?next=/alerts');
		const f = await request.formData();
		const channel = String(f.get('channel') ?? 'whatsapp') as Channel;
		const email = String(f.get('email') ?? '').trim();
		if (!channelsAvailable().includes(channel)) return fail(400, { error: 'channel' });
		if (channel === 'email' && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return fail(400, { error: 'email' });
		const filters = filtersFromQuery(new URLSearchParams(String(f.get('query') ?? '')));
		await saveSearch(locals.user.id, filters, channel, channel === 'email' ? email : null);
		redirect(303, '/alerts?saved=1');
	},
	delete: async ({ locals, request }) => {
		if (!locals.user) redirect(303, '/login?next=/alerts');
		await deleteSaved(locals.user.id, String((await request.formData()).get('id') ?? ''));
		return { deleted: true };
	}
};

