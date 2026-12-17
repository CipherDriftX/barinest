import type { Actions, PageServerLoad } from './$types';
import { fail, redirect } from '@sveltejs/kit';
import { filtersFromQuery, filtersFromListing, saveSearch, listSaved, deleteSaved, queryFromFilters } from '#lib/server/alerts.ts';
import { getListing, type Filters } from '#lib/server/listings.ts';
import { devDelivery, providerReady } from '#lib/server/notify.ts';

// Saved searches by email (P12). The address is always the account's own Google email, never a
// typed one, so nobody can sign someone else up. Without an email sender the page says so.
// Each alert can send an email per new room; the free email plan allows 100 a day.
const MAX_ALERTS = 5;
const ready = () => providerReady('email') || devDelivery();

async function pending(url: URL): Promise<Filters | null> {
	const from = url.searchParams.get('from');
	if (from) {
		const l = await getListing(from);
		return l && l.status === 'active' ? filtersFromListing(l) : null;
	}
	if (!url.searchParams.has('kind')) return null;
	return filtersFromQuery(url.searchParams);
}

export const load: PageServerLoad = async ({ locals, url }) => {
	if (!locals.user) redirect(303, `/login?next=${encodeURIComponent(url.pathname + url.search)}`);
	const p = await pending(url);
	return {
		ready: ready(),
		email: locals.user.email,
		pending: p,
		query: p ? queryFromFilters(p) : '',
		saved: (await listSaved(locals.user.id)).filter((s) => s.channel === 'email'),
		justSaved: url.searchParams.has('saved')
	};
};

export const actions: Actions = {
	save: async ({ locals, request }) => {
		if (!locals.user) redirect(303, '/login?next=/alerts');
		if (!ready() || !locals.user.email) return fail(400, { error: 'channel' });
		const f = await request.formData();
		const filters = filtersFromQuery(new URLSearchParams(String(f.get('query') ?? '')));
		const saved = await listSaved(locals.user.id);
		// The same search twice would send two emails for each room.
		if (!saved.some((s) => JSON.stringify(s.filters) === JSON.stringify(filters))) {
			if (saved.length >= MAX_ALERTS) return fail(400, { error: 'limit' });
			await saveSearch(locals.user.id, filters, 'email', locals.user.email);
		}
		redirect(303, '/alerts?saved=1');
	},
	delete: async ({ locals, request }) => {
		if (!locals.user) redirect(303, '/login?next=/alerts');
		await deleteSaved(locals.user.id, String((await request.formData()).get('id') ?? ''));
		return { deleted: true };
	}
};
