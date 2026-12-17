import type { Actions, PageServerLoad } from './$types';
import { error, redirect } from '@sveltejs/kit';
import { matchFor, block } from '#lib/server/requests.ts';
import { translator } from '#lib/i18n/index.ts';
import { movedIn } from '#lib/server/found.ts';
import { one } from '#lib/server/db.ts';
import { hasPhone } from '#lib/server/auth.ts';

export const load: PageServerLoad = async ({ params, locals }) => {
	const me = locals.user;
	if (!me) redirect(303, `/login?next=/match/${params.id}`);
	const m = await matchFor(me, params.id);
	if (!m) error(404, 'match');
	const t = translator(locals.lang);
	const text = t(m.iAmHost ? 'match.wa_text_host' : 'match.wa_text_seeker', { name: m.other.first_name, me: me.first_name, district: m.listing.district });
	const { phone, email } = m.other;
	// WhatsApp when they have a phone, otherwise the email from their Google account.
	const wa = hasPhone(phone) ? `https://wa.me/${phone.replace('+', '')}?text=${encodeURIComponent(text)}` : null;
	const mail = !wa && email ? { address: email, href: `mailto:${encodeURIComponent(email).replace('%40', '@')}?subject=${encodeURIComponent('BARINEST: ' + t('listing.room_in', { district: m.listing.district }))}&body=${encodeURIComponent(text)}` } : null;
	return {
		id: params.id,
		me: me.first_name,
		other: { first_name: m.other.first_name, university: m.other.university },
		wa,
		mail,
		kind: m.listing.kind,
		ikamet: m.listing.ikamet,
		iAmHost: m.iAmHost,
		listingId: m.listing.id,
		address: m.listing.exact_address ? [m.listing.exact_address, m.listing.neighborhood, m.listing.district].filter(Boolean).join(', ') : null,
		movedIn: Boolean(await one('SELECT 1 FROM found_events WHERE user_id = ? AND request_id = ?', me.id, params.id))
	};
};

export const actions: Actions = {
	moved: async ({ params, locals }) => {
		const me = locals.user;
		if (!me) redirect(303, '/login');
		await movedIn(me.id, params.id);
		return { moved: true };
	},
	block: async ({ params, locals }) => {
		const me = locals.user;
		if (!me) redirect(303, '/login');
		const m = await matchFor(me, params.id);
		if (m) await block(me, m.iAmHost ? m.request.from_user : m.listing.user_id);
		redirect(303, '/requests');
	}
};
