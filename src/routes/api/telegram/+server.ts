import type { RequestHandler } from './$types';
import { error, json } from '@sveltejs/kit';
import { handleUpdate, tgReady } from '#lib/server/telegram.ts';

// Telegram's webhook. Telegram sends the secret we set in setWebhook; anything else is refused.
export const POST: RequestHandler = async ({ request }) => {
	const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
	if (!tgReady() || !secret || request.headers.get('x-telegram-bot-api-secret-token') !== secret) error(401);
	try {
		await handleUpdate(await request.json());
	} catch (e) {
		console.error('telegram update', e);
	}
	return json({ ok: true });
};
