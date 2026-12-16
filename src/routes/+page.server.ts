import type { PageServerLoad } from './$types';
import { liveCounts } from '#lib/server/listings.ts';

// The proof line shows only live numbers, and only once they're worth showing (P1).
export const load: PageServerLoad = async () => {
	const { rooms_week } = await liveCounts();
	return { proof: rooms_week >= 5 ? rooms_week : null };
};
