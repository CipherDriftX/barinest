// Operator console data (P17). Every function assumes the caller checked isOperator.
import { db } from './db.ts';
import { shortId } from './ids.ts';
import { groupPost } from './text.ts';
import { deleteFile } from './photos.ts';
import type { Listing } from './listings.ts';
import type { Lang } from '../i18n/index.ts';

export type Target = { id: number; code: string; name: string; kind: string; lang: Lang; active: number };

export function targets(): Target[] {
	return db().prepare('SELECT * FROM share_targets WHERE active = 1 ORDER BY name').all() as Target[];
}

export function addTarget(name: string, kind: string, lang: string): void {
	const k = ['whatsapp', 'telegram', 'other'].includes(kind) ? kind : 'whatsapp';
	db().prepare('INSERT INTO share_targets (code, name, kind, lang) VALUES (?, ?, ?, ?)').run(shortId(5), name.slice(0, 80), k, lang === 'tr' ? 'tr' : 'en');
}

export function queue(origin: string) {
	const ts = targets();
	const listings = db().prepare("SELECT * FROM listings WHERE status = 'active' ORDER BY created_at DESC LIMIT 100").all() as Listing[];
	return listings.map((l) => {
		const done = new Map(
			(db().prepare('SELECT target_id, posted_at FROM shares WHERE listing_id = ?').all(l.id) as { target_id: number; posted_at: string }[]).map((s) => [s.target_id, s.posted_at])
		);
		return {
			id: l.id,
			kind: l.kind,
			district: l.district,
			created_at: l.created_at,
			targets: ts.map((t) => ({ id: t.id, name: t.name, kind: t.kind, posted_at: done.get(t.id) ?? null, text: groupPost(l, t.lang, origin, t.code) }))
		};
	});
}

export function markPosted(listingId: string, targetId: number, by: string): void {
	db().prepare('INSERT OR IGNORE INTO shares (listing_id, target_id, by_user) VALUES (?, ?, ?)').run(listingId, targetId, by);
}

export function pendingDocs() {
	return db()
		.prepare("SELECT d.id, d.created_at, d.university, u.first_name, u.gender FROM student_docs d JOIN users u ON u.id = d.user_id WHERE d.status = 'pending' ORDER BY d.created_at")
		.all() as { id: string; created_at: string; university: string | null; first_name: string; gender: string }[];
}

export function reviewDoc(id: string, approve: boolean, check: string, genderChecked: boolean, by: string): void {
	const d = db().prepare('SELECT * FROM student_docs WHERE id = ?').get(id) as { user_id: string; file: string | null } | undefined;
	if (!d) return;
	if (d.file) deleteFile(`docs/${d.file}.webp`); // the image is deleted after review, either way (PLAN 8, KVKK)
	db().prepare("UPDATE student_docs SET status = ?, file = NULL, reviewed_at = datetime('now'), reviewed_by = ? WHERE id = ?").run(approve ? 'approved' : 'rejected', by, id);
	if (approve)
		db().prepare("UPDATE users SET student_verified_at = datetime('now'), student_check = ?, gender_checked = ? WHERE id = ?").run(check.slice(0, 120), genderChecked ? 1 : 0, d.user_id);
}

export function docFile(id: string): string | null {
	const d = db().prepare("SELECT file FROM student_docs WHERE id = ? AND status = 'pending'").get(id) as { file: string | null } | undefined;
	return d?.file ?? null;
}

export function videoQueue() {
	return db().prepare("SELECT id, district, created_at FROM listings WHERE status = 'active' AND kind = 'room' AND video_checked_at IS NULL ORDER BY created_at").all() as { id: string; district: string; created_at: string }[];
}

export function markVideo(id: string): void {
	db().prepare("UPDATE listings SET video_checked_at = date('now', '+3 hours') WHERE id = ?").run(id);
}

export function openReports() {
	return db()
		.prepare(
			`SELECT r.*, u.first_name AS user_name, l.district FROM reports r LEFT JOIN users u ON u.id = r.user_id
			 LEFT JOIN listings l ON l.id = r.listing_id WHERE r.status = 'open' ORDER BY r.created_at`
		)
		.all() as { id: string; reason: string; note: string | null; listing_id: string | null; user_id: string | null; user_name: string | null; district: string | null; created_at: string }[];
}

export function actOnReport(id: string, action: 'warned' | 'hidden' | 'banned' | 'dismissed', by: string): void {
	const r = db().prepare('SELECT * FROM reports WHERE id = ?').get(id) as { listing_id: string | null; user_id: string | null } | undefined;
	if (!r) return;
	if (action === 'hidden' && r.listing_id) db().prepare("UPDATE listings SET status = 'hidden' WHERE id = ?").run(r.listing_id);
	if (action === 'banned' && r.user_id) {
		db().prepare("UPDATE users SET banned_at = datetime('now') WHERE id = ?").run(r.user_id);
		db().prepare("UPDATE listings SET status = 'hidden' WHERE user_id = ? AND status = 'active'").run(r.user_id);
		db().prepare('DELETE FROM sessions WHERE user_id = ?').run(r.user_id);
	}
	db().prepare("UPDATE reports SET status = ?, acted_at = datetime('now'), acted_by = ? WHERE id = ?").run(action, by, id);
}

export function numbers() {
	const n = (sql: string) => (db().prepare(sql).get() as { n: number }).n;
	const firsts = db()
		.prepare(
			`SELECT (julianday(MIN(r.created_at)) - julianday(l.created_at)) * 24 AS h FROM listings l
			 JOIN requests r ON r.listing_id = l.id GROUP BY l.id ORDER BY h`
		)
		.all() as { h: number }[];
	const median = firsts.length ? firsts[Math.floor(firsts.length / 2)].h : null;
	return {
		listings_active: n("SELECT COUNT(*) AS n FROM listings WHERE status = 'active'"),
		listings_total: n('SELECT COUNT(*) AS n FROM listings'),
		requests: n('SELECT COUNT(*) AS n FROM requests'),
		matches: n("SELECT COUNT(*) AS n FROM requests WHERE status = 'accepted'"),
		found: n('SELECT COUNT(*) AS n FROM found_events'),
		found_matched: n('SELECT COUNT(*) AS n FROM found_events WHERE elsewhere = 0'),
		users: n('SELECT COUNT(*) AS n FROM users'),
		median_first_h: median === null ? null : Math.round(median * 10) / 10,
		by_university: db().prepare("SELECT COALESCE(university, '-') AS k, COUNT(*) AS n FROM listings GROUP BY university ORDER BY n DESC").all() as { k: string; n: number }[],
		by_group: db()
			.prepare('SELECT COALESCE(t.name, v.target_code, \'-\') AS k, COUNT(DISTINCT v.visitor) AS n FROM views v LEFT JOIN share_targets t ON t.code = v.target_code GROUP BY v.target_code ORDER BY n DESC')
			.all() as { k: string; n: number }[]
	};
}

export function outbox() {
	return db().prepare('SELECT id, channel, to_addr, kind, body, status, created_at FROM outbox ORDER BY id DESC LIMIT 50').all() as { id: number; channel: string; to_addr: string; kind: string; body: string; status: string; created_at: string }[];
}
