import type { Actions, PageServerLoad } from './$types';
import { fail, redirect } from '@sveltejs/kit';
import { createListing, getListing } from '#lib/server/listings.ts';
import { alertNewListing } from '#lib/server/alerts.ts';
import { preparePhotos, attachPhotos } from '#lib/server/photos.ts';
import { refreshPlaces } from '#lib/server/maps.ts';
import { readPost } from '#lib/server/post.ts';
import { DISTRICTS, UNIVERSITIES } from '#lib/server/areas.ts';

export const load: PageServerLoad = async ({ locals, url }) => {
	if (!locals.user) redirect(303, `/login?next=${encodeURIComponent(url.pathname + url.search)}`);
	return {
		districts: DISTRICTS.map((d) => ({ name: d.name, closed: Boolean(d.closed) })),
		universities: UNIVERSITIES.map((u) => u.name)
	};
};

export const actions: Actions = {
	default: async ({ locals, request, url }) => {
		const me = locals.user;
		if (!me) redirect(303, '/login?next=/post');
		const r = readPost(await request.formData(), { requirePhotos: true });
		if (!r.ok) return fail(400, { errors: r.errors, closedWarn: r.closedWarn, values: r.values });
		let prepared;
		try {
			prepared = await preparePhotos(r.photos);
		} catch {
			return fail(400, { errors: { photos: 'post.err_photo_file' }, closedWarn: false, values: r.values });
		}
		const id = await createListing(me, r.value);
		await attachPhotos(id, prepared);
		await refreshPlaces(id);
		await alertNewListing((await getListing(id))!, url.origin);
		redirect(303, `/p/${id}?new=1`);
	}
};
