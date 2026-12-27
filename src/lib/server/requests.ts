// Who may write to whom, the first message, the match, blocks and reports (P8, P10, P14). Every
// safety rule lives on the server, so no client can skip it (D5). The chat itself is chat.ts.
import { one, run, batch } from './db.ts';
import { longId } from './ids.ts';
import { getListing, type Listing } from './listings.ts';
import type { User } from './auth.ts';
import { chat, firstNews, numberIn } from './chat.ts';

export const DAILY_LIMIT = 5;

export type RequestRow = {
	id: string;
	listing_id: string;
	from_user: string;
	intro: string;
	status: 'sent' | 'seen' | 'accepted' | 'declined' | 'withdrawn' | 'filled';
	decline_reason: string | null;
	created_at: string;
	seen_at: string | null;
	decided_at: string | null;
};

export type SendError = 'not_found' | 'closed' | 'own' | 'women_only' | 'verified_women_only' | 'limit' | 'duplicate' | 'blocked' | 'intro';

// Requests count against the day in Istanbul (UTC+3, no DST since 2016).
export async function usedToday(userId: string): Promise<number> {
	const r = await one(`SELECT COUNT(*) AS n FROM requests WHERE from_user = ?
			 AND date(created_at, '+3 hours') = date('now', '+3 hours')`, userId) as { n: number };
	return r.n;
}

export async function blockedBetween(a: string, b: string): Promise<boolean> {
	return Boolean(
		await one('SELECT 1 FROM blocks WHERE (blocker = ? AND blocked = ?) OR (blocker = ? AND blocked = ?)', a, b, b, a)
	);
}

export async function canRequest(user: User, l: Listing | undefined): Promise<SendError | null> {
	if (!l) return 'not_found';
	if (l.status !== 'active') return 'closed';
	if (l.user_id === user.id) return 'own';
	if (l.women_only && user.gender !== 'f') return 'women_only';
	if (l.verified_women_only && !(user.gender === 'f' && user.gender_checked && user.student_verified_at)) return 'verified_women_only';
	if (await blockedBetween(user.id, l.user_id)) return 'blocked';
	if (await one('SELECT 1 FROM requests WHERE listing_id = ? AND from_user = ?', l.id, user.id)) return 'duplicate';
	if ((await usedToday(user.id)) >= DAILY_LIMIT) return 'limit';
	return null;
}

export async function sendRequest(user: User, listingId: string, intro: string, origin: string): Promise<{ ok: true; id: string } | { ok: false; error: SendError }> {
	const l = await getListing(listingId);
	const err = await canRequest(user, l);
	if (err) return { ok: false, error: err };
	const text = intro.trim().replace(/\s+\n/g, '\n').slice(0, 500);
	if (text.length < 10) return { ok: false, error: 'intro' };
	if (numberIn(text)) return { ok: false, error: 'intro' };
	const id = longId();
	// The limit check and the insert are one statement, so parallel taps can't send a 6th request.
	// The chat opens in the same transaction: this text is its first message (chat.ts).
	const [ins] = await batch([
		[
			`INSERT OR IGNORE INTO requests (id, listing_id, from_user, intro) SELECT ?, ?, ?, ?
			 WHERE (SELECT COUNT(*) FROM requests WHERE from_user = ? AND date(created_at, '+3 hours') = date('now', '+3 hours')) < ?`,
			id,
			l!.id,
			user.id,
			text,
			user.id,
			DAILY_LIMIT
		],
		['INSERT INTO messages (request_id, sender, body) SELECT id, from_user, intro FROM requests WHERE id = ?', id],
		['INSERT INTO chat_members (request_id, user_id) SELECT id, from_user FROM requests WHERE id = ?', id],
		['INSERT INTO chat_members (request_id, user_id) SELECT r.id, l.user_id FROM requests r JOIN listings l ON l.id = r.listing_id WHERE r.id = ?', id]
	]);
	if (!ins.changes) return { ok: false, error: (await usedToday(user.id)) >= DAILY_LIMIT ? 'limit' : 'duplicate' };
	await firstNews(user, id, origin);
	return { ok: true, id };
}

// The match page: both people shared their number in the chat. The number is the one they typed there;
// nobody's sign-in phone or email is ever shown.
export type Match = { request: RequestRow; listing: Listing; me: User; other: { first_name: string; university: string | null }; whatsapp: string; iAmHost: boolean };

export async function matchFor(user: User, requestId: string): Promise<Match | null> {
	const c = await chat(user, requestId);
	if (!c?.number.theirs) return null;
	const r = (await one('SELECT * FROM requests WHERE id = ?', requestId)) as RequestRow;
	const l = await getListing(r.listing_id);
	if (!l || r.status !== 'accepted') return null;
	return { request: r, listing: l, me: user, other: { first_name: c.other.first_name, university: c.other.university }, whatsapp: c.number.theirs, iAmHost: c.iAmHost };
}

export async function block(user: User, otherId: string): Promise<void> {
	await run('INSERT OR IGNORE INTO blocks (blocker, blocked) VALUES (?, ?)', user.id, otherId);
}

export const REPORT_REASONS = ['scam', 'fake', 'agent', 'harassment', 'unsafe', 'other'] as const;

export async function report(input: { reporterUser?: string; reporterVisitor?: string; listingId?: string; userId?: string; chat?: string; reason: string; note?: string }): Promise<string | null> {
	if (!(REPORT_REASONS as readonly string[]).includes(input.reason)) return null;
	const recent = await one(`SELECT COUNT(*) AS n FROM reports WHERE (reporter_user = ? OR reporter_visitor = ?) AND created_at > datetime('now','-1 day')`, input.reporterUser ?? '', input.reporterVisitor ?? '') as { n: number };
	if (recent.n >= 10) return null;
	const id = longId();
	await run('INSERT INTO reports (id, reporter_user, reporter_visitor, listing_id, user_id, chat, reason, note) VALUES (?,?,?,?,?,?,?,?)', id, input.reporterUser ?? null, input.reporterVisitor ?? null, input.listingId ?? null, input.userId ?? null, input.chat ?? null, input.reason, input.note?.slice(0, 500) ?? null);
	return id;
}
