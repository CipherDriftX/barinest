import type { RequestHandler } from './$types';
import { json } from '@sveltejs/kit';
import { pulse } from '#lib/server/chat.ts';

// The open chat page asks this every few seconds and loads again only when the stamp changed.
export const GET: RequestHandler = async ({ locals, params }) => {
	const stamp = locals.user ? await pulse(locals.user, params.id) : null;
	return json({ stamp }, { status: stamp ? 200 : 404, headers: { 'Cache-Control': 'no-store' } });
};
