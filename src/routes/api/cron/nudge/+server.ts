import type { RequestHandler } from './$types';
import { error, json } from '@sveltejs/kit';
import { nudgeHosts } from '#lib/server/alerts.ts';
import { housekeep } from '#lib/server/housekeep.ts';

// Vercel Cron calls this once a day with `Authorization: Bearer $CRON_SECRET` (see vercel.json).
export const GET: RequestHandler = async ({ request, url }) => {
	const secret = process.env.CRON_SECRET;
	if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) error(401);
	const nudged = await nudgeHosts(process.env.ORIGIN ?? url.origin);
	await housekeep();
	return json({ nudged });
};
