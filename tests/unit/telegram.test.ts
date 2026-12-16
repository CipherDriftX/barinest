// Telegram login, end to end against a fake Telegram API: an Iranian number signs in, a wrong
// contact is refused, and later messages reach the linked chat.
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { openDb, useDb, one } from '../../src/lib/server/db.ts';
import { startLogin, verifyLogin } from '../../src/lib/server/auth.ts';
import { handleUpdate } from '../../src/lib/server/telegram.ts';
import { send } from '../../src/lib/server/notify.ts';

const sent: { chat_id: string; text: string }[] = [];
before(async () => {
	useDb(await openDb(':memory:'));
	process.env.NODE_ENV = 'production'; // no dev outbox: Telegram must carry it
	delete process.env.DEV_OUTBOX;
	process.env.TELEGRAM_BOT_TOKEN = 'test';
	process.env.TELEGRAM_BOT_USERNAME = 'barinest_bot';
	globalThis.fetch = (async (_u: string | URL, init?: RequestInit) => {
		const b = JSON.parse(String(init?.body ?? '{}'));
		if (b.text) sent.push({ chat_id: String(b.chat_id), text: b.text });
		return new Response(JSON.stringify({ ok: true, result: {} }), { headers: { 'content-type': 'application/json' } });
	}) as typeof fetch;
});

const PHONE = '+989121234567';
const msg = (text?: string, contact?: { phone_number: string; user_id: number }, from = 777) => ({ message: { chat: { id: 555 }, from: { id: from }, text, contact } });

test('a +98 number signs in through Telegram', async () => {
	const r = await startLogin(PHONE, { first_name: 'Sara', gender: 'f', lang: 'en' });
	assert.equal(r.ok, true);
	assert.ok(r.ok && r.channel === 'telegram' && r.tgLink?.startsWith('https://t.me/barinest_bot?start='));
	const token = (r as { tgLink: string }).tgLink.split('start=')[1];
	await handleUpdate(msg(`/start ${token}`));
	assert.match(sent.at(-1)!.text, /share your number/i);
	// Someone else's contact is refused.
	await handleUpdate(msg(undefined, { phone_number: '989121234567', user_id: 999 }));
	assert.match(sent.at(-1)!.text, /your own number/i);
	// A different number of their own is refused.
	await handleUpdate(msg(undefined, { phone_number: '989120000000', user_id: 777 }));
	assert.match(sent.at(-1)!.text, /not the one you typed/i);
	// Their own number, matching: a code arrives and works on the site.
	await handleUpdate(msg(undefined, { phone_number: '989121234567', user_id: 777 }));
	const code = sent.at(-1)!.text.match(/\d{6}/)![0];
	const v = await verifyLogin(PHONE, code);
	assert.equal(v.ok, true);
	assert.ok(await one('SELECT 1 FROM telegram_links WHERE phone = ?', PHONE));
});

test('a linked number gets the next code without opening the bot, and app messages too', async () => {
	await (await import('../../src/lib/server/db.ts')).run('DELETE FROM otp WHERE phone = ?', PHONE);
	const r = await startLogin(PHONE, { lang: 'en' });
	assert.ok(r.ok && r.channel === 'telegram' && r.tgSent);
	assert.match(sent.at(-1)!.text, /Your BARINEST code: \d{6}/);
	assert.equal(await send('whatsapp', PHONE, 'accepted', 'It’s a match.'), true);
	assert.equal(sent.at(-1)!.text, 'It’s a match.');
});
