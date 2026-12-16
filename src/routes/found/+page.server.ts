import type { PageServerLoad } from './$types';
import { redirect } from '@sveltejs/kit';

// The closing step lives on Your room ("Mark as filled") and the match page ("We moved in").
export const load: PageServerLoad = () => redirect(308, '/requests');
