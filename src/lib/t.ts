// Translator for components: reads the language the server picked for this request.
import { page } from '$app/state';
import { translator, money as fmtMoney, date as fmtDate, ago as fmtAgo, clock as fmtClock, day as fmtDay, when as fmtWhen, type Lang, type Key } from './i18n/index.ts';

export function lang(): Lang {
	return (page.data?.lang as Lang) ?? 'en';
}
export function t(key: Key, params?: Record<string, string | number>): string {
	return translator(lang())(key, params);
}
export function money(n: number): string {
	return fmtMoney(n, lang());
}
export function date(iso: string, opts?: Intl.DateTimeFormatOptions): string {
	return fmtDate(iso, lang(), opts);
}
export function ago(iso: string): string {
	return fmtAgo(iso, translator(lang()));
}
export function clock(iso: string): string {
	return fmtClock(iso, lang());
}
export function day(iso: string): string {
	return fmtDay(iso, lang());
}
export function when(iso: string): string {
	return fmtWhen(iso, lang());
}
// "Room in Kadıköy" or "Team-up in Kadıköy": the short name of a listing in lists and inboxes.
export function placeTitle(l: { kind?: string | null; district: string }): string {
	return t(l.kind === 'team' ? 'listing.team_title' : 'listing.room_in', { district: l.district });
}
