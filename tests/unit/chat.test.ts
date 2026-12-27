// The chat rules (PLAN 4.1), called on the server functions directly, like a hand-made POST.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { openDb, useDb, one, all, run } from '../../src/lib/server/db.ts';
import { deleteAccount, type User } from '../../src/lib/server/auth.ts';
import { parseListing, createListing } from '../../src/lib/server/listings.ts';
import { sendRequest, block } from '../../src/lib/server/requests.ts';
import { chat, chats, chatCopy, decline, markRead, myNumber, numberIn, pulse, say, shareNumber, takeBackNumber, unreadChats, BEFORE_ANSWER } from '../../src/lib/server/chat.ts';

process.env.NODE_ENV = 'test';
const ORIGIN = 'http://test.local';
const INTRO = 'Hi, I am a master student, non-smoker, quiet after 23.';
const HOST_NO = '+905321112233';
const SARA_NO = '+989121112233';

beforeEach(async () => {
	useDb(await openDb(':memory:'));
});

// Google accounts, like production: no phone at all.
let n = 0;
async function person(name: string, gender = 'f'): Promise<User> {
	const id = `u${++n}`;
	await run("INSERT INTO users (id, phone, email, google_sub, first_name, gender, phone_verified_at) VALUES (?, ?, ?, ?, ?, ?, datetime('now'))", id, `google:${id}`, `${id}@gmail.com`, id, name, gender);
	return (await one('SELECT * FROM users WHERE id = ?', id)) as User;
}

async function start(): Promise<{ host: User; sara: User; id: string }> {
	const host = await person('Leila');
	const sara = await person('Sara');
	const p = parseListing({ kind: 'room', district: 'Kadıköy', rent_share: '11000', move_in: '2027-02-01', ikamet: 'taahhut', not_agent: '1' });
	const listing = await createListing(host, p.value!);
	const r = await sendRequest(sara, listing, INTRO, ORIGIN);
	assert.ok(r.ok);
	return { host, sara, id: r.id };
}
const mails = async (to: User) => (await all('SELECT kind FROM outbox WHERE to_addr = ? ORDER BY id', to.email)).map((r) => r.kind);
const read = async (me: User, id: string) => markRead(me, (await chat(me, id))!);

test('the request opens a chat for both people, with its text as the first message', async () => {
	const { host, sara, id } = await start();
	const c = (await chat(host, id))!;
	assert.deepEqual(c.messages.map((m) => [m.mine, m.body]), [[false, INTRO]]);
	assert.equal(c.other.first_name, 'Sara');
	assert.equal(c.iAmHost, true);
	assert.equal((await chat(sara, id))!.messages[0].mine, true);
	assert.equal(await unreadChats(host), 1);
	assert.equal(await unreadChats(sara), 0);
	await read(host, id);
	assert.equal(await unreadChats(host), 0);
	assert.equal((await chat(sara, id))!.seenId, c.messages[0].id);
	assert.equal((await one('SELECT status FROM requests WHERE id = ?', id))!.status, 'seen');
});

test('a stranger can’t read, write, share, decline or poll a chat', async () => {
	const { id } = await start();
	const x = await person('Omid', 'm');
	assert.equal(await chat(x, id), null);
	assert.equal(await pulse(x, id), null);
	assert.equal(await chatCopy(x, id), null);
	assert.deepEqual(await say(x, id, 'hello', ORIGIN), { ok: false, error: 'not_found' });
	assert.deepEqual(await shareNumber(x, id, HOST_NO, ORIGIN), { ok: false, error: 'not_found' });
	assert.equal(await decline(x, id, ORIGIN), false);
	assert.deepEqual(await chats(x), []);
});

test(`${BEFORE_ANSWER} messages at most before the other person answers, even with parallel taps`, async () => {
	const { host, sara, id } = await start();
	const sent = await Promise.all(['a', 'b', 'c', 'd', 'e'].map((t) => say(sara, id, t, ORIGIN)));
	assert.equal(sent.filter((r) => r.ok).length, BEFORE_ANSWER - 1);
	assert.equal((await chat(sara, id))!.left, 0);
	assert.deepEqual(await say(sara, id, 'please answer', ORIGIN), { ok: false, error: 'wait' });
	assert.equal((await say(host, id, 'Hi Sara', ORIGIN)).ok, true);
	assert.equal((await chat(sara, id))!.left, null);
	assert.equal((await say(sara, id, 'Thanks!', ORIGIN)).ok, true);
});

test('phone numbers and chat links are found; dates, prices and the word WhatsApp are not', () => {
	for (const s of ['call 0532 111 22 33', '5321112233', '+90 (532) 111-22-33', '0098 912 111 2233', '۰۹۱۲ ۱۱۱ ۲۲ ۳۳', '+49 1512 3456789', 'https://wa.me/905321112233', 't.me/sara'])
		assert.equal(numberIn(s), true, s);
	for (const s of ['Can we continue on WhatsApp?', '11000 - 12000 TL', '50000-60000', '01.02.2027 - 01.03.2027', '2027-02-01 2027-03-01', 'rent 12.500, deposit 25.000, bills 1.500', 'bus 14, 15 minutes, 3rd floor'])
		assert.equal(numberIn(s), false, s);
});

test('a number shows only when both people shared theirs, and can be taken back before', async () => {
	const { host, sara, id } = await start();
	assert.deepEqual(await say(sara, id, 'my number is 0912 111 22 33', ORIGIN), { ok: false, error: 'number' });
	assert.deepEqual(await shareNumber(sara, id, '12', ORIGIN), { ok: false, error: 'phone' });
	assert.deepEqual(await shareNumber(sara, id, '0912 111 22 33', ORIGIN), { ok: true, both: false });
	let h = (await chat(host, id))!;
	assert.deepEqual(h.number, { mine: null, offered: true, theirs: null });
	assert.ok(!JSON.stringify([h, await chats(host)]).includes('9121112233'), 'the offer leaks the number');
	assert.equal(h.messages.at(-1)!.kind, 'number');
	// A second tap adds nothing; taking it back removes the offer.
	await shareNumber(sara, id, '0912 111 22 33', ORIGIN);
	assert.equal((await chat(host, id))!.messages.length, 2);
	assert.equal(await takeBackNumber(sara, id), true);
	h = (await chat(host, id))!;
	assert.deepEqual([h.number.offered, h.messages.length], [false, 1]);

	await shareNumber(sara, id, SARA_NO, ORIGIN);
	assert.deepEqual(await shareNumber(host, id, '0532 111 22 33', ORIGIN), { ok: true, both: true });
	assert.equal((await chat(host, id))!.number.theirs, SARA_NO);
	assert.equal((await chat(sara, id))!.number.theirs, HOST_NO);
	assert.equal((await one('SELECT status FROM requests WHERE id = ?', id))!.status, 'accepted');
	assert.equal(await takeBackNumber(sara, id), false, 'taken back after a match');
	assert.equal(await myNumber(sara), SARA_NO);
	// Now numbers in the text are fine too.
	assert.equal((await say(sara, id, 'or my Turkish number 0533 111 22 33', ORIGIN)).ok, true);
});

test('two people sharing at the same moment still match', async () => {
	const { host, sara, id } = await start();
	const r = await Promise.all([shareNumber(sara, id, SARA_NO, ORIGIN), shareNumber(host, id, HOST_NO, ORIGIN)]);
	assert.equal(r.filter((x) => x.ok && x.both).length, 1);
	assert.equal((await chat(sara, id))!.number.theirs, HOST_NO);
});

test('one email per unread chat, none while the chat is open, always one for a match', async () => {
	const { host, sara, id } = await start();
	await run('DELETE FROM outbox');
	await say(host, id, 'Hi Sara', ORIGIN);
	await say(host, id, 'Are you there?', ORIGIN);
	assert.deepEqual(await mails(sara), ['new_message'], 'the second message sent a second email');
	await read(sara, id); // she is on the page now
	await say(host, id, 'Good', ORIGIN);
	assert.deepEqual(await mails(sara), ['new_message'], 'an email while the chat is open');
	await run("UPDATE chat_members SET seen_at = datetime('now','-5 minutes')");
	await say(host, id, 'Come on Friday', ORIGIN);
	assert.deepEqual(await mails(sara), ['new_message', 'new_message']);
	await shareNumber(sara, id, SARA_NO, ORIGIN);
	await shareNumber(host, id, HOST_NO, ORIGIN);
	assert.deepEqual(await mails(sara), ['new_message', 'new_message', 'accepted']);
	const bodies = JSON.stringify(await all('SELECT body FROM outbox'));
	assert.ok(!/Come on Friday|9121112233|5321112233|gmail/.test(bodies), 'an email carries the message, a number or an address');
});

test('the host’s no closes the chat for both; a block hides it', async () => {
	const { host, sara, id } = await start();
	assert.equal(await decline(sara, id, ORIGIN), false, 'the seeker declined');
	assert.equal(await decline(host, id, ORIGIN), true);
	assert.equal((await chat(sara, id))!.closed, 'declined');
	assert.deepEqual(await say(sara, id, 'why?', ORIGIN), { ok: false, error: 'closed' });
	assert.deepEqual(await shareNumber(sara, id, SARA_NO, ORIGIN), { ok: false, error: 'closed' });
	const b = await start();
	await block(b.sara, b.host.id);
	assert.equal(await chat(b.host, b.id), null);
	assert.deepEqual(await say(b.host, b.id, 'hello?', ORIGIN), { ok: false, error: 'not_found' });
	assert.equal((await chats(b.host)).length, 0);
	assert.equal(await unreadChats(b.host), 0);
});

test('an open page learns about news from the stamp', async () => {
	const { host, sara, id } = await start();
	const before = (await chat(sara, id))!.stamp;
	assert.equal(await pulse(sara, id), before);
	await say(host, id, 'Hi', ORIGIN);
	assert.notEqual(await pulse(sara, id), before);
	assert.equal(await pulse(sara, id), (await chat(sara, id))!.stamp);
});

test('a report copy names both sides; deleting an account removes its chats', async () => {
	const { host, sara, id } = await start();
	await say(host, id, 'Send the kapora today', ORIGIN);
	const copy = (await chatCopy(sara, id))!;
	assert.equal(copy.userId, host.id);
	assert.match(copy.text, /Leila: Send the kapora today/);
	await deleteAccount(sara.id);
	for (const t of ['messages', 'chat_members', 'requests']) assert.equal((await one(`SELECT COUNT(*) AS n FROM ${t}`))!.n, 0, t);
});
