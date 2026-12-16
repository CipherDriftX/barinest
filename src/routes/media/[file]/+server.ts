import type { RequestHandler } from './$types';
import { error } from '@sveltejs/kit';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { uploadsDir } from '#lib/server/photos.ts';

const TYPES: Record<string, string> = { webp: 'image/webp', jpg: 'image/jpeg' };

export const GET: RequestHandler = async ({ params }) => {
	const m = params.file.match(/^([a-z0-9]{12}(?:-s|-og)?)\.(webp|jpg)$/);
	if (!m) error(404);
	try {
		const body = await readFile(join(uploadsDir(), params.file));
		return new Response(body, {
			headers: { 'Content-Type': TYPES[m[2]], 'Cache-Control': 'public, max-age=31536000, immutable' }
		});
	} catch {
		error(404);
	}
};
