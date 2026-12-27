// Users and sessions. People sign in with Google (google.ts). The phone login below, a 6-digit code,
// is for development and tests until the phone step comes back.
import { one, run, batch } from './db.ts';
import { longId, sha256, otpCode, shortId } from './ids.ts';
import { send, providerReady, devDelivery } from './notify.ts';
import { gatewayReady, sendGatewayCode } from './gateway.ts';

export type Gender = 'f' | 'm' | 'x';
export type User = {
	id: string;
	phone: string; // 'google:<sub>' until this person adds a phone: check hasPhone() first
	email: string | null;
	google_sub: string | null;
	first_name: string;
	gender: Gender;
	lang: string;
	university: string | null;
	photo: string | null;
	prompts: string;
	phone_verified_at: string;
	student_verified_at: string | null;
	student_check: string | null;
	gender_checked: number;
	banned_at: string | null;
	created_at: string;
};

const CODE_TTL_MIN = 10;
const RESEND_AFTER_S = 30;
const MAX_ATTEMPTS = 5;
export const SESSION_DAYS = 90;

// Options for the session cookie 's', the same for every way to sign in.
export function sessionCookie(url: URL) {
	return { path: '/', httpOnly: true, sameSite: 'lax' as const, secure: url.protocol === 'https:', maxAge: SESSION_DAYS * 86400 };
}

// A Google account has no phone yet: users.phone then holds the placeholder 'google:<sub>', which is
// never shown, messaged or exported. Real numbers are E.164, so they start with '+'.
export function hasPhone(phone: string): boolean {
	return phone.startsWith('+');
}

// Persian and Arabic keyboards type their own digits: ۰۹۱۲ and ٠٩١٢ both mean 0912.
export function latinDigits(s: string): string {
	return s.replace(/[\u06F0-\u06F9\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) & 15));
}

// Accepts what people type: "0532 123 45 67", "+90 532...", "0098 912...", "+98 912 ...".
export function normalizePhone(raw: string): string | null {
	let s = latinDigits(raw).replace(/[\s\-().]/g, '');
	if (s.startsWith('00')) s = '+' + s.slice(2);
	if (/^05\d{9}$/.test(s)) s = '+90' + s.slice(1);
	if (/^5\d{9}$/.test(s)) s = '+90' + s;
	if (/^09\d{9}$/.test(s)) s = '+98' + s.slice(1);
	if (!/^\+[1-9]\d{7,14}$/.test(s)) return null;
	return s;
}

export type StartResult =
	| { ok: true; resendIn: number }
	| { ok: false; error: 'phone' | 'phone_tr' | 'name' | 'gender' | 'wait' | 'no_channel'; wait?: number };

export async function startLogin(
	rawPhone: string,
	pending: { first_name?: string; gender?: string; lang?: string }
): Promise<StartResult & { phone?: string }> {
	const phone = normalizePhone(rawPhone);
	if (!phone) return { ok: false, error: 'phone' };
	// For now, Turkish numbers only: the WhatsApp Business account sends the code (Aryan, 2026-12-16).
	if (!phone.startsWith('+90')) return { ok: false, error: 'phone_tr', phone };
	const existing = await one('SELECT id FROM users WHERE phone = ?', phone);
	const prevRow = await one('SELECT sent_at, pending FROM otp WHERE phone = ?', phone) as { sent_at: string; pending: string } | undefined;
	if (!existing && !pending.first_name && !pending.gender && prevRow) {
		// "Send a new code" from the code screen posts only the phone: keep what they gave the first time.
		pending = { ...(JSON.parse(prevRow.pending) as typeof pending), ...(pending.lang ? { lang: pending.lang } : {}) };
	}
	if (!existing) {
		const name = (pending.first_name ?? '').trim();
		if (name.length < 1 || name.length > 40) return { ok: false, error: 'name', phone };
		if (!['f', 'm', 'x'].includes(pending.gender ?? '')) return { ok: false, error: 'gender', phone };
	}
	if (prevRow) {
		const ago = (Date.now() - Date.parse(prevRow.sent_at)) / 1000;
		if (ago < RESEND_AFTER_S) return { ok: false, error: 'wait', wait: Math.ceil(RESEND_AFTER_S - ago), phone };
	}
	// WhatsApp when the Business account is set up; until then Telegram Gateway (same effort for
	// the person: type the number, read the code in a notification, type it).
	const viaGateway = !providerReady('whatsapp') && gatewayReady();
	if (!providerReady('whatsapp') && !viaGateway && !devDelivery()) return { ok: false, error: 'no_channel', phone };
	const code = otpCode();
	const now = new Date();
	// The resend wait is part of the write, so two quick taps can't send two codes.
	const saved = await run(
		`INSERT INTO otp (phone, code_hash, expires_at, attempts, sent_at, pending) VALUES (?, ?, ?, 0, ?, ?)
		 ON CONFLICT(phone) DO UPDATE SET code_hash=excluded.code_hash, expires_at=excluded.expires_at,
		 attempts=0, sent_at=excluded.sent_at, pending=excluded.pending WHERE otp.sent_at <= ?`,
		phone,
		sha256(phone + ':' + code),
		new Date(now.getTime() + CODE_TTL_MIN * 60_000).toISOString(),
		now.toISOString(),
		JSON.stringify({ first_name: pending.first_name?.trim(), gender: pending.gender, lang: pending.lang }),
		new Date(now.getTime() - RESEND_AFTER_S * 1000).toISOString()
	);
	if (!saved.changes) return { ok: false, error: 'wait', wait: RESEND_AFTER_S, phone };
	if (viaGateway) {
		if (!(await sendGatewayCode(phone, code, CODE_TTL_MIN * 60))) return { ok: false, error: 'no_channel', phone };
		return { ok: true, resendIn: RESEND_AFTER_S, phone };
	}
	await send('whatsapp', phone, 'otp', `BARINEST code: ${code}. Never share it with anyone.`);
	return { ok: true, resendIn: RESEND_AFTER_S, phone };
}

export type VerifyResult = { ok: true; user: User; session: string; isNew: boolean } | { ok: false; error: 'code' | 'expired' | 'locked' | 'banned' };

export async function verifyLogin(rawPhone: string, code: string): Promise<VerifyResult> {
	const phone = normalizePhone(rawPhone);
	if (!phone) return { ok: false, error: 'code' };
	// Each try spends an attempt before the compare, in one statement, so parallel guesses
	// can't get past MAX_ATTEMPTS.
	const row = (await one('UPDATE otp SET attempts = attempts + 1 WHERE phone = ? AND attempts < ? RETURNING code_hash, expires_at, pending', phone, MAX_ATTEMPTS)) as
		| { code_hash: string; expires_at: string; pending: string }
		| undefined;
	if (!row) return { ok: false, error: (await one('SELECT 1 FROM otp WHERE phone = ?', phone)) ? 'locked' : 'expired' };
	if (Date.parse(row.expires_at) < Date.now()) return { ok: false, error: 'expired' };
	if (sha256(phone + ':' + code.trim()) !== row.code_hash) return { ok: false, error: 'code' };
	// A code works once: only the request that deletes it signs in.
	if (!(await run('DELETE FROM otp WHERE phone = ? AND code_hash = ?', phone, row.code_hash)).changes) return { ok: false, error: 'expired' };
	let user = (await one('SELECT * FROM users WHERE phone = ?', phone)) as User | undefined;
	let isNew = false;
	if (!user) {
		const p = JSON.parse(row.pending) as { first_name: string; gender: Gender; lang?: string };
		// Two first logins at the same moment: the second insert does nothing and both read the same user.
		const created = await run(
			`INSERT INTO users (id, phone, first_name, gender, lang, phone_verified_at) VALUES (?, ?, ?, ?, ?, datetime('now')) ON CONFLICT(phone) DO NOTHING`,
			shortId(10),
			phone,
			p.first_name,
			p.gender,
			p.lang === 'tr' ? 'tr' : 'en'
		);
		isNew = created.changes > 0;
		user = (await one('SELECT * FROM users WHERE phone = ?', phone)) as User;
	}
	if (user.banned_at) return { ok: false, error: 'banned' };
	return { ok: true, user, session: await createSession(user.id), isNew };
}

export async function createSession(userId: string): Promise<string> {
	const token = longId();
	await run('INSERT INTO sessions (id, user_id, expires_at) VALUES (?, ?, ?)', sha256(token),
		userId,
		new Date(Date.now() + SESSION_DAYS * 86_400_000).toISOString());
	return token;
}

export async function userFromSession(token: string | undefined): Promise<User | null> {
	if (!token) return null;
	const row = await one(`SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id
			 WHERE s.id = ? AND s.expires_at > ? AND u.banned_at IS NULL`, sha256(token), new Date().toISOString()) as User | undefined;
	return row ?? null;
}

export async function endSession(token: string | undefined): Promise<void> {
	if (token) await run('DELETE FROM sessions WHERE id = ?', sha256(token));
}

export function isOperator(user: User | null): boolean {
	if (!user) return false;
	const list = (v: string | undefined) => (v ?? '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
	// Only Google sets users.email, and only after it verified the address.
	return list(process.env.OPERATOR_PHONES).includes(user.phone) || (user.email !== null && list(process.env.OPERATOR_EMAILS).includes(user.email.toLowerCase()));
}

// Every row spelled out, in one transaction: deletion must not depend on the database enforcing
// foreign keys (P15, KVKK). Photos and documents go in the same transaction.
export async function deleteAccount(userId: string): Promise<void> {
	const mine = 'SELECT id FROM listings WHERE user_id = ?';
	const photo = `SELECT file FROM photos WHERE listing_id IN (${mine})`;
	await batch([
		[
			`DELETE FROM media WHERE name IN (SELECT file || '.webp' FROM (${photo}) UNION ALL SELECT file || '-s.webp' FROM (${photo}) UNION ALL SELECT file || '-og.jpg' FROM (${photo}))`,
			userId,
			userId,
			userId
		],
		[`DELETE FROM media WHERE name IN (SELECT photo || '.webp' FROM users WHERE id = ? UNION ALL SELECT photo || '-s.webp' FROM users WHERE id = ?)`, userId, userId],
		[`DELETE FROM media WHERE name IN (SELECT 'docs/' || file || '.webp' FROM student_docs WHERE user_id = ? AND file IS NOT NULL)`, userId],
		[`DELETE FROM photos WHERE listing_id IN (${mine})`, userId],
		[`DELETE FROM shares WHERE listing_id IN (${mine})`, userId],
		[`DELETE FROM listing_places WHERE listing_id IN (${mine})`, userId],
		// A chat goes for both people: half a conversation is still this person's words.
		[`DELETE FROM messages WHERE request_id IN (SELECT id FROM requests WHERE from_user = ? OR listing_id IN (${mine}))`, userId, userId],
		[`DELETE FROM chat_members WHERE request_id IN (SELECT id FROM requests WHERE from_user = ? OR listing_id IN (${mine}))`, userId, userId],
		[`DELETE FROM requests WHERE from_user = ? OR listing_id IN (${mine})`, userId, userId],
		['DELETE FROM listings WHERE user_id = ?', userId],
		['DELETE FROM sessions WHERE user_id = ?', userId],
		['DELETE FROM profiles WHERE user_id = ?', userId],
		['DELETE FROM saved_searches WHERE user_id = ?', userId],
		['DELETE FROM student_docs WHERE user_id = ?', userId],
		// Copies of messages we sent this person (they hold their phone or email), and their own blocks.
		['DELETE FROM outbox WHERE to_addr IN (SELECT phone FROM users WHERE id = ? UNION ALL SELECT email FROM users WHERE id = ? AND email IS NOT NULL)', userId, userId],
		['DELETE FROM blocks WHERE blocker = ?', userId],
		['DELETE FROM users WHERE id = ?', userId]
	]);
}
