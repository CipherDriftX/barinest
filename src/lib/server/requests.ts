// Request → accept → WhatsApp handoff (P8, P9, P10). Every safety rule lives here, on the
// server, so no client can skip it (D5).
import { one, all, run, batch } from './db.ts';
import { longId } from './ids.ts';
import { getListing, type Listing } from './listings.ts';
import { tell, type Reachable } from './contact.ts';
import { hasPhone, type User } from './auth.ts';
import { numberIn } from './chat.ts';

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
	const host = await one('SELECT phone, email, first_name, lang FROM users WHERE id = ?', l!.user_id) as Reachable & { first_name: string; lang: string };
	const htr = host.lang === 'tr';
	await tell(
		host,
		'new_request',
		htr
			? `${user.first_name} ilanına istek gönderdi. Kabul veya ret: ${origin}/requests`
			: `${user.first_name} sent a request for your listing. Accept or decline: ${origin}/requests`,
		htr ? `${user.first_name} odan için istek gönderdi` : `${user.first_name} asked about your room`
	);
	return { ok: true, id };
}

export type Incoming = RequestRow & { listing: Pick<Listing, 'id' | 'kind' | 'district' | 'rent_share'>; from: Pick<User, 'first_name' | 'gender' | 'university' | 'student_verified_at' | 'student_check'> & { phone_verified: boolean; google: boolean; profile_facts: string | null; profile_move_in: string | null; profile_university: string | null } };

export async function incoming(user: User): Promise<Incoming[]> {
	const rows = await all(`SELECT r.*, l.kind, l.district, l.rent_share, u.first_name, u.gender, u.university, u.student_verified_at,
			 u.student_check, u.phone AS from_phone, u.google_sub AS from_google, p.facts AS profile_facts, p.move_in AS profile_move_in, p.university AS profile_university
			 FROM requests r JOIN listings l ON l.id = r.listing_id JOIN users u ON u.id = r.from_user
			 LEFT JOIN profiles p ON p.user_id = r.from_user
			 WHERE l.user_id = ? AND r.status != 'withdrawn' AND u.banned_at IS NULL
			 AND NOT EXISTS (SELECT 1 FROM blocks b WHERE (b.blocker = ? AND b.blocked = r.from_user) OR (b.blocker = r.from_user AND b.blocked = ?))
			 ORDER BY (r.status IN ('sent','seen')) DESC, r.created_at DESC`, user.id, user.id, user.id) as Record<string, unknown>[];
	// The phone and Google id stop here: only whether they exist goes on.
	return rows.map(({ from_phone, from_google, ...r }) => ({
		...(r as unknown as RequestRow),
		listing: { id: r.listing_id as string, kind: r.kind as Listing['kind'], district: r.district as string, rent_share: r.rent_share as number },
		from: {
			first_name: r.first_name as string,
			gender: r.gender as User['gender'],
			university: (r.university as string) ?? null,
			student_verified_at: (r.student_verified_at as string) ?? null,
			student_check: (r.student_check as string) ?? null,
			phone_verified: hasPhone(from_phone as string),
			google: Boolean(from_google),
			profile_facts: (r.profile_facts as string) ?? null,
			profile_move_in: (r.profile_move_in as string) ?? null,
			profile_university: (r.profile_university as string) ?? null
		}
	}));
}

export async function markSeen(user: User): Promise<void> {
	await run(`UPDATE requests SET status = 'seen', seen_at = datetime('now')
		 WHERE status = 'sent' AND listing_id IN (SELECT id FROM listings WHERE user_id = ?)`, user.id);
}

export type Outgoing = RequestRow & { listing: Pick<Listing, 'id' | 'kind' | 'district' | 'rent_share' | 'status'> };

export async function outgoing(user: User): Promise<Outgoing[]> {
	const rows = await all(`SELECT r.*, l.kind, l.district, l.rent_share, l.status AS listing_status FROM requests r
			 JOIN listings l ON l.id = r.listing_id WHERE r.from_user = ? ORDER BY r.created_at DESC`, user.id) as Record<string, unknown>[];
	return rows.map((r) => ({
		...(r as unknown as RequestRow),
		status: (r.listing_status === 'filled' && r.status !== 'accepted' ? 'filled' : r.status) as RequestRow['status'],
		listing: { id: r.listing_id as string, kind: r.kind as Listing['kind'], district: r.district as string, rent_share: r.rent_share as number, status: r.listing_status as Listing['status'] }
	}));
}

export async function decide(user: User, requestId: string, accept: boolean, reason: string | null, origin: string): Promise<boolean> {
	const r = await one(`SELECT r.*, l.user_id AS host_id FROM requests r JOIN listings l ON l.id = r.listing_id WHERE r.id = ?`, requestId) as (RequestRow & { host_id: string }) | undefined;
	if (!r || r.host_id !== user.id || !['sent', 'seen'].includes(r.status)) return false;
	const reasons = ['filled_soon', 'not_fit', 'other_person'];
	// Only an undecided request changes, so a double tap can't send two messages.
	const upd = await run(
		`UPDATE requests SET status = ?, decided_at = datetime('now'), decline_reason = ? WHERE id = ? AND status IN ('sent','seen')`,
		accept ? 'accepted' : 'declined',
		!accept && reason && reasons.includes(reason) ? reason : null,
		r.id
	);
	if (!upd.changes) return false;
	const seeker = await one('SELECT phone, email, lang FROM users WHERE id = ?', r.from_user) as Reachable & { lang: string };
	const tr = seeker.lang === 'tr';
	await tell(
		seeker,
		accept ? 'accepted' : 'declined',
		accept
			? tr
				? `Eşleştiniz! ${user.first_name} isteğini kabul etti: ${origin}/match/${r.id}`
				: `It's a match. ${user.first_name} accepted your request: ${origin}/match/${r.id}`
			: tr
				? `${user.first_name} bu sefer kabul etmedi. Benzer odalar: ${origin}/`
				: `${user.first_name} said no this time. Similar rooms: ${origin}/`,
		accept
			? tr
				? `${user.first_name} isteğini kabul etti`
				: `${user.first_name} accepted your request`
			: tr
				? `${user.first_name} isteğine cevap verdi`
				: `${user.first_name} answered your request`
	);
	return true;
}

// The only place a phone number or email leaves the server: both sides of an accepted request.
export type Match = { request: RequestRow; listing: Listing; me: User; other: { first_name: string; phone: string; email: string | null; photo: string | null; university: string | null }; iAmHost: boolean };

export async function matchFor(user: User, requestId: string): Promise<Match | null> {
	const r = await one('SELECT * FROM requests WHERE id = ?', requestId) as RequestRow | undefined;
	if (!r || r.status !== 'accepted') return null;
	const l = await getListing(r.listing_id);
	if (!l) return null;
	const iAmHost = l.user_id === user.id;
	if (!iAmHost && r.from_user !== user.id) return null;
	if (await blockedBetween(l.user_id, r.from_user)) return null;
	const otherId = iAmHost ? r.from_user : l.user_id;
	const other = await one('SELECT first_name, phone, email, photo, university FROM users WHERE id = ?', otherId) as Match['other'];
	return { request: r, listing: l, me: user, other, iAmHost };
}

export async function block(user: User, otherId: string): Promise<void> {
	await run('INSERT OR IGNORE INTO blocks (blocker, blocked) VALUES (?, ?)', user.id, otherId);
}

export const REPORT_REASONS = ['scam', 'fake', 'agent', 'harassment', 'unsafe', 'other'] as const;

export async function report(input: { reporterUser?: string; reporterVisitor?: string; listingId?: string; userId?: string; reason: string; note?: string }): Promise<string | null> {
	if (!(REPORT_REASONS as readonly string[]).includes(input.reason)) return null;
	const recent = await one(`SELECT COUNT(*) AS n FROM reports WHERE (reporter_user = ? OR reporter_visitor = ?) AND created_at > datetime('now','-1 day')`, input.reporterUser ?? '', input.reporterVisitor ?? '') as { n: number };
	if (recent.n >= 10) return null;
	const id = longId();
	await run('INSERT INTO reports (id, reporter_user, reporter_visitor, listing_id, user_id, reason, note) VALUES (?,?,?,?,?,?,?)', id, input.reporterUser ?? null, input.reporterVisitor ?? null, input.listingId ?? null, input.userId ?? null, input.reason, input.note?.slice(0, 500) ?? null);
	return id;
}
