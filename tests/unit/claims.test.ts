// Rooms the team posts for their owner: hidden until claimed, one claim per link, links expire.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { openDb, useDb, one, run } from '../../src/lib/server/db.ts';
import { finishSignup, signIn } from '../../src/lib/server/google.ts';
import { userFromSession, type Gender, type User } from '../../src/lib/server/auth.ts';
import { createListing, getListing, parseListing, toPublic } from '../../src/lib/server/listings.ts';
import { claim, claimable, holdForOwner, pendingClaims, renewLink } from '../../src/lib/server/claims.ts';

process.env.NODE_ENV = 'test';

beforeEach(async () => {
	useDb(await openDb(':memory:'));
});

async function person(sub: string, name: string, gender: Gender = 'm'): Promise<User> {
	const r = (await signIn({ sub, email: `${name.toLowerCase()}@gmail.com`, name })) as { token: string };
	return (await userFromSession((await finishSignup(r.token, gender, 'en'))!))!;
}

async function posted(by: User): Promise<string> {
	const p = parseListing({ kind: 'room', district: 'Kadıköy', rent_share: '10000', move_in: '2027-02-01', ikamet: 'taahhut', not_agent: '1' });
	return createListing(by, p.value!);
}

const row = async (id: string) => (await one('SELECT user_id, status, claim_hash, claim_expires FROM listings WHERE id = ?', id)) as { user_id: string; status: string; claim_hash: string | null; claim_expires: string | null };

test('a room held for its owner is hidden, stores only the hash, and shows in the waiting list', async () => {
	const op = await person('1', 'Nima');
	const id = await posted(op);
	const token = await holdForOwner(id);
	const r = await row(id);
	assert.equal(r.status, 'hidden');
	assert.equal(r.claim_hash!.length, 64);
	assert.notEqual(r.claim_hash, token);
	assert.equal((await claimable(token))!.id, id);
	assert.equal(await claimable('not-a-token'), null);
	assert.deepEqual((await pendingClaims()).map((c) => [c.id, c.expired]), [[id, 0]]);
});

test('the owner claims it once: it becomes theirs, goes live, and the link stops working', async () => {
	const op = await person('1', 'Nima');
	const owner = await person('2', 'Hamid');
	const late = await person('3', 'Reza');
	const id = await posted(op);
	const token = await holdForOwner(id);
	const [a, b] = await Promise.all([claim(owner, token), claim(late, token)]);
	assert.deepEqual([a, b].filter(Boolean), [id]);
	const r = await row(id);
	assert.equal(r.status, 'active');
	assert.equal(r.claim_hash, null);
	assert.equal(r.user_id, a ? owner.id : late.id);
	assert.equal(await claimable(token), null);
	assert.deepEqual(await pendingClaims(), []);
});

test('an expired link claims nothing until the team makes a new one; the old link then stays dead', async () => {
	const op = await person('1', 'Nima');
	const owner = await person('2', 'Hamid');
	const id = await posted(op);
	const old = await holdForOwner(id);
	await run("UPDATE listings SET claim_expires = datetime('now', '-1 minute') WHERE id = ?", id);
	assert.equal(await claim(owner, old), null);
	assert.equal((await pendingClaims())[0].expired, 1);
	const fresh = (await renewLink(id))!;
	assert.equal(await claim(owner, old), null);
	assert.equal(await claim(owner, fresh), id);
});

test('a room hidden by a report can never be claimed or get a link', async () => {
	const host = await person('1', 'Leila', 'f');
	const id = await posted(host);
	await run("UPDATE listings SET status = 'hidden' WHERE id = ?", id);
	assert.equal(await renewLink(id), null);
	assert.deepEqual(await pendingClaims(), []);
});

test('the public view of a room never carries claim fields', async () => {
	const op = await person('1', 'Nima');
	const id = await posted(op);
	await holdForOwner(id);
	const pub = await toPublic((await getListing(id))!);
	assert.equal('claim_hash' in pub, false);
	assert.equal('claim_expires' in pub, false);
});
