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

export function ago(iso: string, t: T, now = Date.now()): string {
	const then = Date.parse(iso.includes('T') || iso.endsWith('Z') ? iso : iso.replace(' ', 'T') + 'Z');
	const mins = Math.floor((now - then) / 60000);
	if (mins < 60) return t('common.minutes_ago');
	const h = Math.floor(mins / 60);
	if (h < 24) return t('common.hours_ago', { n: h });
	const d = Math.floor(h / 24);
	return d === 1 ? t('common.day_ago') : t('common.days_ago', { n: d });
}
