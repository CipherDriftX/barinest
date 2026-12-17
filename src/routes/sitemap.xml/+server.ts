import type { RequestHandler } from './$types';
import { all } from '#lib/server/db.ts';

// So a student who searches "room Kadıköy ikamet" can land on a real listing. Only active,
// public listings; rooms waiting for their owner are hidden, so they are not listed.
export const GET: RequestHandler = async ({ url }) => {
	const rows = (await all("SELECT id, COALESCE(updated_at, created_at) AS t FROM listings WHERE status = 'active' ORDER BY created_at DESC LIMIT 5000")) as { id: string; t: string }[];
	const pages = ['/', '/?kind=team', '/ikamet', '/safety', '/privacy'].map((p) => `<url><loc>${url.origin}${p.replace('&', '&amp;')}</loc></url>`);
	const rooms = rows.map((r) => `<url><loc>${url.origin}/r/${r.id}</loc><lastmod>${r.t.slice(0, 10)}</lastmod></url>`);
	return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${[...pages, ...rooms].join('')}</urlset>\n`, {
		headers: { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'public, max-age=3600' }
	});
};
