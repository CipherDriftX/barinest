import type { Actions } from './$types';
import { redirect } from '@sveltejs/kit';
import { endSession } from '#lib/server/auth.ts';

export const actions: Actions = {
	default: async ({ cookies }) => {
		await endSession(cookies.get('s'));
		cookies.delete('s', { path: '/' });
		redirect(303, '/');
	}
};
