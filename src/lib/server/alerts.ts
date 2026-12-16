// Saved searches (P12) and the only messages we send unasked: a real new fit, or a host
// who hasn't answered a request in 48 h. Never "we miss you" (PLAN 2.5).
import { db } from './db.ts';
import { longId } from './ids.ts';
import { misses, type Filters, type Listing } from './listings.ts';
import { send, type Channel } from './notify.ts';
import { groupPost } from './text.ts';
import { isLang } from '../i18n/index.ts';

export type Saved = { id: string; user_id: string; query: string; channel: Channel; to_addr: string | null; created_at: string };

export function filtersFromQuery(q: URLSearchParams): Filters {
	const f: Filters = {};
	const kind = q.get('kind');
	if (kind === 'room' || kind === 'team') f.kind = kind;
	const budget = Number(q.get('budget'));
	if (budget > 0) f.budget = Math.round(budget);
	const near = q.get('near') ?? '';
	if (near.startsWith('u:')) f.university = near.slice(2);
	if (near.startsWith('d:')) f.district = near.slice(2);
	const by = q.get('move_by');
	if (by && /^\d{4}-\d{2}-\d{2}$/.test(by)) f.move_by = by;
	if (q.get('ikamet') === '1') f.ikamet_ready = true;
	if (q.get('women') === '1') f.women_only = true;
	return f;
}

export function queryFromFilters(f: Filters): string {
	const q = new URLSearchParams();
	if (f.kind) q.set('kind', f.kind);
	if (f.budget) q.set('budget', String(f.budget));
	if (f.university) q.set('near', 'u:' + f.university);
	else if (f.district) q.set('near', 'd:' + f.district);
	if (f.move_by) q.set('move_by', f.move_by);
	if (f.ikamet_ready) q.set('ikamet', '1');
	if (f.women_only) q.set('women', '1');
	return q.toString();
}

export function filtersFromListing(l: Listing): Filters {
	return { kind: l.kind, district: l.district, budget: Math.ceil((l.rent_share * 1.15) / 500) * 500, women_only: Boolean(l.women_only) || undefined, ikamet_ready: l.kind === 'room' ? true : undefined };
}

export function saveSearch(userId: string, f: Filters, channel: Channel, to: string | null): string {
	const id = longId();
	db().prepare('INSERT INTO saved_searches (id, user_id, query, channel, to_addr) VALUES (?, ?, ?, ?, ?)').run(id, userId, JSON.stringify(f), channel, to);
	return id;
}

export function listSaved(userId: string): (Saved & { filters: Filters })[] {
	return (db().prepare('SELECT * FROM saved_searches WHERE user_id = ? ORDER BY created_at DESC').all(userId) as Saved[]).map((s) => ({ ...s, filters: JSON.parse(s.query) }));
}

export function deleteSaved(userId: string, id: string): void {
	db().prepare('DELETE FROM saved_searches WHERE id = ? AND user_id = ?').run(id, userId);
}

export async function alertNewListing(l: Listing, origin: string): Promise<number> {
	const all = db()
		.prepare('SELECT s.*, u.phone, u.lang FROM saved_searches s JOIN users u ON u.id = s.user_id WHERE u.banned_at IS NULL AND s.user_id != ?')
		.all(l.user_id) as (Saved & { phone: string; lang: string })[];
	let sent = 0;
	for (const s of all) {
		if (misses(l, JSON.parse(s.query)).length) continue;
		if (l.women_only && !(db().prepare("SELECT 1 FROM users WHERE id = ? AND gender = 'f'").get(s.user_id))) continue;
		const to = s.channel === 'whatsapp' ? s.phone : s.to_addr;
		if (!to) continue;
		const lang = isLang(s.lang) ? s.lang : 'en';
		const head = lang === 'tr' ? 'Aramana uyan yeni bir ilan:' : 'A new listing fits your search:';
		if (await send(s.channel, to, 'new_fit', `${head}\n${groupPost(l, lang, origin, 'alert')}`)) sent++;
		db().prepare("UPDATE saved_searches SET last_sent_at = datetime('now') WHERE id = ?").run(s.id);
	}
	return sent;
}

// Runs hourly: one gentle nudge per request, after 48 h without an answer.
export async function nudgeHosts(origin: string): Promise<number> {
	const rows = db()
		.prepare(
			`SELECT r.id, u.phone, u.lang, su.first_name FROM requests r JOIN listings l ON l.id = r.listing_id
			 JOIN users u ON u.id = l.user_id JOIN users su ON su.id = r.from_user
			 WHERE r.status IN ('sent','seen') AND r.nudged_at IS NULL AND r.created_at < datetime('now','-48 hours')`
		)
		.all() as { id: string; phone: string; lang: string; first_name: string }[];
	for (const r of rows) {
		const text = r.lang === 'tr' ? `${r.first_name} 2 gündür cevabını bekliyor. Tek dokunuşla cevap ver: ${origin}/requests` : `${r.first_name} has waited 2 days for your answer. Answer in one tap: ${origin}/requests`;
		await send('whatsapp', r.phone, 'nudge', text);
		db().prepare("UPDATE requests SET nudged_at = datetime('now') WHERE id = ?").run(r.id);
	}
	return rows.length;
}
