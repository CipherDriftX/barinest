import type { RequestHandler } from './$types';
import { error, json } from '@sveltejs/kit';
import { tgApi, tgReady } from '#lib/server/telegram.ts';

// One-time: point the bot's webhook at this deployment. Call with `Authorization: Bearer $CRON_SECRET`.
export const GET: RequestHandler = async ({ request, url }) => {
	const cron = process.env.CRON_SECRET;
	if (!cron || request.headers.get('authorization') !== `Bearer ${cron}`) error(401);
	if (!tgReady() || !process.env.TELEGRAM_WEBHOOK_SECRET) error(400, 'TELEGRAM_BOT_TOKEN and TELEGRAM_WEBHOOK_SECRET must be set');
	const r = await tgApi('setWebhook', { url: `${process.env.ORIGIN ?? url.origin}/api/telegram`, secret_token: process.env.TELEGRAM_WEBHOOK_SECRET, allowed_updates: ['message'] });
	return json(r);
};
