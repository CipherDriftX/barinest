// The success number (PRODUCT.md): matches that ended in "we live together now".
// A host closes a room from Your room; a matched seeker says "we moved in" on the match page.
import { one, run, batch } from './db.ts';
import { longId } from './ids.ts';

// Host: the room is taken. Records who it went to when there was an accepted request.
export async function markFilled(userId: string, listingId: string): Promise<boolean> {
	const l = await one("SELECT id FROM listings WHERE id = ? AND user_id = ? AND status = 'active'", listingId, userId);
	if (!l) return false;
	const acc = (await one("SELECT id FROM requests WHERE listing_id = ? AND status = 'accepted' ORDER BY decided_at DESC LIMIT 1", listingId)) as { id: string } | undefined;
	await batch([
		["UPDATE listings SET status = 'filled', filled_at = datetime('now') WHERE id = ?", listingId],
		["UPDATE requests SET status = 'filled' WHERE listing_id = ? AND status IN ('sent','seen')", listingId],
		['INSERT INTO found_events (id, user_id, listing_id, request_id, elsewhere) VALUES (?, ?, ?, ?, ?)', longId(), userId, listingId, acc?.id ?? null, acc ? 0 : 1]
	]);
	return true;
}

// Either side of an accepted request: "we moved in together". Once per person and request.
export async function movedIn(userId: string, requestId: string): Promise<boolean> {
	const r = (await one(
		`SELECT r.id, r.listing_id, l.user_id AS host FROM requests r JOIN listings l ON l.id = r.listing_id
		 WHERE r.id = ? AND r.status = 'accepted' AND (r.from_user = ? OR l.user_id = ?)`,
		requestId,
		userId,
		userId
	)) as { id: string; listing_id: string; host: string } | undefined;
	if (!r) return false;
	if (await one('SELECT 1 FROM found_events WHERE user_id = ? AND request_id = ?', userId, r.id)) return true;
	await run('INSERT INTO found_events (id, user_id, listing_id, request_id, elsewhere) VALUES (?, ?, ?, ?, 0)', longId(), userId, r.listing_id, r.id);
	if (r.host === userId) await markFilled(userId, r.listing_id);
	return true;
}
