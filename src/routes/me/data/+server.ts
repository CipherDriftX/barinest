import type { RequestHandler } from './$types';
import { error } from '@sveltejs/kit';
import { db } from '#lib/server/db.ts';

// "Download my data" (P15, KVKK). Only this person's own records; other people appear by first name only.
export const GET: RequestHandler = async ({ locals }) => {
	const me = locals.user;
	if (!me) error(401);
	const q = (sql: string, ...args: string[]) => db().prepare(sql).all(...args);
	const data = {
		exported_at: new Date().toISOString(),
		account: db().prepare('SELECT id, phone, first_name, gender, lang, university, prompts, phone_verified_at, student_verified_at, student_check, created_at FROM users WHERE id = ?').get(me.id),
		profile: db().prepare('SELECT * FROM profiles WHERE user_id = ?').get(me.id) ?? null,
		listings: q('SELECT * FROM listings WHERE user_id = ?', me.id),
		requests_sent: q('SELECT r.id, r.listing_id, r.intro, r.status, r.created_at FROM requests r WHERE r.from_user = ?', me.id),
		requests_received: q('SELECT r.id, r.listing_id, u.first_name AS from_first_name, r.intro, r.status, r.created_at FROM requests r JOIN listings l ON l.id = r.listing_id JOIN users u ON u.id = r.from_user WHERE l.user_id = ?', me.id),
		alerts: q('SELECT id, query, channel, created_at FROM saved_searches WHERE user_id = ?', me.id),
		found: q('SELECT id, listing_id, elsewhere, lease_end, created_at FROM found_events WHERE user_id = ?', me.id)
	};
	return new Response(JSON.stringify(data, null, 2), {
		headers: { 'Content-Type': 'application/json; charset=utf-8', 'Content-Disposition': 'attachment; filename="hamkhooneh-my-data.json"' }
	});
};
