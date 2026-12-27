import type { PageServerLoad } from './$types';
import { redirect } from '@sveltejs/kit';

// The requests page became the messages page (2026-12-27).
export const load: PageServerLoad = () => redirect(308, '/messages');
