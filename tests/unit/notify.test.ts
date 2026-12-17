// The email sender (Resend) and who gets which channel, in production mode against a fake Resend.
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { openDb, useDb, all } from '../../src/lib/server/db.ts';
import { send, providerReady } from '../../src/lib/server/notify.ts';
import { reach, tell } from '../../src/lib/server/contact.ts';

let calls: { url: string; init: RequestInit }[] = [];
let status = 200;
globalThis.fetch = (async (u: string | URL, init?: RequestInit) => {
	calls.push({ url: String(u), init: init! });
	return new Response(status === 200 ? '{"id":"e1"}' : '{"message":"bad from"}', { status });
}) as typeof fetch;

const KEYS = ['DEV_OUTBOX', 'RESEND_API_KEY', 'EMAIL_FROM', 'WHATSAPP_TOKEN', 'WHATSAPP_PHONE_ID'];

beforeEach(async () => {
	useDb(await openDb(':memory:'));
	calls = [];
	status = 200;
	for (const k of KEYS) delete process.env[k];
	process.env.NODE_ENV = 'production';
});
afterEach(() => {
	process.env.NODE_ENV = 'test';
});

const resend = () => {
	process.env.RESEND_API_KEY = 're_test';
	process.env.EMAIL_FROM = 'Barinest <hello@barinest.test>';
};

test('email: without a Resend key, nothing pretends to send in production', async () => {
	assert.equal(providerReady('email'), false);
	assert.equal(await send('email', 'leila@gmail.com', 'new_request', 'Hi', 'Subject'), false);
	assert.equal(calls.length, 0);
	assert.equal((await all('SELECT id FROM outbox')).length, 0);
});

test('email: with a key, one POST to Resend with from, to, subject and text, and the outbox says sent', async () => {
	resend();
	assert.equal(providerReady('email'), true);
	assert.equal(await send('email', 'leila@gmail.com', 'new_request', 'Omid asked about your room.', 'Omid asked about your room'), true);
	assert.equal(calls.length, 1);
	assert.equal(calls[0].url, 'https://api.resend.com/emails');
	assert.equal((calls[0].init.headers as Record<string, string>).Authorization, 'Bearer re_test');
	assert.deepEqual(JSON.parse(calls[0].init.body as string), {
		from: 'Barinest <hello@barinest.test>',
		to: ['leila@gmail.com'],
		subject: 'Omid asked about your room',
		text: 'Omid asked about your room.'
	});
	assert.deepEqual(await all('SELECT channel, status FROM outbox'), [{ channel: 'email', status: 'sent' }]);
});

test('email: a Resend error marks the message failed and returns false', async () => {
	resend();
	status = 422;
	assert.equal(await send('email', 'leila@gmail.com', 'nudge', 'Hi', 'Subject'), false);
	const [row] = (await all('SELECT status, error FROM outbox')) as { status: string; error: string }[];
	assert.equal(row.status, 'failed');
	assert.match(row.error, /email 422/);
});

test('reach: a Google account gets email once a sender exists; a phone gets WhatsApp only with a WhatsApp sender', async () => {
	const google = { phone: 'google:1', email: 'leila@gmail.com' };
	const phone = { phone: '+905321234567', email: null };
	assert.equal(reach(google), null);
	assert.equal(reach(phone), null);
	assert.equal(await tell(google, 'nudge', 'Hi', 'Subject'), false);
	resend();
	assert.deepEqual(reach(google), { channel: 'email', to: 'leila@gmail.com' });
	assert.equal(reach(phone), null);
	process.env.WHATSAPP_TOKEN = 't';
	process.env.WHATSAPP_PHONE_ID = 'p';
	assert.deepEqual(reach(phone), { channel: 'whatsapp', to: '+905321234567' });
	assert.equal(await tell(google, 'nudge', 'Omid is waiting.', 'Omid is waiting'), true);
	assert.equal(JSON.parse(calls[0].init.body as string).text, 'Omid is waiting.\n\nBarinest');
});
