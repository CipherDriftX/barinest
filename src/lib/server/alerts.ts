// Saved searches (P12) and the only messages we send unasked: a real new fit, or a host
// who hasn't answered a request in 48 h. Never "we miss you" (PLAN 2.5).
import { one, all, run } from './db.ts';
import { longId } from './ids.ts';
import { misses, type Filters, type Listing } from './listings.ts';
import { send, type Channel } from './notify.ts';
import { hasPhone } from './auth.ts';
import { reach, tell, type Reachable } from './contact.ts';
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

export async function saveSearch(userId: string, f: Filters, channel: Channel, to: string | null): Promise<string> {
	const id = longId();
	await run('INSERT INTO saved_searches (id, user_id, query, channel, to_addr) VALUES (?, ?, ?, ?, ?)', id, userId, JSON.stringify(f), channel, to);
	return id;
}

export async function listSaved(userId: string): Promise<(Saved & { filters: Filters })[]> {
	return (await all('SELECT * FROM saved_searches WHERE user_id = ? ORDER BY created_at DESC', userId) as Saved[]).map((s) => ({ ...s, filters: JSON.parse(s.query) }));
}

export async function deleteSaved(userId: string, id: string): Promise<void> {
	await run('DELETE FROM saved_searches WHERE id = ? AND user_id = ?', id, userId);
}

export async function alertNewListing(l: Listing, origin: string): Promise<number> {
	const saved = await all('SELECT s.*, u.phone, u.lang FROM saved_searches s JOIN users u ON u.id = s.user_id WHERE u.banned_at IS NULL AND s.user_id != ?', l.user_id) as (Saved & { phone: string; lang: string })[];
	let sent = 0;
	for (const s of saved) {
		if (misses(l, JSON.parse(s.query)).length) continue;
		if (l.women_only && !(await one("SELECT 1 FROM users WHERE id = ? AND gender = 'f'", s.user_id))) continue;
		const to = s.channel !== 'whatsapp' ? s.to_addr : hasPhone(s.phone) ? s.phone : null;
		if (!to) continue;
		const lang = isLang(s.lang) ? s.lang : 'en';
		const head = lang === 'tr' ? 'Aramana uyan yeni bir ilan:' : 'A new listing fits your search:';
		const subject = l.kind === 'team'
			? lang === 'tr' ? 'Aramana uyan yeni bir ekip' : 'A new team-up fits your search'
			: lang === 'tr' ? 'Aramana uyan yeni bir oda' : 'A new room fits your search';
		const body = `${head}\n${groupPost(l, lang, origin, 'alert')}${s.channel === 'email' ? `\n\n${lang === 'tr' ? 'Bu uyarıları durdur' : 'Stop these alerts'}: ${origin}/alerts` : ''}`;
		if (await send(s.channel, to, 'new_fit', body, subject)) sent++;
		await run("UPDATE saved_searches SET last_sent_at = datetime('now') WHERE id = ?", s.id);
	}
	return sent;
}

// Runs from a daily cron on Vercel (hourly on a plain Node server): one gentle nudge per request,
// after 48 h without an answer.
export async function nudgeHosts(origin: string): Promise<number> {
	const rows = await all(`SELECT r.id, u.phone, u.email, u.lang, su.first_name FROM requests r JOIN listings l ON l.id = r.listing_id
			 JOIN users u ON u.id = l.user_id JOIN users su ON su.id = r.from_user
			 WHERE r.status IN ('sent','seen') AND r.nudged_at IS NULL AND r.created_at < datetime('now','-48 hours') AND l.status = 'active' AND su.banned_at IS NULL
			 AND NOT EXISTS (SELECT 1 FROM messages m WHERE m.request_id = r.id AND m.sender = l.user_id)
			 AND NOT EXISTS (SELECT 1 FROM blocks b WHERE (b.blocker = l.user_id AND b.blocked = r.from_user) OR (b.blocker = r.from_user AND b.blocked = l.user_id))`) as (Reachable & { id: string; lang: string; first_name: string })[];
	let nudged = 0;
	for (const r of rows) {
		if (!reach(r)) continue;
		const tr = r.lang === 'tr';
		const text = tr ? `${r.first_name} 2 gündür cevabını bekliyor. Cevap ver: ${origin}/messages/${r.id}` : `${r.first_name} has waited 2 days for your answer. Answer here: ${origin}/messages/${r.id}`;
		// Claim the nudge before sending, so two runs at once can't send it twice.
		if (!(await run("UPDATE requests SET nudged_at = datetime('now') WHERE id = ? AND nudged_at IS NULL", r.id)).changes) continue;
		if (await tell(r, 'nudge', text, tr ? `${r.first_name} cevabını bekliyor` : `${r.first_name} is waiting for your answer`)) nudged++;
	}
	return nudged;
}
