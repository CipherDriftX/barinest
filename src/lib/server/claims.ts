// A room the team posts for its owner (from their WhatsApp post, with their yes). It stays hidden,
// with no host, no requests and no alerts, until the owner opens the claim link and signs in.
// Then it becomes theirs and goes live. Only the sha256 of the link's token is stored.
import { all, one, run } from './db.ts';
import { longId, sha256 } from './ids.ts';
import type { User } from './auth.ts';

export const CLAIM_DAYS = 14;

export type Claimable = { id: string; kind: 'room' | 'team'; district: string; rent_share: number; move_in: string; women_only: number; team_size: number | null; photo: string | null };
export type Pending = { id: string; kind: 'room' | 'team'; district: string; rent_share: number; created_at: string; claim_expires: string; expired: number };

// Hides the room for its owner and returns a fresh token. A new token replaces the old one, so an
// older link stops working.
export async function holdForOwner(listingId: string): Promise<string> {
	const token = longId();
	await run(
		`UPDATE listings SET status = 'hidden', claim_hash = ?, claim_expires = datetime('now', '+${CLAIM_DAYS} days') WHERE id = ?`,
		sha256(token),
		listingId
	);
	return token;
}

// Only for a room that is still waiting for its owner, never one hidden by a report.
export async function renewLink(listingId: string): Promise<string | null> {
	if (!(await one("SELECT 1 FROM listings WHERE id = ? AND status = 'hidden' AND claim_hash IS NOT NULL", listingId))) return null;
	return holdForOwner(listingId);
}

export async function claimable(token: string): Promise<Claimable | null> {
	const l = await one(
		`SELECT id, kind, district, rent_share, move_in, women_only, team_size FROM listings
		 WHERE claim_hash = ? AND claim_expires > datetime('now') AND status = 'hidden'`,
		sha256(token)
	) as Omit<Claimable, 'photo'> | undefined;
	if (!l) return null;
	const p = await one('SELECT file FROM photos WHERE listing_id = ? ORDER BY idx LIMIT 1', l.id) as { file: string } | undefined;
	return { ...l, photo: p?.file ?? null };
}

// One UPDATE decides it, so a double tap or two people with the same link can't both win.
// The room counts as new from the moment it goes live.
export async function claim(user: User, token: string): Promise<string | null> {
	const l = await claimable(token);
	if (!l) return null;
	const upd = await run(
		`UPDATE listings SET user_id = ?, status = 'active', claim_hash = NULL, claim_expires = NULL,
		 created_at = datetime('now'), updated_at = datetime('now')
		 WHERE id = ? AND claim_hash = ? AND claim_expires > datetime('now') AND status = 'hidden'`,
		user.id,
		l.id,
		sha256(token)
	);
	return upd.changes ? l.id : null;
}

export async function pendingClaims(): Promise<Pending[]> {
	return await all(
		`SELECT id, kind, district, rent_share, created_at, claim_expires, claim_expires <= datetime('now') AS expired
		 FROM listings WHERE status = 'hidden' AND claim_hash IS NOT NULL ORDER BY created_at DESC`
	) as Pending[];
}
