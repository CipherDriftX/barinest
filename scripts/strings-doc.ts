// Writes docs/strings-en-tr.md: every string in English and Turkish side by side, for the
// D7 check by a native Turkish speaker. Run: node scripts/strings-doc.ts
import { writeFileSync } from 'node:fs';
import { en } from '../src/lib/i18n/en.ts';
import { tr } from '../src/lib/i18n/tr.ts';

const cell = (s: string) => s.replace(/\|/g, '\\|').replace(/\n/g, ' ');
const keys = Object.keys(en) as (keyof typeof en)[];
const day = new Date().toISOString().slice(0, 10);
const rows = keys.map((k) => `| \`${k}\` | ${cell(en[k])} | ${cell(tr[k])} |`);
writeFileSync(
	'docs/strings-en-tr.md',
	`# All strings, English and Turkish side by side

For the D7 check by a native Turkish speaker. ${keys.length} strings, generated from \`src/lib/i18n/\` on ${day} by \`node scripts/strings-doc.ts\`. Mark a row by writing the better Turkish under it, or edit \`src/lib/i18n/tr.ts\` directly. Words in {braces} are filled in by the app; keep them.

| Key | English | Türkçe |
|---|---|---|
${rows.join('\n')}
`
);
console.log(`${keys.length} strings`);
