import type { PageServerLoad } from './$types';
import { DISTRICTS, isDistrict, isClosed } from '#lib/server/areas.ts';

export const load: PageServerLoad = async ({ url }) => {
	const d = url.searchParams.get('d') ?? '';
	return { districts: DISTRICTS.map((x) => x.name), checked: isDistrict(d) ? { d, closed: isClosed(d) } : null };
};
