import type { RequestHandler } from './$types';
import { error } from '@sveltejs/kit';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { docFile } from '#lib/server/ops.ts';
import { uploadsDir } from '#lib/server/photos.ts';

// Student documents are shown only to operators, never cached, and deleted after review.
export const GET: RequestHandler = async ({ params, locals }) => {
	if (!locals.isOperator) error(403, 'ops');
	const file = await docFile(params.id);
	if (!file) error(404);
	const body = await readFile(join(uploadsDir(), 'docs', `${file}.webp`));
	return new Response(body, { headers: { 'Content-Type': 'image/webp', 'Cache-Control': 'no-store' } });
};
