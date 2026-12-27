import type { Actions, PageServerLoad } from './$types';
import { fail } from '@sveltejs/kit';
import { report, REPORT_REASONS } from '#lib/server/requests.ts';
import { chatCopy } from '#lib/server/chat.ts';
import { getListing } from '#lib/server/listings.ts';
import { run } from '#lib/server/db.ts';

async function target(url: URL, user: App.Locals['user']): Promise<{ listingId?: string; userId?: string; chat?: string } | null> {
	const l = url.searchParams.get('l');
	const listing = l ? await getListing(l) : undefined;
	if (listing) return { listingId: listing.id, userId: listing.user_id };
	const c = url.searchParams.get('c');
	const copy = c && user ? await chatCopy(user, c) : null;
	if (copy) return { listingId: copy.listingId, userId: copy.userId, chat: copy.text };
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
