import type { RequestHandler } from './$types';
import { error } from '@sveltejs/kit';
import { one, all } from '#lib/server/db.ts';
import { hasPhone } from '#lib/server/auth.ts';

// "Download my data" (P15, KVKK). Only this person's own records; other people appear by first name only.
export const GET: RequestHandler = async ({ locals }) => {
	const me = locals.user;
	if (!me) error(401);
	const q = (sql: string, ...args: string[]) => all(sql, ...args);
	const account = (await one('SELECT id, phone, email, google_sub AS google_id, first_name, gender, lang, university, prompts, phone_verified_at, student_verified_at, student_check, created_at FROM users WHERE id = ?', me.id))!;
	// No phone yet: the column holds a placeholder, which is not this person's data.
	if (!hasPhone(me.phone)) account.phone = account.phone_verified_at = null;
	const data = {
		exported_at: new Date().toISOString(),
		account,
		profile: await one('SELECT * FROM profiles WHERE user_id = ?', me.id) ?? null,
		listings: await q('SELECT * FROM listings WHERE user_id = ?', me.id),
		requests_sent: await q('SELECT r.id, r.listing_id, r.intro, r.status, r.created_at FROM requests r WHERE r.from_user = ?', me.id),
		requests_received: await q('SELECT r.id, r.listing_id, u.first_name AS from_first_name, r.intro, r.status, r.created_at FROM requests r JOIN listings l ON l.id = r.listing_id JOIN users u ON u.id = r.from_user WHERE l.user_id = ?', me.id),
		alerts: await q('SELECT id, query, channel, created_at FROM saved_searches WHERE user_id = ?', me.id),
		found: await q('SELECT id, listing_id, elsewhere, lease_end, created_at FROM found_events WHERE user_id = ?', me.id)
	};
	return new Response(JSON.stringify(data, null, 2), {
		headers: { 'Content-Type': 'application/json; charset=utf-8', 'Content-Disposition': 'attachment; filename="hamkhooneh-my-data.json"' }
	});
};
