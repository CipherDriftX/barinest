import type { PageServerLoad } from './$types';
import { OUTBOX_DAYS } from '#lib/server/housekeep.ts';

// Who answers for the data (KVKK "veri sorumlusu") and where to write. Both come from the
// environment, so the page never shows a made-up name or address.
export const load: PageServerLoad = () => ({
	controller: process.env.DATA_CONTROLLER?.trim() || null,
	contact: process.env.CONTACT_EMAIL?.trim() || null,
	outboxDays: OUTBOX_DAYS
});
