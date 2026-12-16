import { one, all, run } from './db.ts';

// Link-preview crawlers fetch the page when a link is pasted into a chat. They are not people,
// so they never count as views (D8: no inflated numbers on the poster's status page).
const BOT = /bot|crawl|spider|preview|facebookexternalhit|WhatsApp|TelegramBot|Slack|Discord|Twitterbot|LinkedIn|SkypeUriPreview|Embedly|vkShare|Pinterest|HeadlessChrome|Lighthouse/i;

export function isBot(ua: string | null): boolean {
	return !ua || BOT.test(ua);
}

export async function recordView(listingId: string, visitor: string, ua: string | null, target: string | null): Promise<void> {
	if (isBot(ua)) return;
	const code = target && /^[a-z0-9-]{1,24}$/.test(target) ? target : null;
	await run(`INSERT OR IGNORE INTO views (listing_id, visitor, target_code, day) VALUES (?, ?, ?, date('now', '+3 hours'))`, listingId, visitor, code);
}

export async function viewStats(listingId: string): Promise<{ total: number; byTarget: { code: string | null; n: number }[] }> {
	const total = (await one('SELECT COUNT(DISTINCT visitor) AS n FROM views WHERE listing_id = ?', listingId) as { n: number }).n;
	const byTarget = await all('SELECT target_code AS code, COUNT(DISTINCT visitor) AS n FROM views WHERE listing_id = ? GROUP BY target_code ORDER BY n DESC', listingId) as { code: string | null; n: number }[];
	return { total, byTarget };
}
