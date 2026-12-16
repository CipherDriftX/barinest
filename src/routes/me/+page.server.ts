import type { Actions, PageServerLoad } from './$types';
import { fail, redirect } from '@sveltejs/kit';
import { db } from '#lib/server/db.ts';
import { FACTS, PROMPTS, type FactKey, type Facts } from '#lib/server/listings.ts';
import { UNIVERSITIES } from '#lib/server/areas.ts';
import { processPhoto, validPhoto, uploadsDir, deleteFile } from '#lib/server/photos.ts';
import { longId } from '#lib/server/ids.ts';
import { endSession } from '#lib/server/auth.ts';
import { renameSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

export const load: PageServerLoad = async ({ locals }) => {
	const me = locals.user;
	if (!me) redirect(303, '/login?next=/me');
	const profile = (db().prepare('SELECT * FROM profiles WHERE user_id = ?').get(me.id) as
		| { budget_max: number | null; move_in: string | null; ikamet_need: string | null; women_only_pref: number; facts: string }
		| undefined) ?? null;
	const listings = db()
		.prepare("SELECT id, kind, district, rent_share, status FROM listings WHERE user_id = ? AND status != 'removed' ORDER BY created_at DESC")
		.all(me.id) as { id: string; kind: 'room' | 'team'; district: string; rent_share: number; status: string }[];
	const doc = db().prepare("SELECT status FROM student_docs WHERE user_id = ? ORDER BY created_at DESC LIMIT 1").get(me.id) as { status: string } | undefined;
	return {
		user: {
			first_name: me.first_name,
			university: me.university,
			photo: me.photo,
			prompts: JSON.parse(me.prompts) as { prompt: string; answer: string }[],
			phone_verified_at: me.phone_verified_at,
			student_verified_at: me.student_verified_at,
			student_check: me.student_check
		},
		profile: profile ? { ...profile, facts: JSON.parse(String(profile.facts)) as Facts } : null,
		listings,
		docPending: doc?.status === 'pending',
		universities: UNIVERSITIES.map((u) => u.name),
		prompts: PROMPTS,
		facts: FACTS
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
		const prompts: { prompt: string; answer: string }[] = [];
		for (const i of [0, 1]) {
			const p = str(f, `prompt_${i}`);
			const a = str(f, `answer_${i}`).slice(0, 140);
			if ((PROMPTS as readonly string[]).includes(p) && a) prompts.push({ prompt: p, answer: a });
		}
		let photo = me.photo;
		const file = f.get('photo');
		if (file instanceof File && file.size > 0) {
			if (!validPhoto(file)) return fail(400, { error: 'photo' });
			try {
				photo = (await processPhoto(Buffer.from(await file.arrayBuffer()))).base;
				if (me.photo) {
					deleteFile(`${me.photo}.webp`);
					deleteFile(`${me.photo}-s.webp`);
				}
			} catch {
				return fail(400, { error: 'photo' });
			}
		}
		db().prepare('UPDATE users SET university = ?, prompts = ?, photo = ? WHERE id = ?').run(university, JSON.stringify(prompts), photo, me.id);
		const facts: Facts = {};
		for (const k of Object.keys(FACTS) as FactKey[]) {
			const v = str(f, `fact_${k}`);
			if ((FACTS[k] as readonly string[]).includes(v)) facts[k] = v;
		}
		const budget = Number(str(f, 'budget_max').replace(/\D/g, '')) || null;
		const moveIn = /^\d{4}-\d{2}-\d{2}$/.test(str(f, 'move_in')) ? str(f, 'move_in') : null;
		const need = ['yes', 'no', 'unsure'].includes(str(f, 'ikamet_need')) ? str(f, 'ikamet_need') : null;
		db().prepare(
			`INSERT INTO profiles (user_id, budget_max, university, move_in, ikamet_need, women_only_pref, facts, updated_at)
			 VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'))
			 ON CONFLICT(user_id) DO UPDATE SET budget_max=excluded.budget_max, university=excluded.university, move_in=excluded.move_in,
			 ikamet_need=excluded.ikamet_need, women_only_pref=excluded.women_only_pref, facts=excluded.facts, updated_at=excluded.updated_at`
		).run(me.id, budget, university, moveIn, need, str(f, 'women_only_pref') === '1' && me.gender === 'f' ? 1 : 0, JSON.stringify(facts));
		return { saved: true };
	},
	verify: async ({ locals, request }) => {
		const me = locals.user;
		if (!me) redirect(303, '/login?next=/me');
		const file = (await request.formData()).get('doc');
		if (!(file instanceof File) || !validPhoto(file)) return fail(400, { error: 'doc' });
		try {
			const { base } = await processPhoto(Buffer.from(await file.arrayBuffer()));
			// Documents never sit in the public media folder: move them into docs/, served only to operators.
			const docs = join(uploadsDir(), 'docs');
			mkdirSync(docs, { recursive: true });
			renameSync(join(uploadsDir(), `${base}.webp`), join(docs, `${base}.webp`));
			deleteFile(`${base}-s.webp`);
			db().prepare('INSERT INTO student_docs (id, user_id, file, university) VALUES (?, ?, ?, ?)').run(longId(), me.id, base, me.university);
		} catch {
			return fail(400, { error: 'doc' });
		}
		return { docSent: true };
	},
	delete: async ({ locals, request, cookies }) => {
		const me = locals.user;
		if (!me) redirect(303, '/login?next=/me');
		if (str(await request.formData(), 'confirm') !== 'DELETE') return fail(400, { error: 'confirm' });
		const photos = db().prepare('SELECT p.file FROM photos p JOIN listings l ON l.id = p.listing_id WHERE l.user_id = ?').all(me.id) as { file: string }[];
		for (const p of photos) for (const suffix of ['.webp', '-s.webp', '-og.jpg']) deleteFile(p.file + suffix);
		if (me.photo) for (const suffix of ['.webp', '-s.webp']) deleteFile(me.photo + suffix);
		const docs = db().prepare('SELECT file FROM student_docs WHERE user_id = ?').all(me.id) as { file: string | null }[];
		for (const d of docs) if (d.file) deleteFile(`docs/${d.file}.webp`);
		db().prepare('DELETE FROM users WHERE id = ?').run(me.id);
		endSession(cookies.get('s'));
		cookies.delete('s', { path: '/' });
		redirect(303, '/');
	}
};
