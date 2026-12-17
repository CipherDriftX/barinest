import type { Actions, PageServerLoad } from './$types';
import { fail, redirect } from '@sveltejs/kit';
import { createListing, getListing } from '#lib/server/listings.ts';
import { alertNewListing } from '#lib/server/alerts.ts';
import { preparePhotos, attachPhotos } from '#lib/server/photos.ts';
import { refreshPlaces } from '#lib/server/maps.ts';
import { readPost } from '#lib/server/post.ts';
import { DISTRICTS, UNIVERSITIES } from '#lib/server/areas.ts';
import { holdForOwner, CLAIM_DAYS } from '#lib/server/claims.ts';
import { groupCount } from '#lib/server/groups.ts';

const forOwner = (locals: App.Locals, url: URL) => locals.isOperator && url.searchParams.get('for') === 'owner';

export const load: PageServerLoad = async ({ locals, url }) => {
	if (!locals.user) redirect(303, `/login?next=${encodeURIComponent(url.pathname + url.search)}`);
	return {
		// The team posts a room for its owner from /post?for=owner (claims.ts).
		forOwner: forOwner(locals, url),
		// A team-up (/post?kind=team) is a group of students looking for a whole flat: no photos, no ikamet.
		// The claim flow is written for rooms, so a room is what the team posts for an owner.
		kind: url.searchParams.get('kind') === 'team' && !forOwner(locals, url) ? ('team' as const) : ('room' as const),
		claimDays: CLAIM_DAYS,
		districts: DISTRICTS.map((d) => ({ name: d.name, closed: Boolean(d.closed) })),
		universities: UNIVERSITIES.map((u) => u.name),
		groups: await groupCount()
	};
};

export const actions: Actions = {
	default: async ({ locals, request, url }) => {
		const me = locals.user;
		if (!me) redirect(303, '/login?next=/post');
		const fd = await request.formData();
		if (forOwner(locals, url)) fd.set('kind', 'room');
		const r = readPost(fd, { requirePhotos: true });
		if (!r.ok) return fail(400, { errors: r.errors, closedWarn: r.closedWarn, values: r.values });
		let prepared;
		try {
			prepared = await preparePhotos(r.photos);
		} catch {
			return fail(400, { errors: { photos: 'post.err_photo_file' }, closedWarn: false, values: r.values });
		}
		const id = await createListing(me, r.value);
		await attachPhotos(id, prepared);
		if (forOwner(locals, url)) {
			// Hidden until its owner claims it; walking times and alerts wait for that moment.
			const token = await holdForOwner(id);
			return { claim: { id, url: `${url.origin}/claim/${token}` } };
		}
		await refreshPlaces(id);
		await alertNewListing((await getListing(id))!, url.origin);
		redirect(303, `/p/${id}?new=1`);
	}
};
