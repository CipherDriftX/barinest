// D7, machine half: every English string has a Turkish twin with the same placeholders.
// The other half (a native Turkish speaker reads every string) is a human check.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { en } from '../../src/lib/i18n/en.ts';
import { tr } from '../../src/lib/i18n/tr.ts';

const holes = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(',');

test('every key exists in both languages', () => {
	const e = Object.keys(en).sort();
	const t = Object.keys(tr).sort();
	assert.deepEqual(t.filter((k) => !e.includes(k)), [], 'extra Turkish keys');
	assert.deepEqual(e.filter((k) => !t.includes(k)), [], 'missing Turkish keys');
});

test('placeholders match and no string is empty', () => {
	for (const k of Object.keys(en) as (keyof typeof en)[]) {
		assert.ok(en[k].trim() && tr[k].trim(), `empty string: ${k}`);
		assert.equal(holes(tr[k]), holes(en[k]), `placeholders differ: ${k}`);
	}
});

test('Turkish strings are not copies of English (except names and numbers)', () => {
	const same = (Object.keys(en) as (keyof typeof en)[]).filter(
		(k) => en[k] === tr[k] && !/^(common\.tl|status\.text_|alerts\.ch\.|lang\.)/.test(k)
	);
	assert.deepEqual(same, []);
});
