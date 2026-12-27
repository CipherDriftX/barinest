import { en, type Key } from './en.ts';
import { tr } from './tr.ts';

export type Lang = 'en' | 'tr';
export type { Key };
export const LANGS: Lang[] = ['en', 'tr'];
const dicts: Record<Lang, Record<Key, string>> = { en, tr };

export function isLang(v: unknown): v is Lang {
	return v === 'en' || v === 'tr';
}

export type T = (key: Key, params?: Record<string, string | number>) => string;

export function translator(lang: Lang): T {
	const d = dicts[lang] ?? en;
	return (key, params) => {
		let s = d[key] ?? en[key] ?? key;
		if (params) for (const [k, v] of Object.entries(params)) s = s.split(`{${k}}`).join(String(v));
		return s;
	};
}

const LOCALE: Record<Lang, string> = { en: 'en-GB', tr: 'tr-TR' };

export function money(n: number, lang: Lang): string {
	return new Intl.NumberFormat(LOCALE[lang], { maximumFractionDigits: 0 }).format(n);
}

export function date(iso: string, lang: Lang, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' }): string {
	const d = new Date(iso.length === 10 ? iso + 'T12:00:00Z' : iso);
	const sameYear = d.getUTCFullYear() === new Date().getUTCFullYear();
	return new Intl.DateTimeFormat(LOCALE[lang], sameYear ? opts : { ...opts, year: 'numeric' }).format(d);
}

// Chat times, always on Istanbul's clock: the server renders in UTC, and both must agree.
const TZ = 'Europe/Istanbul';
const utc = (iso: string) => new Date(iso.replace(' ', 'T') + (iso.endsWith('Z') ? '' : 'Z'));
const dayOf = (d: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(d);

export function clock(iso: string, lang: Lang): string {
	return new Intl.DateTimeFormat(LOCALE[lang], { hour: '2-digit', minute: '2-digit', timeZone: TZ }).format(utc(iso));
}

export function day(iso: string, lang: Lang, now = new Date()): string {
	const d = utc(iso);
	if (dayOf(d) === dayOf(now)) return translator(lang)('chat.today');
	if (dayOf(d) === dayOf(new Date(now.getTime() - 86_400_000))) return translator(lang)('chat.yesterday');
	const year = dayOf(d).slice(0, 4) === dayOf(now).slice(0, 4) ? undefined : ('numeric' as const);
	return new Intl.DateTimeFormat(LOCALE[lang], { day: 'numeric', month: 'short', year, timeZone: TZ }).format(d);
}

// In the chat list: the time for today, the day before that.
export function when(iso: string, lang: Lang, now = new Date()): string {
	return dayOf(utc(iso)) === dayOf(now) ? clock(iso, lang) : day(iso, lang, now);
}

export function ago(iso: string, t: T, now = Date.now()): string {
	const then = Date.parse(iso.includes('T') || iso.endsWith('Z') ? iso : iso.replace(' ', 'T') + 'Z');
	const mins = Math.floor((now - then) / 60000);
	if (mins < 60) return t('common.minutes_ago');
	const h = Math.floor(mins / 60);
	if (h < 24) return t('common.hours_ago', { n: h });
	const d = Math.floor(h / 24);
	return d === 1 ? t('common.day_ago') : t('common.days_ago', { n: d });
}
