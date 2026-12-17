import type { PageServerLoad } from './$types';
import { search, toPublicAll } from '#lib/server/listings.ts';
import { filtersFromQuery, queryFromFilters } from '#lib/server/alerts.ts';
import { DISTRICTS } from '#lib/server/areas.ts';
import { EXAMPLES } from '#lib/examples.ts';
import { exampleNear } from '#lib/server/maps.ts';
import { one, all } from '#lib/server/db.ts';
import { devDelivery, providerReady } from '#lib/server/notify.ts';

// Home is the list of rooms (docs/redesign.md 7.1). Filters live in the query string, so a
// filtered list is a link anyone can share.
export const load: PageServerLoad = async ({ url, locals }) => {
	const f = filtersFromQuery(url.searchParams);
	f.kind = 'room';
	delete f.university;
	delete f.move_by;
	const { fits, near } = await search(f, locals.user);
	// Real counts for the summary line (D8: no invented numbers).
	const sum = (await one(
		"SELECT COUNT(*) AS n, COALESCE(SUM(ikamet IN ('lease','taahhut')), 0) AS ik, COALESCE(SUM(women_only), 0) AS w FROM listings WHERE status = 'active' AND kind = 'room'"
	)) as { n: number; ik: number; w: number };
	const total = Number(sum.n);
	const shown = fits.slice(0, 60);
	// Open requests per room, so a seeker sees how wanted a room is (only when 1 or more).
	const ids = shown.map((l) => l.id);
	const reqRows = ids.length
		? ((await all(
				`SELECT listing_id, COUNT(*) AS n FROM requests WHERE listing_id IN (${ids.map(() => '?').join(',')}) AND status IN ('sent','seen','accepted') GROUP BY listing_id`,
				...ids
			)) as { listing_id: string; n: number }[])
		: [];
	const reqs = new Map(reqRows.map((r) => [r.listing_id, Number(r.n)]));
	return {
		filters: f,
		active: [f.district, f.budget, f.women_only, f.ikamet_ready].filter(Boolean).length,
		query: queryFromFilters({ ...f, kind: undefined }),
		fits: (await toPublicAll(shown)).map((p) => ({ ...p, requests: reqs.get(p.id) ?? 0 })),
		near: fits.length ? [] : (await toPublicAll(near.map((n) => n.listing))).map((p, i) => ({ ...p, misses: near[i].misses })),
		total,
		summary: { ikamet: Number(sum.ik), women: Number(sum.w) },
		// Email alerts for this search, only when an email can really be sent.
		alerts: providerReady('email') || devDelivery(),
		districts: DISTRICTS.map((d) => d.name),
		// Only while there are no rooms: the labelled examples, with real Google walking times when a key is set.
		examples: total === 0 ? await Promise.all(EXAMPLES.map(async (e) => ({ ...e, near: await exampleNear(`${e.neighborhood}, ${e.district}, İstanbul`, e.university) }))) : []
	};
};
