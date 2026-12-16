import type { Actions, PageServerLoad } from './$types';
import { error } from '@sveltejs/kit';
import * as ops from '#lib/server/ops.ts';
import { devDelivery } from '#lib/server/notify.ts';

function guard(locals: App.Locals) {
	if (!locals.user || !locals.isOperator) error(403, 'ops');
	return locals.user;
}

export const load: PageServerLoad = async ({ locals, url }) => {
	guard(locals);
	const tab = url.searchParams.get('tab') ?? 'queue';
	return {
		tab,
		targets: ops.targets(),
		queue: tab === 'queue' ? ops.queue(url.origin) : [],
		docs: tab === 'verify' ? ops.pendingDocs() : [],
		video: tab === 'verify' ? ops.videoQueue() : [],
		reports: tab === 'reports' ? ops.openReports() : [],
		numbers: tab === 'numbers' ? ops.numbers() : null,
		outbox: tab === 'outbox' && devDelivery() ? ops.outbox() : [],
		dev: devDelivery()
	};
};

export const actions: Actions = {
	posted: async ({ locals, request }) => {
		const u = guard(locals);
		const f = await request.formData();
		ops.markPosted(String(f.get('listing')), Number(f.get('target')), u.id);
	},
	target: async ({ locals, request }) => {
		guard(locals);
		const f = await request.formData();
		const name = String(f.get('name') ?? '').trim();
		if (name) ops.addTarget(name, String(f.get('kind')), String(f.get('lang')));
	},
	doc: async ({ locals, request }) => {
		const u = guard(locals);
		const f = await request.formData();
		ops.reviewDoc(String(f.get('id')), f.get('decision') === 'approve', String(f.get('check') ?? ''), f.get('gender_checked') === '1', u.id);
	},
	video: async ({ locals, request }) => {
		guard(locals);
		ops.markVideo(String((await request.formData()).get('id')));
	},
	report: async ({ locals, request }) => {
		const u = guard(locals);
		const f = await request.formData();
		const a = String(f.get('action'));
		if (a === 'warned' || a === 'hidden' || a === 'banned' || a === 'dismissed') ops.actOnReport(String(f.get('id')), a, u.id);
	}
};
