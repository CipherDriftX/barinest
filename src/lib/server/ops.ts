// Operator console data (P17). Every function assumes the caller checked isOperator.
import { one, all, run } from './db.ts';
import { shortId } from './ids.ts';
import { groupPost } from './text.ts';
import { deleteMedia } from './photos.ts';
import type { Listing } from './listings.ts';
import type { Lang } from '../i18n/index.ts';

export type Target = { id: number; code: string; name: string; kind: string; lang: Lang; active: number };

export async function targets(): Promise<Target[]> {
	return await all('SELECT * FROM share_targets WHERE active = 1 ORDER BY name') as Target[];
}

export async function addTarget(name: string, kind: string, lang: string): Promise<void> {
	const k = ['whatsapp', 'telegram', 'other'].includes(kind) ? kind : 'whatsapp';
	await run('INSERT INTO share_targets (code, name, kind, lang) VALUES (?, ?, ?, ?)', shortId(5), name.slice(0, 80), k, lang === 'tr' ? 'tr' : 'en');
}

export async function queue(origin: string) {
	const ts = await targets();
	const listings = (await all("SELECT * FROM listings WHERE status = 'active' ORDER BY created_at DESC LIMIT 100")) as Listing[];
	// One query for every share, not one per listing: each query is a network round trip on Turso.
	const shares = (await all(
		"SELECT s.listing_id, s.target_id, s.posted_at FROM shares s JOIN listings l ON l.id = s.listing_id WHERE l.status = 'active'"
	)) as { listing_id: string; target_id: number; posted_at: string }[];
	const done = new Map(shares.map((s) => [`${s.listing_id}:${s.target_id}`, s.posted_at]));
	return listings.map((l) => ({
		id: l.id,
		kind: l.kind,
		district: l.district,
		created_at: l.created_at,
		targets: ts.map((t) => ({ id: t.id, name: t.name, kind: t.kind, posted_at: done.get(`${l.id}:${t.id}`) ?? null, text: groupPost(l, t.lang, origin, t.code) }))
	}));
}

export async function markPosted(listingId: string, targetId: number, by: string): Promise<void> {
	await run('INSERT OR IGNORE INTO shares (listing_id, target_id, by_user) VALUES (?, ?, ?)', listingId, targetId, by);
}

export async function pendingDocs() {
	return await all("SELECT d.id, d.created_at, d.university, u.first_name, u.gender FROM student_docs d JOIN users u ON u.id = d.user_id WHERE d.status = 'pending' ORDER BY d.created_at") as { id: string; created_at: string; university: string | null; first_name: string; gender: string }[];
}

export async function reviewDoc(id: string, approve: boolean, check: string, genderChecked: boolean, by: string): Promise<void> {
	const d = await one('SELECT * FROM student_docs WHERE id = ?', id) as { user_id: string; file: string | null } | undefined;
	if (!d) return;
	if (d.file) await deleteMedia(`docs/${d.file}.webp`); // the image is deleted after review, either way (PLAN 8, KVKK)
	await run("UPDATE student_docs SET status = ?, file = NULL, reviewed_at = datetime('now'), reviewed_by = ? WHERE id = ?", approve ? 'approved' : 'rejected', by, id);
	if (approve)
		await run("UPDATE users SET student_verified_at = datetime('now'), student_check = ?, gender_checked = ? WHERE id = ?", check.slice(0, 120), genderChecked ? 1 : 0, d.user_id);
}

export async function docFile(id: string): Promise<string | null> {
	const d = await one("SELECT file FROM student_docs WHERE id = ? AND status = 'pending'", id) as { file: string | null } | undefined;
	return d?.file ?? null;
}

export async function videoQueue() {
	return await all("SELECT id, district, created_at FROM listings WHERE status = 'active' AND kind = 'room' AND video_checked_at IS NULL ORDER BY created_at") as { id: string; district: string; created_at: string }[];
}

export async function markVideo(id: string): Promise<void> {
	await run("UPDATE listings SET video_checked_at = date('now', '+3 hours') WHERE id = ?", id);
}

// A chat report carries a copy of its last messages; no other way for our team to read a chat exists.
export async function openReports() {
	return await all(`SELECT r.*, u.first_name AS user_name, l.district FROM reports r LEFT JOIN users u ON u.id = r.user_id
			 LEFT JOIN listings l ON l.id = r.listing_id WHERE r.status = 'open' ORDER BY r.created_at`) as { id: string; reason: string; note: string | null; chat: string | null; listing_id: string | null; user_id: string | null; user_name: string | null; district: string | null; created_at: string }[];
}

export async function actOnReport(id: string, action: 'warned' | 'hidden' | 'banned' | 'dismissed', by: string): Promise<void> {
	const r = await one('SELECT * FROM reports WHERE id = ?', id) as { listing_id: string | null; user_id: string | null } | undefined;
	if (!r) return;
	if (action === 'hidden' && r.listing_id) await run("UPDATE listings SET status = 'hidden' WHERE id = ?", r.listing_id);
	if (action === 'banned' && r.user_id) {
		await run("UPDATE users SET banned_at = datetime('now') WHERE id = ?", r.user_id);
		await run("UPDATE listings SET status = 'hidden' WHERE user_id = ? AND status = 'active'", r.user_id);
		await run('DELETE FROM sessions WHERE user_id = ?', r.user_id);
	}
	await run("UPDATE reports SET status = ?, acted_at = datetime('now'), acted_by = ? WHERE id = ?", action, by, id);
}

export async function numbers() {
	const c = (await one(`SELECT
		(SELECT COUNT(*) FROM listings WHERE status = 'active') AS listings_active,
		(SELECT COUNT(*) FROM listings) AS listings_total,
		(SELECT COUNT(*) FROM requests) AS requests,
		(SELECT COUNT(*) FROM requests WHERE status = 'accepted') AS matches,
		(SELECT COUNT(*) FROM found_events) AS found,
		(SELECT COUNT(*) FROM found_events WHERE elsewhere = 0) AS found_matched,
		(SELECT COUNT(*) FROM users) AS users`)) as Record<'listings_active' | 'listings_total' | 'requests' | 'matches' | 'found' | 'found_matched' | 'users', number>;
	const firsts = (await all(`SELECT (julianday(MIN(r.created_at)) - julianday(l.created_at)) * 24 AS h FROM listings l
			 JOIN requests r ON r.listing_id = l.id GROUP BY l.id ORDER BY h`)) as { h: number }[];
	const median = firsts.length ? firsts[Math.floor(firsts.length / 2)].h : null;
	return {
		...c,
		median_first_h: median === null ? null : Math.round(median * 10) / 10,
		by_university: (await all("SELECT COALESCE(university, '-') AS k, COUNT(*) AS n FROM listings GROUP BY university ORDER BY n DESC")) as { k: string; n: number }[],
		by_group: (await all(
			"SELECT COALESCE(t.name, v.target_code, '-') AS k, COUNT(DISTINCT v.visitor) AS n FROM views v LEFT JOIN share_targets t ON t.code = v.target_code GROUP BY v.target_code ORDER BY n DESC"
		)) as { k: string; n: number }[]
	};
}

export async function outbox() {
	return await all('SELECT id, channel, to_addr, kind, body, status, created_at FROM outbox ORDER BY id DESC LIMIT 50') as { id: number; channel: string; to_addr: string; kind: string; body: string; status: string; created_at: string }[];
}
