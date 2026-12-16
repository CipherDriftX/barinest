import type { Actions, PageServerLoad } from './$types';
import { error, fail, redirect } from '@sveltejs/kit';
import { getListing } from '#lib/server/listings.ts';
import { preparePhotos, attachPhotos } from '#lib/server/photos.ts';
import { refreshPlaces } from '#lib/server/maps.ts';
import { readPost } from '#lib/server/post.ts';
import { DISTRICTS, UNIVERSITIES } from '#lib/server/areas.ts';
import { one, run } from '#lib/server/db.ts';
import type { Person, Facts } from '#lib/server/listings.ts';

async function own(id: string, user: App.Locals['user']) {
	const l = await getListing(id);
	if (!user) redirect(303, `/login?next=/p/${id}/edit`);
	if (!l || l.user_id !== user.id || l.status === 'removed') error(404, 'listing');
	return l;
}

export const load: PageServerLoad = async ({ params, locals }) => {
	const l = await own(params.id, locals.user);
	const values: Record<string, string> = {};
	for (const [k, v] of Object.entries(l)) if (v !== null && typeof v !== 'object') values[k] = String(v);
	values.women_only = String(l.women_only);
	values.verified_women_only = String(l.verified_women_only);
	(JSON.parse(l.people) as Person[]).forEach((p, i) => {
		values[`person_${i}_name`] = p.name;
		values[`person_${i}_university`] = p.university ?? '';
		values[`person_${i}_prompt`] = p.prompt ?? '';
		values[`person_${i}_answer`] = p.answer ?? '';
	});
	for (const [k, v] of Object.entries(JSON.parse(l.facts) as Facts)) values[`fact_${k}`] = v!;
	const photoCount = (await one('SELECT COUNT(*) AS n FROM photos WHERE listing_id = ?', l.id) as { n: number }).n;
	return {
		id: l.id,
		kind: l.kind,
		values,
		photoCount,
		districts: DISTRICTS.map((d) => ({ name: d.name, closed: Boolean(d.closed) })),
		universities: UNIVERSITIES.map((u) => u.name)
	};
};

export const actions: Actions = {
	default: async ({ params, locals, request }) => {
		const l = await own(params.id, locals.user);
		const r = readPost(await request.formData(), { requirePhotos: false });
		if (!r.ok) return fail(400, { errors: r.errors, closedWarn: r.closedWarn, values: r.values });
		const v = r.value;
		const have = (await one('SELECT COUNT(*) AS n FROM photos WHERE listing_id = ?', l.id) as { n: number }).n;
		let prepared: Awaited<ReturnType<typeof preparePhotos>> = [];
		if (r.photos.length) {
			if (have + r.photos.length > 8) return fail(400, { errors: { photos: 'post.err_photos_max' }, closedWarn: false, values: r.values });
			try {
				prepared = await preparePhotos(r.photos);
			} catch {
				return fail(400, { errors: { photos: 'post.err_photo_file' }, closedWarn: false, values: r.values });
			}
		}
		await run(`UPDATE listings SET district=?, neighborhood=?, exact_address=?, university=?, commute_min=?, rent_share=?, deposit=?,
			 bills_mode=?, bills_est=?, move_in=?, min_stay_months=?, ikamet=?, women_only=?, verified_women_only=?, team_size=?,
			 facts=?, people=?, note=?, updated_at=datetime('now') WHERE id=?`, v.district, v.neighborhood, v.exact_address, v.university, v.commute_min, v.rent_share, v.deposit, v.bills_mode, v.bills_est,
			v.move_in, v.min_stay_months, v.kind === 'room' ? v.ikamet : null, v.women_only, v.verified_women_only, v.team_size, v.facts, v.people, v.note, l.id);
		await attachPhotos(l.id, prepared, have);
		await refreshPlaces(l.id);
		redirect(303, `/p/${l.id}`);
	}
};
