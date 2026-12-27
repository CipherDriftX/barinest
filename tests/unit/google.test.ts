// Sign in with Google against a fake Google: what exchange() refuses, and what the two routes do.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { isRedirect } from '@sveltejs/kit';
import { openDb, useDb, all, one, run } from '../../src/lib/server/db.ts';
import { exchange, finishSignup, pendingSignup, signIn, type GoogleProfile } from '../../src/lib/server/google.ts';
import { hasPhone, isOperator, userFromSession, type Gender, type User } from '../../src/lib/server/auth.ts';
import { safeNext } from '../../src/lib/server/next.ts';
import { createListing, getListing, parseListing, toPublic } from '../../src/lib/server/listings.ts';
import { matchFor, sendRequest } from '../../src/lib/server/requests.ts';
import { chat, chats, shareNumber } from '../../src/lib/server/chat.ts';
import { alertNewListing, nudgeHosts, saveSearch } from '../../src/lib/server/alerts.ts';
import { GET as start } from '../../src/routes/auth/google/+server.ts';
import { GET as callback } from '../../src/routes/auth/google/callback/+server.ts';

process.env.NODE_ENV = 'test';
const ORIGIN = 'https://barinest.test';
const REDIRECT = ORIGIN + '/auth/google/callback';
const CLAIMS = { aud: 'client-1', iss: 'https://accounts.google.com', exp: Date.now() / 1000 + 3600, sub: '111', email: 'sara@gmail.com', email_verified: true, given_name: 'Sara', name: 'Sara Rezaei' };

let claims: Record<string, unknown> = {};
let reply: 'token' | 'error' | 'down' = 'token';
let sent: URLSearchParams | null = null;
globalThis.fetch = (async (_u: string | URL, init?: RequestInit) => {
	if (reply === 'down') throw new Error('network down');
	sent = init!.body as URLSearchParams;
	if (reply === 'error') return new Response(JSON.stringify({ error: 'invalid_grant' }), { status: 400 });
	const part = (o: unknown) => Buffer.from(JSON.stringify(o)).toString('base64url');
	return new Response(JSON.stringify({ id_token: `${part({ alg: 'RS256' })}.${part(claims)}.sig` }));
}) as typeof fetch;

beforeEach(async () => {
	useDb(await openDb(':memory:'));
	process.env.GOOGLE_CLIENT_ID = 'client-1';
	process.env.GOOGLE_CLIENT_SECRET = 'secret-1';
	delete process.env.OPERATOR_EMAILS;
	claims = { ...CLAIMS };
	reply = 'token';
	sent = null;
});

const trade = () => exchange('code-1', 'verifier-1', REDIRECT);

test('exchange: a good token gives the profile, and Google gets the same redirect_uri and the verifier', async () => {
	assert.deepEqual(await trade(), { sub: '111', email: 'sara@gmail.com', name: 'Sara' });
	assert.equal(sent!.get('redirect_uri'), REDIRECT);
	assert.equal(sent!.get('code_verifier'), 'verifier-1');
});

for (const [why, bad] of [
	['another app’s audience', { aud: 'client-2' }],
	['another issuer', { iss: 'https://evil.example' }],
	['an expired token', { exp: Date.now() / 1000 - 1 }],
	['an unverified email', { email_verified: false }],
	['no email', { email: undefined }]
] as const) {
	test(`exchange refuses ${why}`, async () => {
		claims = { ...CLAIMS, ...bad };
		assert.equal(await trade(), null);
	});
}

test('exchange: an error answer gives null', async () => {
	reply = 'error';
	assert.equal(await trade(), null);
});

test('the public first name never falls back to the full name or the email', async () => {
	claims = { ...CLAIMS, given_name: undefined };
	assert.equal((await trade())!.name, 'Sara');
	claims = { ...CLAIMS, given_name: '', name: undefined };
	assert.equal((await trade())!.name, 'Guest');
});

test('safeNext keeps same-origin paths and refuses every way to another site', () => {
	assert.equal(safeNext('/r/abc/request?x=1'), '/r/abc/request?x=1');
	for (const bad of [null, undefined, '', 'https://evil.com', '//evil.com', '/\\evil.com', '/.//evil.com', '/x/..//evil.com', '/%2e//evil.com']) assert.equal(safeNext(bad), '/', String(bad));
});

// The routes, called the way SvelteKit calls them. redirect() throws, so the result is read from that.
type Jar = Map<string, string>;
async function call(handler: unknown, path: string, jar: Jar, user: User | null = null): Promise<string> {
	const cookies = { get: (n: string) => jar.get(n), set: (n: string, v: string) => void jar.set(n, v), delete: (n: string) => void jar.delete(n) };
	try {
		await (handler as (e: unknown) => unknown)({ url: new URL(path, ORIGIN), cookies, locals: { user } });
	} catch (e) {
		if (!isRedirect(e)) throw e;
		return e.location;
	}
	throw new Error('no redirect');
}

async function go(next = '/post'): Promise<{ jar: Jar; state: string; google: URL }> {
	const jar: Jar = new Map();
	const google = new URL(await call(start, '/auth/google?next=' + encodeURIComponent(next), jar));
	return { jar, state: google.searchParams.get('state')!, google };
}

test('/auth/google sends the person to Google with PKCE and the account chooser', async () => {
	const { jar, state, google } = await go();
	assert.equal(google.origin, 'https://accounts.google.com');
	assert.equal(google.searchParams.get('redirect_uri'), REDIRECT);
	assert.equal(google.searchParams.get('prompt'), 'select_account');
	assert.equal(google.searchParams.get('code_challenge_method'), 'S256');
	assert.equal(jar.get('g_state'), state);
	assert.equal(jar.get('g_next'), '/post');
});

test('/auth/google without keys goes back to /login', async () => {
	delete process.env.GOOGLE_CLIENT_ID;
	assert.equal(await call(start, '/auth/google?next=/post', new Map()), '/login?next=%2Fpost');
});

test('new person: Google, /welcome, account; next time straight in', async () => {
	const { jar, state } = await go();
	assert.equal(await call(callback, `/auth/google/callback?code=c&state=${state}`, jar), '/welcome?next=%2Fpost');
	assert.deepEqual([...jar.keys()], ['g_pending']);
	assert.equal((await pendingSignup(jar.get('g_pending')))!.name, 'Sara');

	// A double tap: both requests end signed in, as one user.
	const sessions = await Promise.all([finishSignup(jar.get('g_pending'), 'f', 'tr'), finishSignup(jar.get('g_pending'), 'f', 'tr')]);
	assert.ok(sessions.some(Boolean));
	const users = (await all('SELECT * FROM users')) as User[];
	assert.equal(users.length, 1);
	const { phone, email, google_sub, first_name, gender, lang } = users[0];
	assert.deepEqual({ phone, email, google_sub, first_name, gender, lang }, { phone: 'google:111', email: 'sara@gmail.com', google_sub: '111', first_name: 'Sara', gender: 'f', lang: 'tr' });
	assert.equal(await pendingSignup(jar.get('g_pending')), null);

	const again = await go('/requests');
	claims = { ...CLAIMS, email: 'sara.new@gmail.com' };
	assert.equal(await call(callback, `/auth/google/callback?code=c&state=${again.state}`, again.jar), '/requests');
	assert.equal((await userFromSession(again.jar.get('s')))!.email, 'sara.new@gmail.com');
});

test('callback: wrong state, cancel, refusal, outage and a ban all end on /login with a message', async () => {
	const ask = async (query: (state: string) => string) => {
		const { jar, state } = await go('/me');
		const to = await call(callback, '/auth/google/callback?' + query(state), jar);
		assert.equal(jar.size, 0, 'the g_* cookies are gone and nobody is signed in');
		return to;
	};
	assert.equal(await ask(() => 'code=c&state=forged'), '/login?e=google&next=%2Fme');
	assert.equal(await ask((s) => `error=access_denied&state=${s}`), '/login?e=cancelled&next=%2Fme');
	assert.equal(await ask((s) => `state=${s}`), '/login?e=google&next=%2Fme');
	reply = 'error';
	assert.equal(await ask((s) => `code=c&state=${s}`), '/login?e=google&next=%2Fme');
	reply = 'down';
	assert.equal(await ask((s) => `code=c&state=${s}`), '/login?e=google&next=%2Fme');
	reply = 'token';
	await person('111', 'Sara', 'f');
	await run("UPDATE users SET banned_at = datetime('now')");
	assert.equal(await ask((s) => `code=c&state=${s}`), '/login?e=banned&next=%2Fme');
});

test('/welcome after 15 minutes makes no account', async () => {
	const r = (await signIn({ sub: '9', email: 'a@b.c', name: 'Ali' })) as { token: string };
	await run('UPDATE google_pending SET expires_at = ?', new Date(Date.now() - 1000).toISOString());
	assert.equal(await finishSignup(r.token, 'm', 'en'), null);
	assert.equal((await all('SELECT id FROM users')).length, 0);
});

async function person(sub: string, name: string, gender: Gender): Promise<User> {
	const p: GoogleProfile = { sub, email: `${name.toLowerCase()}@gmail.com`, name };
	const r = (await signIn(p)) as { token: string };
	return (await userFromSession((await finishSignup(r.token, gender, 'en'))!))!;
}

test('a Google account has no phone: no phone badge, no WhatsApp message, its own email gets the news, and no email is ever shown', async () => {
	const host = await person('1', 'Leila', 'f');
	const guest = await person('2', 'Omid', 'm');
	assert.equal(hasPhone(host.phone), false);
	assert.equal(hasPhone('+905321234567'), true);

	const p = parseListing({ kind: 'room', district: 'Kadıköy', rent_share: '11000', move_in: '2027-02-01', ikamet: 'taahhut', not_agent: '1' });
	const id = await createListing(host, p.value!);
	const pub = await toPublic((await getListing(id))!);
	assert.equal(pub.host.phone_verified, false);
	assert.equal(pub.host.google, true);
	assert.doesNotMatch(JSON.stringify(pub), /google:|gmail/);

	await saveSearch(guest.id, {}, 'whatsapp', null);
	assert.equal(await alertNewListing((await getListing(id))!, ORIGIN), 0);

	const r = (await sendRequest(guest, id, 'Hi, I am a quiet master student.', ORIGIN)) as { id: string };
	const c = (await chat(host, r.id))!;
	assert.deepEqual([c.other.phone_verified, c.other.google], [false, true]);
	assert.doesNotMatch(JSON.stringify([c, await chats(host)]), /google:|gmail/);
	assert.equal(await matchFor(host, r.id), null);

	await run("UPDATE requests SET created_at = datetime('now','-49 hours')");
	assert.equal(await nudgeHosts(ORIGIN), 1);
	assert.equal(await nudgeHosts(ORIGIN), 0);
	await shareNumber(guest, r.id, '0533 111 22 33', ORIGIN);
	await shareNumber(host, r.id, '0532 111 22 33', ORIGIN);
	const m = (await matchFor(host, r.id))!;
	assert.equal(m.whatsapp, '+905331112233');
	assert.doesNotMatch(JSON.stringify(m.other), /google:|gmail/);
	const out = (await all('SELECT channel, to_addr, kind, body FROM outbox ORDER BY id')) as { channel: string; to_addr: string; kind: string; body: string }[];
	assert.deepEqual(out.map((o) => [o.channel, o.to_addr, o.kind]), [
		['email', 'leila@gmail.com', 'new_request'],
		['email', 'leila@gmail.com', 'nudge'],
		['email', 'omid@gmail.com', 'accepted']
	]);
	// Each email goes to its owner and never carries the other person's address.
	assert.doesNotMatch(out[0].body + out[1].body, /omid@/);
	assert.doesNotMatch(out[2].body, /leila@|905/);
});

test('OPERATOR_EMAILS opens the operator console for that Google account only', async () => {
	const me = await person('1', 'Aryan', 'm');
	const other = await person('2', 'Omid', 'm');
	assert.equal(isOperator(me), false);
	process.env.OPERATOR_EMAILS = 'x@y.z, Aryan@Gmail.com';
	assert.equal(isOperator(me), true);
	assert.equal(isOperator(other), false);
});
