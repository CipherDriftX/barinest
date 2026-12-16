import type { RequestHandler } from './$types';
import { error } from '@sveltejs/kit';
import { getMedia } from '#lib/server/photos.ts';

// Names are random and never reused, so a photo can be cached forever, by the browser and by the
// host's CDN (which then serves repeat views without running this function).
export const GET: RequestHandler = async ({ params }) => {
	if (!/^[a-z0-9]{12}(?:-s|-og)?\.(?:webp|jpg)$/.test(params.file)) error(404);
	const m = await getMedia(params.file);
	if (!m) error(404);
	return new Response(m.data as BodyInit, {
		headers: {
			'Content-Type': m.type,
			'Cache-Control': 'public, max-age=31536000, immutable',
			'CDN-Cache-Control': 'public, max-age=31536000, immutable'
		}
	});
};
