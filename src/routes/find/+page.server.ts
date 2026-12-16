import type { PageServerLoad } from './$types';
import { search, toPublicAll } from '#lib/server/listings.ts';
import { filtersFromQuery, queryFromFilters } from '#lib/server/alerts.ts';
import { fitFacts } from '#lib/server/text.ts';
import { DISTRICTS, UNIVERSITIES } from '#lib/server/areas.ts';
import { one } from '#lib/server/db.ts';

export const load: PageServerLoad = async ({ url, locals }) => {
	const me = locals.user;
	const profile = me
		? (await one('SELECT budget_max, university, move_in, women_only_pref, ikamet_need, facts FROM profiles WHERE user_id = ?', me.id) as
				| { budget_max: number | null; university: string | null; move_in: string | null; women_only_pref: number; ikamet_need: string | null; facts: string }
				| undefined)
		: undefined;
	const q = new URLSearchParams(url.searchParams);
	// First visit with a profile: start from what they told us.
	if (profile && ![...q.keys()].length) {
		if (profile.budget_max) q.set('budget', String(profile.budget_max));
		if (profile.university) q.set('near', 'u:' + profile.university);
		if (profile.women_only_pref) q.set('women', '1');
		if (profile.ikamet_need === 'yes') q.set('ikamet', '1');
	}
	const f = filtersFromQuery(q);
	if (!f.kind) f.kind = 'room';
	const { fits, near } = await search(f, me);
	const seeker = profile ? { budget_max: profile.budget_max, move_in: profile.move_in, facts: JSON.parse(profile.facts) } : null;
	const total = (await one("SELECT COUNT(*) AS n FROM listings WHERE status = 'active'") as { n: number }).n;
	return {
		filters: f,
		query: queryFromFilters(f),
		fits: (await toPublicAll(fits.slice(0, 60))).map((p, i) => ({ ...p, fit: seeker ? fitFacts(fits[i], seeker) : [] })),
		near: fits.length ? [] : (await toPublicAll(near.map((n) => n.listing))).map((p, i) => ({ ...p, misses: near[i].misses })),
		total,
		districts: DISTRICTS.map((d) => d.name),
		universities: UNIVERSITIES.map((u) => u.name),
		origin: url.origin
	};
};
