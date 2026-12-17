// How many student groups the team shares new listings in (the active rows of /ops > Groups).
// Public pages only promise "we share it in N groups" when N is real and above 0.
import { one } from './db.ts';

export async function groupCount(): Promise<number> {
	return Number(((await one('SELECT COUNT(*) AS n FROM share_targets WHERE active = 1')) as { n: number }).n);
}
