import type { Actions, PageServerLoad } from './$types';
import { fail, redirect } from '@sveltejs/kit';
import { one, all, run } from '#lib/server/db.ts';
import { UNIVERSITIES } from '#lib/server/areas.ts';
import { processPhoto, processDoc, validPhoto, deleteMedia, photoNames } from '#lib/server/photos.ts';
import { longId } from '#lib/server/ids.ts';
import { devDelivery, providerReady } from '#lib/server/notify.ts';
import { endSession, deleteAccount, hasPhone } from '#lib/server/auth.ts';

export const load: PageServerLoad = async ({ locals }) => {
	const me = locals.user;
	if (!me) redirect(303, '/login?next=/me');
	const listings = await all("SELECT id, kind, district, rent_share, status FROM listings WHERE user_id = ? AND status != 'removed' AND claim_hash IS NULL ORDER BY created_at DESC", me.id) as { id: string; kind: 'room' | 'team'; district: string; rent_share: number; status: string }[];
	const doc = await one("SELECT status FROM student_docs WHERE user_id = ? ORDER BY created_at DESC LIMIT 1", me.id) as { status: string } | undefined;
	return {
		alerts: Boolean(me.email) && (providerReady('email') || devDelivery()),
		user: {
			first_name: me.first_name,
			university: me.university,
			photo: me.photo,
			phone_verified: hasPhone(me.phone),
			google: Boolean(me.google_sub),
			student_verified_at: me.student_verified_at,
			student_check: me.student_check
		},
		listings,
		docPending: doc?.status === 'pending',
		universities: UNIVERSITIES.map((u) => u.name)
	};
};

const str = (f: FormData, k: string) => String(f.get(k) ?? '').trim();

export const actions: Actions = {
	profile: async ({ locals, request }) => {
		const me = locals.user;
		if (!me) redirect(303, '/login?next=/me');
		const f = await request.formData();
		const uni = str(f, 'university');
		const university = UNIVERSITIES.some((u) => u.name === uni) ? uni : null;
		let photo = me.photo;
		const file = f.get('photo');
		if (file instanceof File && file.size > 0) {
			if (!validPhoto(file)) return fail(400, { error: 'photo' });
			try {
				photo = (await processPhoto(Buffer.from(await file.arrayBuffer()))).base;
				if (me.photo) await deleteMedia(...photoNames(me.photo));
			} catch {
				return fail(400, { error: 'photo' });
			}
		}
		await run('UPDATE users SET university = ?, photo = ? WHERE id = ?', university, photo, me.id);
		return { saved: true };
	},
	verify: async ({ locals, request }) => {
		const me = locals.user;
		if (!me) redirect(303, '/login?next=/me');
		const file = (await request.formData()).get('doc');
		if (!(file instanceof File) || !validPhoto(file)) return fail(400, { error: 'doc' });
		try {
			// Documents are stored under docs/, which /media never serves: only operators see them.
			const base = await processDoc(Buffer.from(await file.arrayBuffer()));
			await run('INSERT INTO student_docs (id, user_id, file, university) VALUES (?, ?, ?, ?)', longId(), me.id, base, me.university);
		} catch {
			return fail(400, { error: 'doc' });
		}
		return { docSent: true };
	},
	delete: async ({ locals, request, cookies }) => {
		const me = locals.user;
		if (!me) redirect(303, '/login?next=/me');
		if (str(await request.formData(), 'confirm') !== 'DELETE') return fail(400, { error: 'confirm' });
		await deleteAccount(me.id);
		await endSession(cookies.get('s'));
		cookies.delete('s', { path: '/' });
		redirect(303, '/');
	}
};
