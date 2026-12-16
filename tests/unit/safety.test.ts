// D5: safety rules are enforced on the server. These call the server functions directly,
// the same path a hand-made POST would take.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { openDb, useDb, db } from '../../src/lib/server/db.ts';
import { startLogin, verifyLogin, type User } from '../../src/lib/server/auth.ts';
import { lastDevMessage } from '../../src/lib/server/notify.ts';
import { parseListing, createListing, getListing, toPublic } from '../../src/lib/server/listings.ts';
import { sendRequest, decide, matchFor, DAILY_LIMIT, block, outgoing } from '../../src/lib/server/requests.ts';

process.env.NODE_ENV = 'test';
const ORIGIN = 'http://test.local';

beforeEach(() => {
	useDb(openDb(':memory:'));
});

let n = 0;
async function signup(gender: 'f' | 'm' | 'x', name = 'Test'): Promise<User> {
	const phone = `+90532${String(1000000 + ++n).slice(-7)}`;
	const s = await startLogin(phone, { first_name: name, gender });
	assert.equal(s.ok, true);
	const code = lastDevMessage(phone, 'otp')!.match(/\d{6}/)![0];
	const v = verifyLogin(phone, code);
	assert.equal(v.ok, true);
	return (v as { user: User }).user;
}

function room(host: User, extra: Record<string, string> = {}): string {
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
	const id = room(host, { women_only: '1' });
	const man = await signup('m', 'Ali');
	const r = await sendRequest(man, id, INTRO, ORIGIN);
	assert.deepEqual(r, { ok: false, error: 'women_only' });
	const woman = await signup('f', 'Sara');
	assert.equal((await sendRequest(woman, id, INTRO, ORIGIN)).ok, true);
});

test('verified-women-only needs a checked student and gender', async () => {
	const host = await signup('f');
	const id = room(host, { women_only: '1', verified_women_only: '1' });
	const sara = await signup('f', 'Sara');
	assert.deepEqual(await sendRequest(sara, id, INTRO, ORIGIN), { ok: false, error: 'verified_women_only' });
	db().prepare("UPDATE users SET student_verified_at = datetime('now'), gender_checked = 1 WHERE id = ?").run(sara.id);
	const fresh = db().prepare('SELECT * FROM users WHERE id = ?').get(sara.id) as User;
	assert.equal((await sendRequest(fresh, id, INTRO, ORIGIN)).ok, true);
});

test(`daily request limit is ${DAILY_LIMIT}, enforced on the server`, async () => {
	const host = await signup('m');
	const ids = Array.from({ length: DAILY_LIMIT + 1 }, () => room(host));
	const seeker = await signup('m');
	for (let i = 0; i < DAILY_LIMIT; i++) assert.equal((await sendRequest(seeker, ids[i], INTRO, ORIGIN)).ok, true);
	assert.deepEqual(await sendRequest(seeker, ids[DAILY_LIMIT], INTRO, ORIGIN), { ok: false, error: 'limit' });
});

test('no phone number anywhere before mutual accept; both sides get it after', async () => {
	const host = await signup('f', 'Leila');
	const id = room(host);
	const pub = JSON.stringify(toPublic(getListing(id)!));
	assert.ok(!pub.includes(host.phone), 'public listing leaks the host phone');
	assert.ok(!pub.includes(host.phone.slice(3)), 'public listing leaks the local phone');
	assert.ok(!pub.includes('exact_address'), 'public listing leaks the exact address field');
	const sara = await signup('f', 'Sara');
	const r = await sendRequest(sara, id, INTRO, ORIGIN);
	assert.ok(r.ok);
	const reqId = (r as { id: string }).id;
	assert.equal(matchFor(sara, reqId), null, 'match visible before accept');
	assert.equal(matchFor(host, reqId), null, 'match visible to host before accept');
	assert.ok(!JSON.stringify(outgoing(sara)).includes(host.phone));
	const stranger = await signup('m');
	assert.equal(await decide(stranger, reqId, true, null, ORIGIN), false, 'a stranger accepted');
	assert.equal(await decide(host, reqId, true, null, ORIGIN), true);
	assert.equal(matchFor(sara, reqId)!.other.phone, host.phone);
	assert.equal(matchFor(host, reqId)!.other.phone, sara.phone);
	assert.equal(matchFor(stranger, reqId), null, 'a stranger sees the match');
});

test('a block hides the match and stops new requests', async () => {
	const host = await signup('f');
	const a = room(host);
	const b = room(host);
	const sara = await signup('f');
	const r = await sendRequest(sara, a, INTRO, ORIGIN);
	await decide(host, (r as { id: string }).id, true, null, ORIGIN);
	block(host, sara.id);
	assert.equal(matchFor(sara, (r as { id: string }).id), null);
	assert.deepEqual(await sendRequest(sara, b, INTRO, ORIGIN), { ok: false, error: 'blocked' });
});

test('own listing, duplicate, and phone numbers in the intro are refused', async () => {
	const host = await signup('f');
	const id = room(host);
	assert.deepEqual(await sendRequest(host, id, INTRO, ORIGIN), { ok: false, error: 'own' });
	const sara = await signup('f');
	assert.deepEqual(await sendRequest(sara, id, 'call me on 0532 111 22 33 please', ORIGIN), { ok: false, error: 'intro' });
	assert.equal((await sendRequest(sara, id, INTRO, ORIGIN)).ok, true);
	assert.deepEqual(await sendRequest(sara, id, INTRO, ORIGIN), { ok: false, error: 'duplicate' });
});

test('room listings must answer ikamet; agents must tick the rule', () => {
	const p = parseListing({ kind: 'room', district: 'Kadıköy', rent_share: '11000', move_in: '2027-02-01' });
	assert.equal(p.errors.ikamet, 'required');
	assert.equal(p.errors.not_agent, 'required');
	assert.throws(() =>
		db().prepare("INSERT INTO listings (id, kind, user_id, district, rent_share, move_in) VALUES ('x','room','u','Kadıköy',1,'2027-01-01')").run()
	);
});

test('wrong code is counted and locks after 5 tries', async () => {
	const phone = '+905329999999';
	await startLogin(phone, { first_name: 'Sara', gender: 'f' });
	for (let i = 0; i < 5; i++) assert.deepEqual(verifyLogin(phone, '000000'), { ok: false, error: 'code' });
	const code = lastDevMessage(phone, 'otp')!.match(/\d{6}/)![0];
	assert.deepEqual(verifyLogin(phone, code), { ok: false, error: 'locked' });
});
