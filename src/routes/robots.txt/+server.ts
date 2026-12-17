import type { RequestHandler } from './$types';

// Search engines may read the public pages; private and operator pages stay out.
export const GET: RequestHandler = ({ url }) =>
	new Response(
		['User-agent: *', 'Disallow: /me', 'Disallow: /requests', 'Disallow: /match', 'Disallow: /ops', 'Disallow: /claim', 'Disallow: /p/', 'Disallow: /api/', '', `Sitemap: ${url.origin}/sitemap.xml`, ''].join('\n'),
		{ headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, max-age=3600' } }
	);
