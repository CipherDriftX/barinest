import type { PageServerLoad } from './$types';
import { redirect } from '@sveltejs/kit';

// Home is the list of rooms now (docs/redesign.md); old /find links keep working.
export const load: PageServerLoad = ({ url }) => redirect(308, '/' + url.search);
