import type { Actions, PageServerLoad } from './$types';
import { fail } from '@sveltejs/kit';
import { report, REPORT_REASONS, matchFor } from '#lib/server/requests.ts';
import { getListing } from '#lib/server/listings.ts';
import { one, run } from '#lib/server/db.ts';

async function target(url: URL, user: App.Locals['user']): Promise<{ listingId?: string; userId?: string } | null> {
	const l = url.searchParams.get('l');
	const listing = l ? await getListing(l) : undefined;
	if (listing) return { listingId: listing.id, userId: listing.user_id };
	const r = url.searchParams.get('r');
	if (r && user) {
		const row = await one('SELECT r.from_user, r.listing_id FROM requests r JOIN listings l ON l.id = r.listing_id WHERE r.id = ? AND l.user_id = ?', r, user.id) as { from_user: string; listing_id: string } | undefined;
		if (row) return { listingId: row.listing_id, userId: row.from_user };
	}
	const m = url.searchParams.get('m');
	if (m && user) {
		const match = await matchFor(user, m);
		if (match) return { listingId: match.listing.id, userId: match.iAmHost ? match.request.from_user : match.listing.user_id };
	}
	return null;
}

export const load: PageServerLoad = async ({ url, locals }) => ({ ok: (await target(url, locals.user)) !== null, reasons: REPORT_REASONS });

export const actions: Actions = {
	// Tap 1 opened this page; tap 2 is a reason button, which sends the report (D5: 2 taps).
	send: async ({ url, locals, request }) => {
		const tg = await target(url, locals.user);
		const f = await request.formData();
		if (!tg) return fail(404, { error: 'target' });
		const id = await report({ reporterUser: locals.user?.id, reporterVisitor: locals.visitor, ...tg, reason: String(f.get('reason') ?? '') });
		if (!id) return fail(429, { error: 'limit' });
		return { sent: id };
	},
	note: async ({ locals, request }) => {
		const f = await request.formData();
		const id = String(f.get('id') ?? '');
		const note = String(f.get('note') ?? '').slice(0, 500);
		await run('UPDATE reports SET note = ? WHERE id = ? AND (reporter_visitor = ? OR reporter_user = ?)', note, id, locals.visitor, locals.user?.id ?? '');
		return { sent: id, noted: true };
	}
};
