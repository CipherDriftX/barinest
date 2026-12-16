// Telegram Gateway login against a fake Gateway: the code we generate is the one Telegram delivers,
// and it signs in. A failed delivery tells the person instead of pretending.
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { openDb, useDb, run } from '../../src/lib/server/db.ts';
import { startLogin, verifyLogin } from '../../src/lib/server/auth.ts';

let last: { phone_number: string; code: string; ttl: number } | null = null;
let deliver = true;
before(async () => {
	useDb(await openDb(':memory:'));
	process.env.NODE_ENV = 'production';
	delete process.env.DEV_OUTBOX;
	process.env.TELEGRAM_GATEWAY_TOKEN = 'test';
	globalThis.fetch = (async (_u: string | URL, init?: RequestInit) => {
		last = JSON.parse(String(init?.body));
		return new Response(JSON.stringify(deliver ? { ok: true, result: { request_id: 'r1' } } : { ok: false, error: 'PHONE_NUMBER_INVALID' }), { headers: { 'content-type': 'application/json' } });
	}) as typeof fetch;
});

test('the code arrives through Telegram Gateway and signs in', async () => {
	const r = await startLogin('0532 111 22 33', { first_name: 'Ali', gender: 'm' });
	assert.equal(r.ok, true);
	assert.equal(last!.phone_number, '+905321112233');
	assert.equal(last!.ttl, 600);
	assert.equal((await verifyLogin('+905321112233', last!.code)).ok, true);
});

test('a failed delivery is reported, not hidden', async () => {
	deliver = false;
	await run('DELETE FROM otp');
	assert.deepEqual(await startLogin('0532 999 88 77', { first_name: 'Ali', gender: 'm' }), { ok: false, error: 'no_channel', phone: '+905329998877' });
});
