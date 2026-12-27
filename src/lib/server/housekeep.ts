// Data we stop keeping (the /privacy page promises these numbers). Runs with the daily cron.
import { batch } from './db.ts';

export const OUTBOX_DAYS = 90;

export async function housekeep(now = new Date()): Promise<void> {
	const iso = (ms: number) => new Date(now.getTime() - ms).toISOString();
	await batch([
		// A copy of each message we sent, kept only to check delivery.
		[`DELETE FROM outbox WHERE created_at < datetime(?, '-${OUTBOX_DAYS} days')`, now.toISOString()],
		// The copy of a chat somebody reported, once the report is closed.
		[`UPDATE reports SET chat = NULL WHERE chat IS NOT NULL AND status != 'open' AND acted_at < datetime(?, '-${OUTBOX_DAYS} days')`, now.toISOString()],
		// Sign-in codes and sessions that can no longer be used.
		['DELETE FROM otp WHERE expires_at < ?', iso(86_400_000)],
		['DELETE FROM sessions WHERE expires_at < ?', iso(0)]
	]);
}
