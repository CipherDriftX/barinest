import { one, all, run } from './db.ts';
import { shortId } from './ids.ts';
import { isDistrict, isClosed, UNIVERSITIES, universityDistrict } from './areas.ts';
import type { Near } from './maps.ts';
import { hasPhone, type User } from './auth.ts';

export const FACTS = {
	smoking: ['no', 'outside', 'yes'],
	guests: ['rarely', 'sometimes', 'often'],
	clean: ['relaxed', 'tidy', 'very'],
	quiet: ['22', '23', '00', 'late'],
	food: ['own', 'share']
} as const;
export type FactKey = keyof typeof FACTS;
export type Facts = Partial<Record<FactKey, string>>;
export const PROMPTS = ['strict_about', 'weeknight', 'kitchen', 'weekend', 'need_from_you'] as const;
export type Person = { name: string; university?: string; prompt?: string; answer?: string };

export type Listing = {
	id: string;
	kind: 'room' | 'team';
	user_id: string;
	status: 'active' | 'filled' | 'removed' | 'hidden';
	district: string;
	neighborhood: string | null;
	exact_address: string | null;
	university: string | null;
	commute_min: number | null;
	rent_share: number;
	deposit: number | null;
	bills_mode: 'included' | 'extra';
	bills_est: number | null;
	move_in: string;
	min_stay_months: number | null;
	ikamet: 'lease' | 'taahhut' | 'no' | null;
	women_only: number;
	verified_women_only: number;
	team_size: number | null;
	facts: string;
	people: string;
	note: string | null;
	video_checked_at: string | null;
	created_at: string;
	updated_at: string;
	filled_at: string | null;
};

// What anyone may see. No exact address, no phone, no user id (D5).
export type PublicListing = Omit<Listing, 'exact_address' | 'user_id' | 'facts' | 'people'> & {
	facts: Facts;
	people: Person[];
	photos: { file: string; w: number; h: number; label: string | null }[];
	host: { first_name: string; phone_verified: boolean; google: boolean; student_verified_at: string | null; student_check: string | null };
	closed_area: boolean;
	near: Near[];
};

export type ListingInput = Record<string, FormDataEntryValue | FormDataEntryValue[] | undefined>;
export type FieldErrors = Record<string, string>;

const int = (v: unknown): number | null => {
	if (v === undefined || v === null || v === '') return null;
	const n = Number(String(v).replace(/[.,\s]/g, ''));
	return Number.isFinite(n) ? Math.round(n) : NaN;
};
const str = (v: unknown): string => (typeof v === 'string' ? v.trim() : '');

export function parseListing(f: ListingInput): { value?: Omit<Listing, 'id' | 'user_id' | 'status' | 'created_at' | 'updated_at' | 'filled_at' | 'video_checked_at'>; errors: FieldErrors } {
	const e: FieldErrors = {};
	const kind = str(f.kind) === 'team' ? 'team' : 'room';
	const district = str(f.district);
	if (!isDistrict(district)) e.district = 'required';
	const university = str(f.university) || null;
	if (university && !UNIVERSITIES.some((u) => u.name === university)) e.university = 'invalid';
	const commute = int(f.commute_min);
	if (commute !== null && (Number.isNaN(commute) || commute < 1 || commute > 180)) e.commute_min = 'range';
	const rent = int(f.rent_share);
	if (rent === null) e.rent_share = 'required';
	else if (Number.isNaN(rent) || rent < 1000 || rent > 200000) e.rent_share = 'range';
	const deposit = int(f.deposit);
	if (deposit !== null && (Number.isNaN(deposit) || deposit < 0 || deposit > 500000)) e.deposit = 'range';
	const billsMode = str(f.bills_mode) === 'included' ? 'included' : 'extra';
	const billsEst = int(f.bills_est);
	if (billsEst !== null && (Number.isNaN(billsEst) || billsEst < 0 || billsEst > 50000)) e.bills_est = 'range';
	const moveIn = str(f.move_in);
	if (!/^\d{4}-\d{2}-\d{2}$/.test(moveIn) || Number.isNaN(Date.parse(moveIn))) e.move_in = 'required';
	const minStay = int(f.min_stay_months);
	if (minStay !== null && (Number.isNaN(minStay) || minStay < 1 || minStay > 36)) e.min_stay_months = 'range';
	let ikamet: Listing['ikamet'] = null;
	const ik = str(f.ikamet);
	if (ik === 'lease' || ik === 'taahhut' || ik === 'no') ikamet = ik;
	else if (kind === 'room') e.ikamet = 'required';
	const womenOnly = str(f.women_only) === '1' ? 1 : 0;
	const verifiedWomenOnly = womenOnly && str(f.verified_women_only) === '1' ? 1 : 0;
	const teamSize = kind === 'team' ? int(f.team_size) : null;
	if (kind === 'team' && (teamSize === null || Number.isNaN(teamSize) || teamSize < 2 || teamSize > 4)) e.team_size = 'range';
	const facts: Facts = {};
	for (const k of Object.keys(FACTS) as FactKey[]) {
		const v = str(f['fact_' + k]);
		if (v && (FACTS[k] as readonly string[]).includes(v)) facts[k] = v;
	}
	const people: Person[] = [];
	for (let i = 0; i < 4; i++) {
		const name = str(f[`person_${i}_name`]);
		if (!name) continue;
		const prompt = str(f[`person_${i}_prompt`]);
		people.push({
			name: name.slice(0, 40),
			university: str(f[`person_${i}_university`]).slice(0, 80) || undefined,
			prompt: (PROMPTS as readonly string[]).includes(prompt) ? prompt : undefined,
			answer: str(f[`person_${i}_answer`]).slice(0, 140) || undefined
		});
	}
	const note = str(f.note).slice(0, 400) || null;
	if (note && /(\+?\d[\d\s-]{8,}\d)/.test(note)) e.note = 'phone';
	if (str(f.not_agent) !== '1') e.not_agent = 'required';
	if (Object.keys(e).length) return { errors: e };
	return {
		errors: e,
		value: {
			kind,
			district,
			neighborhood: str(f.neighborhood).slice(0, 60) || null,
			exact_address: str(f.exact_address).slice(0, 200) || null,
			university,
			commute_min: commute,
			rent_share: rent!,
			deposit,
			bills_mode: billsMode,
			bills_est: billsMode === 'extra' ? billsEst : null,
			move_in: moveIn,
			min_stay_months: minStay,
			ikamet,
			women_only: womenOnly,
			verified_women_only: verifiedWomenOnly,
			team_size: teamSize,
			facts: JSON.stringify(facts),
			people: JSON.stringify(people),
			note
		}
	};
}

export async function createListing(user: User, value: NonNullable<ReturnType<typeof parseListing>['value']>): Promise<string> {
	const id = shortId(6);
	await run(`INSERT INTO listings (id, kind, user_id, district, neighborhood, exact_address, university, commute_min,
		 rent_share, deposit, bills_mode, bills_est, move_in, min_stay_months, ikamet, women_only, verified_women_only,
		 team_size, facts, people, note) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`, id, value.kind, user.id, value.district, value.neighborhood, value.exact_address, value.university,
		value.commute_min, value.rent_share, value.deposit, value.bills_mode, value.bills_est, value.move_in,
		value.min_stay_months, value.ikamet, value.women_only, value.verified_women_only, value.team_size,
		value.facts, value.people, value.note);
	return id;
}

export async function getListing(id: string): Promise<Listing | undefined> {
	return await one('SELECT * FROM listings WHERE id = ?', id) as Listing | undefined;
}

// Hosts and photos for many listings in two queries: each query is a network round trip on Turso.
export async function toPublicAll(ls: Listing[]): Promise<PublicListing[]> {
	if (!ls.length) return [];
	const marks = (n: number) => Array(n).fill('?').join(',');
	const userIds = [...new Set(ls.map((l) => l.user_id))];
	const hosts = new Map(
		((await all(`SELECT id, first_name, phone, google_sub, student_verified_at, student_check FROM users WHERE id IN (${marks(userIds.length)})`, ...userIds)) as {
			id: string;
			first_name: string;
			phone: string;
			google_sub: string | null;
			student_verified_at: string | null;
			student_check: string | null;
		}[]).map((h) => [h.id, h])
	);
	const photos = (await all(
		`SELECT listing_id, file, w, h, label FROM photos WHERE listing_id IN (${marks(ls.length)}) ORDER BY listing_id, idx`,
		...ls.map((l) => l.id)
	)) as (PublicListing['photos'][number] & { listing_id: string })[];
	const placeRows = (await all(
		`SELECT listing_id, kind, name, minutes, meters, mode FROM listing_places WHERE listing_id IN (${marks(ls.length)}) ORDER BY mode DESC, minutes`,
		...ls.map((l) => l.id)
	)) as { listing_id: string; kind: Near['kind']; name: string; minutes: number; meters: number; mode: Near['mode'] }[];
	return ls.map((l) => {
		const host = hosts.get(l.user_id)!;
		// eslint-disable-next-line @typescript-eslint/no-unused-vars
		// The claim token's hash never leaves the server either.
		const { exact_address, user_id, lat, lng, claim_hash, claim_expires, ...rest } = l as Listing & { lat?: number; lng?: number; claim_hash?: string | null; claim_expires?: string | null };
		return {
			...rest,
			facts: JSON.parse(l.facts),
			people: JSON.parse(l.people),
			photos: photos.filter((p) => p.listing_id === l.id).map(({ file, w, h, label }) => ({ file, w, h, label })),
			host: {
				first_name: host.first_name,
				phone_verified: hasPhone(host.phone),
				google: Boolean(host.google_sub),
				student_verified_at: host.student_verified_at,
				student_check: host.student_check
			},
			closed_area: isClosed(l.district),
			near: placeRows.filter((p) => p.listing_id === l.id).map((p) => ({ kind: p.kind, name: p.name, min: p.minutes, meters: p.meters, mode: p.mode }))
		};
	});
}

export async function toPublic(l: Listing): Promise<PublicListing> {
	return (await toPublicAll([l]))[0];
}

export type Filters = {
	kind?: 'room' | 'team';
	budget?: number;
	university?: string;
	district?: string;
	move_by?: string;
	ikamet_ready?: boolean;
	women_only?: boolean;
};

export type Miss = 'budget' | 'area' | 'move_by' | 'ikamet' | 'women_only' | 'kind';

export function misses(l: Listing, f: Filters): Miss[] {
	const m: Miss[] = [];
	if (f.kind && l.kind !== f.kind) m.push('kind');
	if (f.budget && l.rent_share > f.budget) m.push('budget');
	const area = f.district ?? (f.university ? universityDistrict(f.university) : undefined);
	if (area && l.district !== area && !(f.university && l.university === f.university)) m.push('area');
	if (f.move_by && l.move_in > f.move_by) m.push('move_by');
	if (f.ikamet_ready && l.kind === 'room' && l.ikamet === 'no') m.push('ikamet');
	if (f.women_only && !l.women_only) m.push('women_only');
	return m;
}

// "Newest and best fit first": exact fits by freshness, then (only when asked) near misses
// with what doesn't match. No score, no percentage (PLAN don't-want list).
export async function search(f: Filters, viewer?: User | null): Promise<{ fits: Listing[]; near: { listing: Listing; misses: Miss[] }[] }> {
	let rows = await all("SELECT * FROM listings WHERE status = 'active' ORDER BY created_at DESC, rowid DESC LIMIT 300") as Listing[];
	if (viewer) {
		const blocked = new Set(
			(await all('SELECT blocked AS id FROM blocks WHERE blocker = ? UNION SELECT blocker FROM blocks WHERE blocked = ?', viewer.id, viewer.id) as { id: string }[]).map((r) => r.id)
		);
		rows = rows.filter((l) => !blocked.has(l.user_id));
		// Women-only listings are shown to everyone (honest), but men can't request (server rule).
	}
	const fits: Listing[] = [];
	const near: { listing: Listing; misses: Miss[] }[] = [];
	for (const l of rows) {
		const m = misses(l, f);
		if (m.length === 0) fits.push(l);
		else if (m.length <= 2 && !m.includes('kind')) near.push({ listing: l, misses: m });
	}
	return { fits, near: near.slice(0, 5) };
}

export async function similar(l: Listing, n = 3): Promise<Listing[]> {
	return (await all(`SELECT * FROM listings WHERE status = 'active' AND id != ? AND kind = ?
			 ORDER BY (district = ?) DESC, ABS(rent_share - ?) ASC, created_at DESC LIMIT ?`, l.id, l.kind, l.district, l.rent_share, n) as Listing[]);
}

export async function liveCounts(): Promise<{ rooms_week: number }> {
	const r = await one("SELECT COUNT(*) AS n FROM listings WHERE status IN ('active','filled') AND created_at > datetime('now','-7 days')") as { n: number };
	return { rooms_week: r.n };
}
