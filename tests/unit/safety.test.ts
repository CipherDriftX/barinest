// D5: safety rules are enforced on the server. These call the server functions directly,
// the same path a hand-made POST would take.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { openDb, useDb, one, all, run } from '../../src/lib/server/db.ts';
import { startLogin, verifyLogin, deleteAccount, type User } from '../../src/lib/server/auth.ts';
import { lastDevMessage } from '../../src/lib/server/notify.ts';
import { parseListing, createListing, getListing, toPublic } from '../../src/lib/server/listings.ts';
import { sendRequest, matchFor, DAILY_LIMIT, block } from '../../src/lib/server/requests.ts';
import { chats, decline, shareNumber } from '../../src/lib/server/chat.ts';
import { housekeep } from '../../src/lib/server/housekeep.ts';

process.env.NODE_ENV = 'test';
const ORIGIN = 'http://test.local';

beforeEach(async () => {
	useDb(await openDb(':memory:'));
});

let n = 0;
async function signup(gender: 'f' | 'm' | 'x', name = 'Test'): Promise<User> {
	const phone = `+90532${String(1000000 + ++n).slice(-7)}`;
	const s = await startLogin(phone, { first_name: name, gender });
	assert.equal(s.ok, true);
	const code = (await lastDevMessage(phone, 'otp'))!.match(/\d{6}/)![0];
	const v = await verifyLogin(phone, code);
	assert.equal(v.ok, true);
	return (v as { user: User }).user;
}

async function room(host: User, extra: Record<string, string> = {}): Promise<string> {
	const p = parseListing({
		kind: 'room', district: 'Kadıköy', rent_share: '11000', move_in: '2027-02-01', ikamet: 'taahhut',
		not_agent: '1', ...extra
	});
	assert.deepEqual(p.errors, {});
	return createListing(host, p.value!);
}

const INTRO = 'Hi, I am a master student, non-smoker, quiet after 23.';

test('women-only listing refuses a man on the server', async () => {
	const host = await signup('f', 'Leila');
	const id = await room(host, { women_only: '1' });
	const man = await signup('m', 'Ali');
	const r = await sendRequest(man, id, INTRO, ORIGIN);
	assert.deepEqual(r, { ok: false, error: 'women_only' });
	const woman = await signup('f', 'Sara');
	assert.equal((await sendRequest(woman, id, INTRO, ORIGIN)).ok, true);
});

test('verified-women-only needs a checked student and gender', async () => {
	const host = await signup('f');
	const id = await room(host, { women_only: '1', verified_women_only: '1' });
	const sara = await signup('f', 'Sara');
	assert.deepEqual(await sendRequest(sara, id, INTRO, ORIGIN), { ok: false, error: 'verified_women_only' });
	await run("UPDATE users SET student_verified_at = datetime('now'), gender_checked = 1 WHERE id = ?", sara.id);
	const fresh = (await one('SELECT * FROM users WHERE id = ?', sara.id)) as User;
	assert.equal((await sendRequest(fresh, id, INTRO, ORIGIN)).ok, true);
});

test(`daily request limit is ${DAILY_LIMIT}, enforced on the server`, async () => {
	const host = await signup('m');
	const ids = await Promise.all(Array.from({ length: DAILY_LIMIT + 1 }, () => room(host)));
	const seeker = await signup('m');
	for (let i = 0; i < DAILY_LIMIT; i++) assert.equal((await sendRequest(seeker, ids[i], INTRO, ORIGIN)).ok, true);
	assert.deepEqual(await sendRequest(seeker, ids[DAILY_LIMIT], INTRO, ORIGIN), { ok: false, error: 'limit' });
});

test('no phone number anywhere before both share theirs; both sides get it after', async () => {
	const host = await signup('f', 'Leila');
	const id = await room(host);
	const pub = JSON.stringify(await toPublic((await getListing(id))!));
	assert.ok(!pub.includes(host.phone), 'public listing leaks the host phone');
	assert.ok(!pub.includes(host.phone.slice(3)), 'public listing leaks the local phone');
	assert.ok(!pub.includes('exact_address'), 'public listing leaks the exact address field');
	const sara = await signup('f', 'Sara');
	const r = await sendRequest(sara, id, INTRO, ORIGIN);
	assert.ok(r.ok);
	const reqId = (r as { id: string }).id;
	assert.equal(await matchFor(sara, reqId), null, 'match visible before the numbers');
	assert.equal(await matchFor(host, reqId), null, 'match visible to host before the numbers');
	assert.ok(!JSON.stringify(await chats(sara)).includes(host.phone));
	const stranger = await signup('m');
	assert.equal((await shareNumber(stranger, reqId, stranger.phone, ORIGIN)).ok, false, 'a stranger shared a number');
	await shareNumber(host, reqId, host.phone, ORIGIN);
	assert.equal(await matchFor(sara, reqId), null, 'match visible after one side');
	await shareNumber(sara, reqId, sara.phone, ORIGIN);
	assert.equal((await matchFor(sara, reqId))!.whatsapp, host.phone);
	assert.equal((await matchFor(host, reqId))!.whatsapp, sara.phone);
	assert.equal(await matchFor(stranger, reqId), null, 'a stranger sees the match');
});

test('a block hides the match and stops new requests', async () => {
	const host = await signup('f');
	const a = await room(host);
	const b = await room(host);
	const sara = await signup('f');
	const r = await sendRequest(sara, a, INTRO, ORIGIN);
	for (const who of [host, sara]) await shareNumber(who, (r as { id: string }).id, who.phone, ORIGIN);
	assert.ok(await matchFor(sara, (r as { id: string }).id));
	await block(host, sara.id);
	assert.equal(await matchFor(sara, (r as { id: string }).id), null);
	assert.deepEqual(await sendRequest(sara, b, INTRO, ORIGIN), { ok: false, error: 'blocked' });
});

test('own listing, duplicate, and phone numbers in the intro are refused', async () => {
	const host = await signup('f');
	const id = await room(host);
	assert.deepEqual(await sendRequest(host, id, INTRO, ORIGIN), { ok: false, error: 'own' });
	const sara = await signup('f');
	assert.deepEqual(await sendRequest(sara, id, 'call me on 0532 111 22 33 please', ORIGIN), { ok: false, error: 'intro' });
	assert.equal((await sendRequest(sara, id, INTRO, ORIGIN)).ok, true);
	assert.deepEqual(await sendRequest(sara, id, INTRO, ORIGIN), { ok: false, error: 'duplicate' });
});

test('room listings must answer ikamet; agents must tick the rule', async () => {
	const p = parseListing({ kind: 'room', district: 'Kadıköy', rent_share: '11000', move_in: '2027-02-01' });
	assert.equal(p.errors.ikamet, 'required');
	assert.equal(p.errors.not_agent, 'required');
	await assert.rejects(() => run("INSERT INTO listings (id, kind, user_id, district, rent_share, move_in) VALUES ('x','room','u','Kadıköy',1,'2027-01-01')"));
});

test('wrong code is counted and locks after 5 tries', async () => {
	const phone = '+905329999999';
	await startLogin(phone, { first_name: 'Sara', gender: 'f' });
	for (let i = 0; i < 5; i++) assert.deepEqual(await verifyLogin(phone, '000000'), { ok: false, error: 'code' });
	const code = (await lastDevMessage(phone, 'otp'))!.match(/\d{6}/)![0];
	assert.deepEqual(await verifyLogin(phone, code), { ok: false, error: 'locked' });
});

// Async queries can interleave, so the checks must hold when taps arrive at the same moment.
test(`parallel requests still stop at ${DAILY_LIMIT} a day`, async () => {
	const host = await signup('m');
	const ids: string[] = [];
	for (let i = 0; i < DAILY_LIMIT + 3; i++) ids.push(await room(host));
	const seeker = await signup('m');
	const results = await Promise.all(ids.map((id) => sendRequest(seeker, id, INTRO, ORIGIN)));
	assert.equal(results.filter((r) => r.ok).length, DAILY_LIMIT);
	assert.equal(((await one('SELECT COUNT(*) AS n FROM requests WHERE from_user = ?', seeker.id)) as { n: number }).n, DAILY_LIMIT);
});

test('parallel code guesses still stop at 5 tries', async () => {
	const phone = '+905328888888';
	await startLogin(phone, { first_name: 'Sara', gender: 'f' });
	const code = (await lastDevMessage(phone, 'otp'))!.match(/\d{6}/)![0];
	const wrong = code === '000000' ? '111111' : '000000';
	const results = await Promise.all([...Array(9).fill(wrong), code].map((c) => verifyLogin(phone, c)));
	assert.deepEqual(results.at(-1), { ok: false, error: 'locked' });
	assert.equal(results.filter((r) => r.ok).length, 0);
});

test('a double tap on “say no” sends one answer', async () => {
	const host = await signup('f');
	const id = await room(host);
	const sara = await signup('f');
	const r = (await sendRequest(sara, id, INTRO, ORIGIN)) as { id: string };
	const both = await Promise.all([decline(host, r.id, ORIGIN), decline(host, r.id, ORIGIN)]);
	assert.deepEqual(both.sort(), [false, true]);
});

test('deleting an account removes its rows even without foreign-key cascades', async () => {
	const host = await signup('f');
	const id = await room(host);
	const sara = await signup('f');
	await sendRequest(sara, id, INTRO, ORIGIN);
	await run("INSERT INTO photos (id, listing_id, idx, file, w, h) VALUES ('p1', ?, 0, 'abcdefabcdef', 10, 10)", id);
	for (const name of ['abcdefabcdef.webp', 'abcdefabcdef-s.webp', 'abcdefabcdef-og.jpg', 'docs/zzzzzzzzzzzz.webp', 'keepkeepkeep.webp'])
		await run("INSERT INTO media (name, type, data) VALUES (?, 'image/webp', x'00')", name);
	await run("INSERT INTO student_docs (id, user_id, file) VALUES ('d1', ?, 'zzzzzzzzzzzz')", host.id);
	await run('PRAGMA foreign_keys = OFF');
	await deleteAccount(host.id);
	assert.deepEqual(((await all('SELECT name FROM media')) as { name: string }[]).map((r) => r.name), ['keepkeepkeep.webp'], 'photos and documents');
	for (const [t, col] of [['users', 'id'], ['listings', 'user_id'], ['sessions', 'user_id']] as const)
		assert.equal(((await one(`SELECT COUNT(*) AS n FROM ${t} WHERE ${col} = ?`, host.id)) as { n: number }).n, 0, t);
	assert.equal(((await one('SELECT COUNT(*) AS n FROM requests WHERE listing_id = ?', id)) as { n: number }).n, 0, 'requests');
	// The sign-in code and the "new request" message went to the host's phone: no copy stays.
	assert.equal(((await one('SELECT COUNT(*) AS n FROM outbox WHERE to_addr = ?', host.phone)) as { n: number }).n, 0, 'outbox');
	assert.ok(((await one('SELECT COUNT(*) AS n FROM outbox WHERE to_addr = ?', sara.phone)) as { n: number }).n > 0, 'other people keep theirs');
});

test('housekeeping drops message copies after 90 days and dead codes and sessions', async () => {
	const ali = await signup('m');
	await run("INSERT INTO outbox (channel, to_addr, kind, body, created_at) VALUES ('email', 'old@x.com', 'nudge', 'b', datetime('now', '-91 days'))");
	await run("INSERT INTO outbox (channel, to_addr, kind, body, created_at) VALUES ('email', 'new@x.com', 'nudge', 'b', datetime('now', '-89 days'))");
	await run("INSERT INTO otp (phone, code_hash, expires_at, sent_at) VALUES ('+905320000000', 'h', ?, ?)", new Date(Date.now() - 2 * 86_400_000).toISOString(), new Date().toISOString());
	await run("INSERT INTO sessions (id, user_id, expires_at) VALUES ('dead', ?, ?)", ali.id, new Date(Date.now() - 1000).toISOString());
	await housekeep();
	assert.deepEqual(((await all("SELECT to_addr FROM outbox WHERE to_addr LIKE '%@x.com'")) as { to_addr: string }[]).map((r) => r.to_addr), ['new@x.com']);
	assert.equal(await one("SELECT 1 FROM otp WHERE phone = '+905320000000'"), undefined);
	assert.equal(await one("SELECT 1 FROM sessions WHERE id = 'dead'"), undefined);
	assert.ok(await one('SELECT 1 FROM sessions WHERE user_id = ?', ali.id), 'live session kept');
});

test('only Turkish (+90) numbers can sign in for now', async () => {
	assert.deepEqual(await startLogin('+989121234567', { first_name: 'Sara', gender: 'f' }), { ok: false, error: 'phone_tr', phone: '+989121234567' });
	assert.equal((await startLogin('0532 765 43 21', { first_name: 'Sara', gender: 'f' })).ok, true);
});
