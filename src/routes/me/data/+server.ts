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
		// Every chat this person is in, with the other side by first name only.
		chats: await q(`SELECT c.request_id AS chat, r.listing_id, r.status, c.whatsapp AS my_shared_whatsapp, u.first_name AS with_first_name FROM chat_members c
			JOIN chat_members o ON o.request_id = c.request_id AND o.user_id != c.user_id JOIN users u ON u.id = o.user_id JOIN requests r ON r.id = c.request_id WHERE c.user_id = ?`, me.id),
		messages: await q(`SELECT m.request_id AS chat, CASE WHEN m.sender = c.user_id THEN 'me' ELSE 'them' END AS from_who, m.kind, m.body, m.created_at FROM chat_members c
			JOIN messages m ON m.request_id = c.request_id WHERE c.user_id = ? ORDER BY m.id`, me.id),
		alerts: await q('SELECT id, query, channel, created_at FROM saved_searches WHERE user_id = ?', me.id),
		found: await q('SELECT id, listing_id, elsewhere, lease_end, created_at FROM found_events WHERE user_id = ?', me.id)
	};
	return new Response(JSON.stringify(data, null, 2), {
		headers: { 'Content-Type': 'application/json; charset=utf-8', 'Content-Disposition': 'attachment; filename="barinest-my-data.json"' }
	});
};
