import type { RequestHandler } from './$types';
import { error } from '@sveltejs/kit';
import { docFile } from '#lib/server/ops.ts';
import { getMedia } from '#lib/server/photos.ts';

// Student documents are shown only to operators, never cached, and deleted after review.
export const GET: RequestHandler = async ({ params, locals }) => {
	if (!locals.isOperator) error(403, 'ops');
	const file = await docFile(params.id);
	const m = file ? await getMedia(`docs/${file}.webp`) : null;
	if (!m) error(404);
	return new Response(m.data as BodyInit, { headers: { 'Content-Type': m.type, 'Cache-Control': 'private, no-store' } });
};
