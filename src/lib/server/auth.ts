// Phone login: a 6-digit code by WhatsApp (P2). No passwords, no email required.
import { db } from './db.ts';
import { longId, sha256, otpCode, shortId } from './ids.ts';
import { send, providerReady, devDelivery } from './notify.ts';

export type Gender = 'f' | 'm' | 'x';
export type User = {
	id: string;
	phone: string;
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

// Accepts what people type: "0532 123 45 67", "+90 532...", "0098 912...", "+98 912 ...".
export function normalizePhone(raw: string): string | null {
	let s = raw.replace(/[\s\-().]/g, '');
	if (s.startsWith('00')) s = '+' + s.slice(2);
	if (/^05\d{9}$/.test(s)) s = '+90' + s.slice(1);
	if (/^5\d{9}$/.test(s)) s = '+90' + s;
	if (/^09\d{9}$/.test(s)) s = '+98' + s.slice(1);
	if (!/^\+[1-9]\d{7,14}$/.test(s)) return null;
	return s;
}

export type StartResult =
	| { ok: true; resendIn: number }
	| { ok: false; error: 'phone' | 'name' | 'gender' | 'wait' | 'no_channel'; wait?: number };

export async function startLogin(
	rawPhone: string,
	pending: { first_name?: string; gender?: string; lang?: string }
): Promise<StartResult & { phone?: string }> {
	const phone = normalizePhone(rawPhone);
	if (!phone) return { ok: false, error: 'phone' };
	const existing = db().prepare('SELECT id FROM users WHERE phone = ?').get(phone);
	const prevRow = db().prepare('SELECT sent_at, pending FROM otp WHERE phone = ?').get(phone) as { sent_at: string; pending: string } | undefined;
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
	if (!providerReady('whatsapp') && !devDelivery()) return { ok: false, error: 'no_channel', phone };
	const code = otpCode();
	const now = new Date();
	db().prepare(
		`INSERT INTO otp (phone, code_hash, expires_at, attempts, sent_at, pending) VALUES (?, ?, ?, 0, ?, ?)
		 ON CONFLICT(phone) DO UPDATE SET code_hash=excluded.code_hash, expires_at=excluded.expires_at,
		 attempts=0, sent_at=excluded.sent_at, pending=excluded.pending`
	).run(
		phone,
		sha256(phone + ':' + code),
		new Date(now.getTime() + CODE_TTL_MIN * 60_000).toISOString(),
		now.toISOString(),
		JSON.stringify({ first_name: pending.first_name?.trim(), gender: pending.gender, lang: pending.lang })
	);
	await send('whatsapp', phone, 'otp', `Hamkhooneh code: ${code}. Never share it with anyone.`);
	return { ok: true, resendIn: RESEND_AFTER_S, phone };
}

export type VerifyResult = { ok: true; user: User; session: string; isNew: boolean } | { ok: false; error: 'code' | 'expired' | 'locked' | 'banned' };

export function verifyLogin(rawPhone: string, code: string): VerifyResult {
	const phone = normalizePhone(rawPhone);
	if (!phone) return { ok: false, error: 'code' };
	const row = db().prepare('SELECT * FROM otp WHERE phone = ?').get(phone) as
		| { code_hash: string; expires_at: string; attempts: number; pending: string }
		| undefined;
	if (!row) return { ok: false, error: 'expired' };
	if (row.attempts >= MAX_ATTEMPTS) return { ok: false, error: 'locked' };
	if (Date.parse(row.expires_at) < Date.now()) return { ok: false, error: 'expired' };
	if (sha256(phone + ':' + code.trim()) !== row.code_hash) {
		db().prepare('UPDATE otp SET attempts = attempts + 1 WHERE phone = ?').run(phone);
		return { ok: false, error: 'code' };
	}
	db().prepare('DELETE FROM otp WHERE phone = ?').run(phone);
	let user = db().prepare('SELECT * FROM users WHERE phone = ?').get(phone) as User | undefined;
	let isNew = false;
	if (!user) {
		const p = JSON.parse(row.pending) as { first_name: string; gender: Gender; lang?: string };
		const id = shortId(10);
		db().prepare(
			`INSERT INTO users (id, phone, first_name, gender, lang, phone_verified_at) VALUES (?, ?, ?, ?, ?, datetime('now'))`
		).run(id, phone, p.first_name, p.gender, p.lang === 'tr' ? 'tr' : 'en');
		user = db().prepare('SELECT * FROM users WHERE id = ?').get(id) as User;
		isNew = true;
	}
	if (user.banned_at) return { ok: false, error: 'banned' };
	return { ok: true, user, session: createSession(user.id), isNew };
}

export function createSession(userId: string): string {
	const token = longId();
	db().prepare('INSERT INTO sessions (id, user_id, expires_at) VALUES (?, ?, ?)').run(
		sha256(token),
		userId,
		new Date(Date.now() + SESSION_DAYS * 86_400_000).toISOString()
	);
	return token;
}

export function userFromSession(token: string | undefined): User | null {
	if (!token) return null;
	const row = db()
		.prepare(
			`SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id
			 WHERE s.id = ? AND s.expires_at > ? AND u.banned_at IS NULL`
		)
		.get(sha256(token), new Date().toISOString()) as User | undefined;
	return row ?? null;
}

export function endSession(token: string | undefined): void {
	if (token) db().prepare('DELETE FROM sessions WHERE id = ?').run(sha256(token));
}

export function isOperator(user: User | null): boolean {
	if (!user) return false;
	const list = (process.env.OPERATOR_PHONES ?? '').split(',').map((s) => s.trim()).filter(Boolean);
	return list.includes(user.phone);
}
