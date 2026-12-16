import type { PageServerLoad } from './$types';
import { redirect } from '@sveltejs/kit';

// Saved-search alerts are cut from the screens until a sender exists (PLAN.md, Later).
export const load: PageServerLoad = () => redirect(308, '/');
