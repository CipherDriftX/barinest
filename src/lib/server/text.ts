// Text the app writes for people: the 5-line group post (P18), fit facts (P6, P9), and the
// prefilled request intro (P8).
import { translator, money, date, type Lang } from '../i18n/index.ts';
import type { Listing, Facts } from './listings.ts';
import type { Key } from '../i18n/en.ts';

const POST_COPY = {
	en: {
		room: (d: string, u: string) => `Room in ${d}${u}`,
		team: (n: number, d: string) => `Team-up: ${n} people want to rent a flat in ${d}`,
		uni: (min: number | null, uni: string) => (min ? `, ${min} min to ${uni}` : `, near ${uni}`),
		rent: 'TL/month',
		each: 'TL/month each',
		billsIn: 'bills included',
		billsAbout: (n: string) => `bills ~${n}`,
		deposit: (n: string) => `deposit ${n}`,
		women: 'Women only',
		mixed: 'Mixed',
		ikamet: { lease: 'ikamet: your name on the lease', taahhut: 'ikamet: host gives taahhütname', no: 'no ikamet' },
		teamLease: 'ikamet: everyone on the lease',
		from: (d: string) => `from ${d}`,
		people: (n: number) => (n === 1 ? '1 student lives there' : `${n} students live there`),
		teamPeople: (n: number) => (n === 1 ? '1 person in the team so far' : `${n} people in the team so far`),
		nonSmoking: 'non-smokers',
		link: 'Photos + request:',
		teamLink: 'Details + ask to join:'
	},
	tr: {
		room: (d: string, u: string) => `${d} bölgesinde oda${u}`,
		team: (n: number, d: string) => `Ekip: ${n} kişi ${d} bölgesinde ev kiralamak istiyor`,
		uni: (min: number | null, uni: string) => (min ? `, ${uni}: ${min} dk` : `, ${uni} yakını`),
		rent: 'TL/ay',
		each: 'TL/ay kişi başı',
		billsIn: 'faturalar dahil',
		billsAbout: (n: string) => `faturalar ~${n}`,
		deposit: (n: string) => `depozito ${n}`,
		women: 'Sadece kadınlar',
		mixed: 'Karma',
		ikamet: { lease: 'ikamet: adın sözleşmede', taahhut: 'ikamet: ev sahibi taahhütname verir', no: 'ikamet yok' },
		teamLease: 'ikamet: herkes sözleşmede',
		from: (d: string) => `${d} itibarıyla`,
		people: (n: number) => `Evde ${n} öğrenci yaşıyor`,
		teamPeople: (n: number) => `Ekipte şu an ${n} kişi var`,
		nonSmoking: 'sigara içilmez',
		link: 'Fotoğraflar + istek:',
		teamLink: 'Detaylar + katılma isteği:'
	}
} as const;

// The 5 lines of P18. No phone numbers; the link is always last; short enough that WhatsApp
// shows it whole (tests/unit/text.test.ts keeps it under 300 characters).
export function groupPost(l: Listing, lang: Lang, origin: string, targetCode?: string): string {
	const c = POST_COPY[lang];
	const people = JSON.parse(l.people) as unknown[];
	const facts = JSON.parse(l.facts) as Facts;
	const uni = l.university ? c.uni(l.commute_min, l.university) : '';
	const line1 = l.kind === 'room' ? c.room(l.district, uni) : c.team(l.team_size ?? 2, l.district) + uni;
	const bills = l.bills_mode === 'included' ? c.billsIn : l.bills_est ? c.billsAbout(money(l.bills_est, lang)) : '';
	const line2 = [`${money(l.rent_share, lang)} ${l.kind === 'room' ? c.rent : c.each}`, bills, l.deposit ? c.deposit(money(l.deposit, lang)) : '']
		.filter(Boolean)
		.join(', ');
	const ik = l.kind === 'room' ? c.ikamet[l.ikamet ?? 'no'] : c.teamLease;
	const line3 = [l.women_only ? c.women : c.mixed, ik, c.from(date(l.move_in, lang, { day: 'numeric', month: 'short' }))].join(' · ');
	const who = people.length ? (l.kind === 'room' ? c.people(people.length) : c.teamPeople(people.length)) : '';
	const line4 = [who, facts.smoking === 'no' ? c.nonSmoking : ''].filter(Boolean).join(', ');
	const link = `${origin}/r/${l.id}${targetCode ? `?g=${targetCode}` : ''}`;
	const line5 = `${l.kind === 'room' ? c.link : c.teamLink} ${link}`;
	return [line1, line2, line3, line4, line5].filter(Boolean).join('\n');
}

export type Fit = { key: Key; params?: Record<string, string | number> };
const QUIET_ORDER = ['22', '23', '00', 'late'];

// Up to 2 plain matches or clashes. No score, no percentage (PLAN don't-want list).
export function fitFacts(l: Pick<Listing, 'rent_share' | 'move_in' | 'facts'>, seeker: { facts?: Facts; budget_max?: number | null; move_in?: string | null }): Fit[] {
	const out: Fit[] = [];
	const lf = (typeof l.facts === 'string' ? JSON.parse(l.facts) : l.facts) as Facts;
	const sf = seeker.facts ?? {};
	if (seeker.budget_max) {
		if (l.rent_share <= seeker.budget_max) out.push({ key: 'fit.budget_ok' });
		else out.push({ key: 'fit.budget_over', params: { n: l.rent_share - seeker.budget_max } });
	}
	if (sf.smoking === 'no' && lf.smoking === 'no') out.push({ key: 'fit.both_nonsmoking' });
	else if (sf.smoking === 'no' && lf.smoking === 'yes') out.push({ key: 'fit.smoke_clash' });
	if (sf.quiet && lf.quiet) {
		if (sf.quiet === lf.quiet) out.push({ key: 'fit.quiet_match' });
		else if (QUIET_ORDER.indexOf(sf.quiet) > QUIET_ORDER.indexOf(lf.quiet))
			out.push({ key: 'fit.quiet_clash', params: { theirs: lf.quiet === '00' ? '00:00' : `${lf.quiet}:00` } });
	}
	if (seeker.move_in && l.move_in <= seeker.move_in) out.push({ key: 'fit.move_ok' });
	if (sf.food && lf.food && sf.food === lf.food) out.push({ key: 'fit.food_match' });
	// Clashes first: they matter more for a decision.
	out.sort((a, b) => Number(/clash|over/.test(b.key)) - Number(/clash|over/.test(a.key)));
	return out.slice(0, 2);
}

export function requestPrefill(lang: Lang, l: Listing, hostName: string, me: { first_name: string; university: string | null }, profile?: { move_in?: string | null; facts?: Facts }): string {
	const t = translator(lang);
	const uni = me.university ? t('request.prefill_uni', { uni: me.university }) : '';
	const when = date(profile?.move_in && profile.move_in > l.move_in ? profile.move_in : l.move_in, lang, { day: 'numeric', month: 'long' });
	const f = profile?.facts ?? {};
	const bits: string[] = [];
	if (f.smoking) bits.push(t(`fact.smoking.${f.smoking}` as Key));
	if (f.quiet) bits.push(t(`fact.quiet.${f.quiet}` as Key));
	const facts = bits.length ? ' ' + bits.join('. ') + '.' : '';
	return t(l.kind === 'team' ? 'request.prefill_team' : 'request.prefill', { host: hostName, name: me.first_name, uni, date: when, facts });
}
