import type { Actions, PageServerLoad } from './$types';
import { error } from '@sveltejs/kit';
import * as ops from '#lib/server/ops.ts';
import { devDelivery } from '#lib/server/notify.ts';
import { pendingClaims, renewLink } from '#lib/server/claims.ts';

function guard(locals: App.Locals) {
	if (!locals.user || !locals.isOperator) error(403, 'ops');
	return locals.user;
}

export const load: PageServerLoad = async ({ locals, url }) => {
	guard(locals);
	const tab = url.searchParams.get('tab') ?? 'queue';
	return {
		tab,
		targets: await ops.targets(),
		queue: tab === 'queue' ? await ops.queue(url.origin) : [],
		docs: tab === 'verify' ? await ops.pendingDocs() : [],
		video: tab === 'verify' ? await ops.videoQueue() : [],
		reports: tab === 'reports' ? await ops.openReports() : [],
		claims: tab === 'claims' ? await pendingClaims() : [],
		numbers: tab === 'numbers' ? await ops.numbers() : null,
		outbox: tab === 'outbox' && devDelivery() ? await ops.outbox() : [],
		dev: devDelivery()
	};
};

export const actions: Actions = {
	// A fresh claim link for a room waiting for its owner; the old link stops working.
	renew: async ({ locals, request, url }) => {
		guard(locals);
		const id = String((await request.formData()).get('listing'));
		const token = await renewLink(id);
		return token ? { renewed: { id, url: `${url.origin}/claim/${token}` } } : { renewed: null };
	},
	posted: async ({ locals, request }) => {
		const u = guard(locals);
		const f = await request.formData();
		await ops.markPosted(String(f.get('listing')), Number(f.get('target')), u.id);
	},
	target: async ({ locals, request }) => {
		guard(locals);
		const f = await request.formData();
		const name = String(f.get('name') ?? '').trim();
		if (name) await ops.addTarget(name, String(f.get('kind')), String(f.get('lang')));
	},
	doc: async ({ locals, request }) => {
		const u = guard(locals);
		const f = await request.formData();
		await ops.reviewDoc(String(f.get('id')), f.get('decision') === 'approve', String(f.get('check') ?? ''), f.get('gender_checked') === '1', u.id);
	},
	video: async ({ locals, request }) => {
		guard(locals);
		await ops.markVideo(String((await request.formData()).get('id')));
	},
	report: async ({ locals, request }) => {
		const u = guard(locals);
		const f = await request.formData();
		const a = String(f.get('action'));
		if (a === 'warned' || a === 'hidden' || a === 'banned' || a === 'dismissed') await ops.actOnReport(String(f.get('id')), a, u.id);
	}
};
