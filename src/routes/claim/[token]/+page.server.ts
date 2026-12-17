import type { Actions, PageServerLoad } from './$types';
import { fail, redirect } from '@sveltejs/kit';
import { claim, claimable, CLAIM_DAYS } from '#lib/server/claims.ts';
import { getListing } from '#lib/server/listings.ts';
import { refreshPlaces } from '#lib/server/maps.ts';
import { alertNewListing } from '#lib/server/alerts.ts';

// The owner of a room the team posted opens this link, signs in, and the room becomes theirs.
export const load: PageServerLoad = async ({ params, locals, url }) => {
	const room = await claimable(params.token);
	return { room, signedIn: Boolean(locals.user), login: `/login?next=${encodeURIComponent(url.pathname)}`, days: CLAIM_DAYS };
};

export const actions: Actions = {
	default: async ({ params, locals, url }) => {
		if (!locals.user) redirect(303, `/login?next=${encodeURIComponent(url.pathname)}`);
		const id = await claim(locals.user, params.token);
		if (!id) return fail(410, { gone: true });
		// What a normal post does at once happens now, when the room goes live.
		await refreshPlaces(id);
		await alertNewListing((await getListing(id))!, url.origin);
		redirect(303, `/p/${id}?new=1`);
	}
};
