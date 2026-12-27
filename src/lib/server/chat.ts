// The chat (PLAN 4.1): one per person and listing, opened by the request message. Every rule lives
// here, on the server: who may write, how much before an answer, and when a number is shown (D5).
import { one, all, run, batch } from './db.ts';
import { hasPhone, latinDigits, normalizePhone, type User } from './auth.ts';
import { reach, tell, type Reachable } from './contact.ts';

export const MAX_TEXT = 1000;
export const BEFORE_ANSWER = 3; // messages one person can send before the other answers
const PER_MINUTE = 20;
const SHOWN = 300; // the newest messages a chat page loads
const HERE_S = 25; // an open chat asks for news every 4 to 15 s, so 25 s without a sign means "gone"

// A phone number or a direct chat link in a message. Dates, prices and price ranges are fine, and so
// is the word "WhatsApp".
export function numberIn(text: string): boolean {
	const s = latinDigits(text)
		.replace(/\b\d{4}-\d{2}-\d{2}\b|\b\d{1,2}[./-]\d{1,2}[./-]\d{2,4}\b|\b\d{4,6}\s*[-–]\s*\d{4,6}\b/g, ' | ');
	if (/\b(?:wa\.me|t\.me|api\.whatsapp\.com)\//i.test(s)) return true;
	for (const [m] of s.matchAll(/\+?\d(?:[\s().-]*\d){8,}/g)) {
		const d = m.replace(/\D/g, '');
		if ((m.startsWith('+') || d.startsWith('00')) && d.length >= 10) return true;
		if (/^(?:0?5\d{9}|905\d{9}|0?9\d{9}|989\d{9})$/.test(d)) return true;
	}
	return false;
}

type Access = {
	id: string;
	status: string;
	from_user: string;
	host_id: string;
	listing_id: string;
	kind: 'room' | 'team';
	district: string;
	rent_share: number;
	listing_status: string;
	photo: string | null;
	my_whatsapp: string | null;
	other_id: string;
	other_read: number;
	other_whatsapp: string | null;
	first_name: string;
	university: string | null;
	student_verified_at: string | null;
	phone: string;
	email: string | null;
	google_sub: string | null;
	lang: string;
};

// The one door into a chat: its two people, while neither is banned and neither blocked the other.
async function open(me: User, id: string): Promise<Access | null> {
	return ((await one(
		`SELECT r.id, r.status, r.from_user, l.user_id AS host_id, l.id AS listing_id, l.kind, l.district, l.rent_share, l.status AS listing_status,
			(SELECT file FROM photos p WHERE p.listing_id = l.id ORDER BY idx LIMIT 1) AS photo,
			c.whatsapp AS my_whatsapp, o.user_id AS other_id, o.read_id AS other_read, o.whatsapp AS other_whatsapp,
			u.first_name, u.university, u.student_verified_at, u.phone, u.email, u.google_sub, u.lang
		 FROM chat_members c JOIN chat_members o ON o.request_id = c.request_id AND o.user_id != c.user_id
		 JOIN requests r ON r.id = c.request_id JOIN listings l ON l.id = r.listing_id JOIN users u ON u.id = o.user_id
		 WHERE c.request_id = ? AND c.user_id = ? AND u.banned_at IS NULL
		 AND NOT EXISTS (SELECT 1 FROM blocks b WHERE (b.blocker = c.user_id AND b.blocked = o.user_id) OR (b.blocker = o.user_id AND b.blocked = c.user_id))`,
		id,
		me.id
	)) as Access | undefined) ?? null;
}

const closed = (a: Access): 'declined' | 'gone' | null =>
	a.status === 'declined' || a.status === 'withdrawn' ? 'declined' : a.listing_status === 'hidden' || a.listing_status === 'removed' ? 'gone' : null;
const bothShared = (a: Access) => Boolean(a.my_whatsapp && a.other_whatsapp);

// What an open chat page compares to know that something changed.
const stamp = (a: Access, lastId: number) => [lastId, a.other_read, a.status, a.listing_status, a.my_whatsapp ? 1 : 0, a.other_whatsapp ? 1 : 0].join(':');

export type Message = { id: number; mine: boolean; kind: 'text' | 'number'; body: string; at: string };
export type Chat = {
	id: string;
	iAmHost: boolean;
	closed: 'declined' | 'gone' | null;
	canDecline: boolean;
	listing: { id: string; kind: 'room' | 'team'; district: string; rent_share: number; filled: boolean; photo: string | null };
	other: { first_name: string; university: string | null; phone_verified: boolean; google: boolean; student: boolean };
	messages: Message[];
	seenId: number; // the other person has read up to here
	answered: boolean; // the other person has written at least once
	left: number | null; // messages left before an answer; null when there is no limit
	number: { mine: string | null; offered: boolean; theirs: string | null };
	stamp: string;
};

export async function chat(me: User, id: string): Promise<Chat | null> {
	const a = await open(me, id);
	if (!a) return null;
	const rows = (await all('SELECT id, sender, kind, body, created_at FROM messages WHERE request_id = ? ORDER BY id DESC LIMIT ?', id, SHOWN)) as {
		id: number; sender: string; kind: Message['kind']; body: string; created_at: string;
	}[];
	rows.reverse();
	const answered = rows.some((m) => m.sender !== me.id);
	const iAmHost = a.host_id === me.id;
	return {
		id: a.id,
		iAmHost,
		closed: closed(a),
		canDecline: iAmHost && (a.status === 'sent' || a.status === 'seen'),
		listing: { id: a.listing_id, kind: a.kind, district: a.district, rent_share: a.rent_share, filled: a.listing_status === 'filled', photo: a.photo },
		other: { first_name: a.first_name, university: a.university, phone_verified: hasPhone(a.phone), google: Boolean(a.google_sub), student: Boolean(a.student_verified_at) },
		messages: rows.map((m) => ({ id: m.id, mine: m.sender === me.id, kind: m.kind, body: m.body, at: m.created_at })),
		seenId: a.other_read,
		answered,
		left: answered ? null : Math.max(0, BEFORE_ANSWER - rows.length),
		// Their number leaves the server only when both people shared theirs.
		number: { mine: a.my_whatsapp, offered: a.other_whatsapp !== null, theirs: bothShared(a) ? a.other_whatsapp : null },
		stamp: stamp(a, rows.at(-1)?.id ?? 0)
	};
}

// "Anything new?" from an open chat page: one short query, and a sign that this person is here.
export async function pulse(me: User, id: string): Promise<string | null> {
	const a = await open(me, id);
	if (!a) return null;
	await run("UPDATE chat_members SET seen_at = datetime('now') WHERE request_id = ? AND user_id = ? AND (seen_at IS NULL OR seen_at < datetime('now','-10 seconds'))", id, me.id);
	const last = (await one('SELECT COALESCE(MAX(id), 0) AS n FROM messages WHERE request_id = ?', id)) as { n: number };
	return stamp(a, last.n);
}

export async function markRead(me: User, c: Chat): Promise<void> {
	const last = c.messages.at(-1)?.id ?? 0;
	await batch([
		["UPDATE chat_members SET read_id = MAX(read_id, ?), seen_at = datetime('now') WHERE request_id = ? AND user_id = ?", last, c.id, me.id],
		["UPDATE requests SET status = 'seen', seen_at = datetime('now') WHERE id = ? AND status = 'sent' AND from_user != ?", c.id, me.id]
	]);
}

export type Row = {
	id: string;
	listing: { kind: 'room' | 'team'; district: string; photo: string | null; filled: boolean };
	first_name: string;
	last: { mine: boolean; kind: Message['kind']; body: string; at: string };
	unread: boolean;
	matched: boolean; // both shared their number
};

const VISIBLE = `u.banned_at IS NULL AND NOT EXISTS (SELECT 1 FROM blocks b WHERE (b.blocker = c.user_id AND b.blocked = o.user_id) OR (b.blocker = o.user_id AND b.blocked = c.user_id))`;
const UNREAD = 'EXISTS (SELECT 1 FROM messages n WHERE n.request_id = c.request_id AND n.id > c.read_id AND n.sender != c.user_id)';

// Every chat of one person, newest first, as a host and as a seeker.
export async function chats(me: User): Promise<Row[]> {
	const rows = (await all(
		`SELECT c.request_id AS id, r.status, l.kind, l.district, l.status AS listing_status, u.first_name, m.sender, m.kind AS m_kind, m.body, m.created_at, ${UNREAD} AS unread,
			(SELECT file FROM photos p WHERE p.listing_id = l.id ORDER BY idx LIMIT 1) AS photo
		 FROM chat_members c JOIN chat_members o ON o.request_id = c.request_id AND o.user_id != c.user_id
		 JOIN users u ON u.id = o.user_id JOIN requests r ON r.id = c.request_id JOIN listings l ON l.id = r.listing_id
		 JOIN messages m ON m.id = (SELECT MAX(id) FROM messages WHERE request_id = c.request_id)
		 WHERE c.user_id = ? AND ${VISIBLE} ORDER BY m.id DESC LIMIT 200`,
		me.id
	)) as Record<string, string | number | null>[];
	return rows.map((r) => ({
		id: r.id as string,
		listing: { kind: r.kind as 'room' | 'team', district: r.district as string, photo: r.photo as string | null, filled: r.listing_status === 'filled' },
		first_name: r.first_name as string,
		last: { mine: r.sender === me.id, kind: r.m_kind as Message['kind'], body: (r.body as string).slice(0, 120), at: r.created_at as string },
		unread: Boolean(r.unread),
		matched: r.status === 'accepted'
	}));
}

// Chats with something new. The one that is open right now doesn't count.
export async function unreadChats(me: User, opts: { except?: string; listing?: string } = {}): Promise<number> {
	const r = (await one(
		`SELECT COUNT(*) AS n FROM chat_members c JOIN chat_members o ON o.request_id = c.request_id AND o.user_id != c.user_id
		 JOIN users u ON u.id = o.user_id JOIN requests r ON r.id = c.request_id
		 WHERE c.user_id = ? AND c.request_id != ? AND (? = '' OR r.listing_id = ?) AND ${VISIBLE} AND ${UNREAD}`,
		me.id,
		opts.except ?? '',
		opts.listing ?? '',
		opts.listing ?? ''
	)) as { n: number };
	return r.n;
}

export type SayError = 'not_found' | 'closed' | 'empty' | 'number' | 'wait' | 'slow';

export async function say(me: User, id: string, raw: string, origin: string): Promise<{ ok: true; id: number } | { ok: false; error: SayError }> {
	const a = await open(me, id);
	if (!a) return { ok: false, error: 'not_found' };
	if (closed(a)) return { ok: false, error: 'closed' };
	const text = raw.replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim().slice(0, MAX_TEXT);
	if (!text) return { ok: false, error: 'empty' };
	if (!bothShared(a) && numberIn(text)) return { ok: false, error: 'number' };
	// Both limits are part of the insert, so parallel taps can't get past them.
	const ins = await run(
		`INSERT INTO messages (request_id, sender, body) SELECT ?, ?, ?
		 WHERE (SELECT COUNT(*) FROM messages WHERE sender = ? AND created_at > datetime('now','-1 minute')) < ${PER_MINUTE}
		 AND (EXISTS (SELECT 1 FROM messages WHERE request_id = ? AND sender != ?) OR (SELECT COUNT(*) FROM messages WHERE request_id = ? AND sender = ?) < ${BEFORE_ANSWER})`,
		id, me.id, text, me.id, id, me.id, id, me.id
	);
	if (!ins.changes) return { ok: false, error: (await one('SELECT 1 FROM messages WHERE request_id = ? AND sender != ?', id, me.id)) ? 'slow' : 'wait' };
	await news(me, a, ins.lastId, 'new_message', origin);
	return { ok: true, id: ins.lastId };
}

// The WhatsApp step. Sharing says "you may have my number if I may have yours": the numbers show only
// when both people did it, and until then either can take theirs back.
export async function shareNumber(me: User, id: string, raw: string, origin: string): Promise<{ ok: true; both: boolean } | { ok: false; error: 'not_found' | 'closed' | 'phone' }> {
	const a = await open(me, id);
	if (!a) return { ok: false, error: 'not_found' };
	if (closed(a)) return { ok: false, error: 'closed' };
	const phone = normalizePhone(raw);
	if (!phone) return { ok: false, error: 'phone' };
	const [first, note, match] = await batch([
		['UPDATE chat_members SET whatsapp = ? WHERE request_id = ? AND user_id = ? AND whatsapp IS NULL', phone, id, me.id],
		["INSERT INTO messages (request_id, sender, kind) SELECT ?, ?, 'number' WHERE NOT EXISTS (SELECT 1 FROM messages WHERE request_id = ? AND sender = ? AND kind = 'number') RETURNING id", id, me.id, id, me.id],
		[
			`UPDATE requests SET status = 'accepted', decided_at = datetime('now') WHERE id = ? AND status IN ('sent','seen','filled')
			 AND (SELECT COUNT(*) FROM chat_members WHERE request_id = ? AND whatsapp IS NOT NULL) = 2`,
			id,
			id
		]
	]);
	if (!first.changes) return { ok: true, both: bothShared(a) }; // a second tap
	await news(me, a, Number(note.rows[0]?.id ?? 0), match.changes ? 'accepted' : 'wants_whatsapp', origin);
	return { ok: true, both: match.changes > 0 };
}

export async function takeBackNumber(me: User, id: string): Promise<boolean> {
	const [upd] = await batch([
		[
			`UPDATE chat_members SET whatsapp = NULL WHERE request_id = ? AND user_id = ? AND whatsapp IS NOT NULL
			 AND NOT EXISTS (SELECT 1 FROM chat_members o WHERE o.request_id = ? AND o.user_id != ? AND o.whatsapp IS NOT NULL)`,
			id, me.id, id, me.id
		],
		["DELETE FROM messages WHERE request_id = ? AND sender = ? AND kind = 'number' AND EXISTS (SELECT 1 FROM chat_members WHERE request_id = ? AND user_id = ? AND whatsapp IS NULL)", id, me.id, id, me.id]
	]);
	return upd.changes > 0;
}

export function waLink(phone: string, text: string): string {
	return `https://wa.me/${phone.replace('+', '')}?text=${encodeURIComponent(text)}`;
}

// The number to put in the field: the one they last shared, or the one they signed in with.
export async function myNumber(me: User): Promise<string> {
	const last = (await one('SELECT whatsapp FROM chat_members WHERE user_id = ? AND whatsapp IS NOT NULL ORDER BY rowid DESC LIMIT 1', me.id)) as { whatsapp: string } | undefined;
	return last?.whatsapp ?? (hasPhone(me.phone) ? me.phone : '');
}

// The host's polite no: the chat closes for both and the seeker hears it once.
export async function decline(me: User, id: string, origin: string): Promise<boolean> {
	const a = await open(me, id);
	if (!a || a.host_id !== me.id) return false;
	const upd = await run("UPDATE requests SET status = 'declined', decided_at = datetime('now') WHERE id = ? AND status IN ('sent','seen')", id);
	if (!upd.changes) return false;
	const tr = a.lang === 'tr';
	await tell(a as Reachable, 'declined', tr ? `${me.first_name} bu sefer kabul etmedi. Benzer odalar: ${origin}/` : `${me.first_name} said no this time. Similar rooms: ${origin}/`, tr ? `${me.first_name} sana cevap verdi` : `${me.first_name} answered you`);
	return true;
}

type News = 'new_request' | 'new_message' | 'wants_whatsapp' | 'accepted';

// Tells the other person once per unread chat, never while they have the chat open, and never with
// the message itself. A match is always told.
async function news(me: User, a: Pick<Access, 'id' | 'other_id' | 'kind' | 'district' | 'phone' | 'email' | 'lang'>, lastId: number, what: News, origin: string): Promise<void> {
	if (!reach(a)) return;
	const upd = await run(
		`UPDATE chat_members SET told_id = ? WHERE request_id = ? AND user_id = ?
		 AND (? = 'accepted' OR (told_id <= read_id AND (seen_at IS NULL OR seen_at < datetime('now','-${HERE_S} seconds'))))`,
		lastId, a.id, a.other_id, what
	);
	if (!upd.changes) return;
	const link = `${origin}/messages/${a.id}`;
	const n = me.first_name;
	const [subject, body] =
		a.lang === 'tr'
			? {
					new_request: [`${n} sana yazdı`, `${n}, ${a.district} ilanın için sana yazdı. Oku ve cevap ver: ${link}`],
					new_message: [`${n} sana yazdı`, `${n} sana yeni bir mesaj yazdı (${a.district} ilanı). Oku ve cevap ver: ${link}`],
					wants_whatsapp: [`${n} WhatsApp’tan devam etmek istiyor`, `${n} WhatsApp’tan devam etmek istiyor (${a.district} ilanı). Numaran, sen de paylaşırsan görünür: ${link}`],
					accepted: [`${n} numarasını paylaştı`, `Artık birbirinizin WhatsApp numarasını görebilirsiniz: ${link}`]
				}[what]
			: {
					new_request: [`${n} wrote to you`, `${n} wrote to you about your listing in ${a.district}. Read and answer: ${link}`],
					new_message: [`${n} wrote to you`, `${n} sent you a new message (listing in ${a.district}). Read and answer: ${link}`],
					wants_whatsapp: [`${n} wants to continue on WhatsApp`, `${n} wants to continue on WhatsApp (listing in ${a.district}). Your number shows only if you share it too: ${link}`],
					accepted: [`${n} shared their number`, `You can now see each other’s WhatsApp number: ${link}`]
				}[what];
	await tell(a, what, body, subject);
}

// The first message, written by sendRequest(): tell the host.
export async function firstNews(me: User, id: string, origin: string): Promise<void> {
	const a = await open(me, id);
	const m = (await one('SELECT MAX(id) AS id FROM messages WHERE request_id = ?', id)) as { id: number };
	if (a) await news(me, a, m.id, 'new_request', origin);
}

// The last messages as plain text, copied into a report so our team can check it.
export async function chatCopy(me: User, id: string): Promise<{ listingId: string; userId: string; text: string } | null> {
	const a = await open(me, id);
	if (!a) return null;
	const rows = (await all("SELECT sender, kind, body, created_at FROM messages WHERE request_id = ? ORDER BY id DESC LIMIT 30", id)) as { sender: string; kind: string; body: string; created_at: string }[];
	const text = rows
		.reverse()
		.map((m) => `${m.created_at} ${m.sender === me.id ? me.first_name + ' (reporter)' : a.first_name}: ${m.kind === 'number' ? '[wants to continue on WhatsApp]' : m.body}`)
		.join('\n');
	return { listingId: a.listing_id, userId: a.other_id, text };
}
