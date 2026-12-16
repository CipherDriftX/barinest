import type { PageServerLoad } from './$types';
import { search, toPublicAll } from '#lib/server/listings.ts';
import { filtersFromQuery, queryFromFilters } from '#lib/server/alerts.ts';
import { DISTRICTS } from '#lib/server/areas.ts';
import { one } from '#lib/server/db.ts';

// Home is the list of rooms (docs/redesign.md 7.1). Filters live in the query string, so a
// filtered list is a link anyone can share.
export const load: PageServerLoad = async ({ url, locals }) => {
	const f = filtersFromQuery(url.searchParams);
	f.kind = 'room';
	delete f.university;
	delete f.move_by;
	const { fits, near } = await search(f, locals.user);
	const total = ((await one("SELECT COUNT(*) AS n FROM listings WHERE status = 'active' AND kind = 'room'")) as { n: number }).n;
	const shown = fits.slice(0, 60);
	return {
		filters: f,
		active: [f.district, f.budget, f.women_only, f.ikamet_ready].filter(Boolean).length,
		query: queryFromFilters({ ...f, kind: undefined }),
		fits: await toPublicAll(shown),
		near: fits.length ? [] : (await toPublicAll(near.map((n) => n.listing))).map((p, i) => ({ ...p, misses: near[i].misses })),
		total,
		districts: DISTRICTS.map((d) => d.name)
	};
};
