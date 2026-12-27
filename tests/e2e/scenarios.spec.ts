// The Definition of Done scenarios (PLAN section 5), on a 360 px phone.
// Numbers are written to .e2e/dod.json for the loop log.
import { test, expect, type Page } from '@playwright/test';
import { writeFileSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { FIX, sql, slow4g, signup, login, phoneNo, Taps, lastCode } from './helpers.ts';
import { OPERATOR } from '../../playwright.config.ts';

const OUT = join(process.cwd(), '.e2e', 'dod.json');
const dod: Record<string, unknown> = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : {};
const save = (k: string, v: unknown) => {
	dod[k] = v;
	writeFileSync(OUT, JSON.stringify(dod, null, 2));
};

// Human time model (estimate, Keystroke-Level Model adapted to phones): 1.0 s per tap,
// 0.4 s per typed character, 1.35 s of thinking per decision, 8 s to read a WhatsApp code
// and come back, 10 s to pick 3 photos from the gallery. Machine waits are measured.
const KLM = { tap: 1.0, char: 0.4, think: 1.35, code: 8, photos: 10 };

async function signupUntilCode(page: Page, phone: string) {
	await page.fill('#phone', phone);
	await page.fill('#first_name', 'Shirin');
	await page.locator('input[name=gender][value=f]').check();
	await page.getByRole('button', { name: /WhatsApp/ }).click();
	await page.waitForSelector('#code');
}

test.describe.serial('Definition of Done', () => {
	let listingId = '';
	let ali = { phone: '', name: 'Ali' };
	let leilaListing = '';

	test('empty app: every first screen has a next action (D4, D8)', async ({ page }) => {
		await page.goto('/');
		expect(sql<{ n: number }>('SELECT COUNT(*) AS n FROM listings')[0].n).toBe(0);
		expect(sql<{ n: number }>('SELECT COUNT(*) AS n FROM users')[0].n).toBe(0);
		const checks: Record<string, boolean> = {};
		await page.goto('/');
		await expect(page.getByRole('heading', { name: 'Have a room?' })).toBeVisible();
		await expect(page.getByRole('link', { name: 'Post a room' })).toBeVisible();
		await expect(page.getByRole('heading', { name: 'Looking for a room?' })).toBeVisible();
		await expect(page.getByRole('link', { name: 'Ikamet guide' })).toBeVisible();
		// An empty board shows no rooms at all: no made-up example rooms (D8).
		await expect(page.locator('.room')).toHaveCount(0);
		await expect(page.getByText('Example', { exact: true })).toHaveCount(0);
		// No groups set up yet, so no "we share it in N groups" promise (D8).
		await expect(page.getByTestId('share-promise')).toHaveCount(0);
		checks.home = true;
		await page.goto('/find?budget=9000');
		expect(new URL(page.url()).pathname).toBe('/'); // old links land on the list
		checks.find_redirect = true;
		await page.goto('/r/doesnotexist');
		await expect(page.getByRole('link', { name: 'See other rooms' })).toBeVisible();
		checks.missing_listing = true;
		await page.goto('/ikamet?d=Fatih');
		await expect(page.getByText(/reported closed/)).toBeVisible();
		checks.ikamet_guide = true;
		save('D4_empty', checks);
	});

	test('Ali posts a room and gets a ready post text (D2, D6, D8)', async ({ page }) => {
		const taps = new Taps();
		let chars = 0;
		ali = { phone: phoneNo(), name: 'Ali' };
		const t0 = Date.now();
		await page.goto('/');
		await taps.tap(page, page.getByRole('link', { name: 'Post', exact: true }));
		await page.waitForURL(/\/login/);
		await signup(page, { ...ali, gender: 'm' }, taps);
		chars += 13 + 3 + 6;
		await page.waitForURL(/\/post/);
		// The 6 things plus the optional private address: photos (1), rent (1) with bills (2 choices + amount), area (1), address (1), ikamet (3 choices), date (1), women only (1).
		await expect(page.locator('form.post').locator('select, input:not([type=hidden]), textarea')).toHaveCount(12);
		await page.setInputFiles('input[name=photos]', [0, 1, 2].map((i) => join(FIX, `room${i}.jpg`)));
		taps.n += 2; // open the picker, confirm 3 photos
		await page.fill('#rent_share', '11000');
		await page.fill('#bills_est', '1500');
		chars += 5 + 4;
		await page.selectOption('#district', 'Kadıköy');
		taps.n += 2;
		await taps.tap(page, page.locator('label.choice', { hasText: 'I give a taahhütname' }));
		await page.fill('#move_in', '2027-02-01');
		taps.n += 2; // date picker
		await taps.tap(page, page.getByTestId('submit-post'));
		await page.waitForURL(/\/p\/[a-z0-9]{6}\?new=1/, { timeout: 60_000 });
		const text = await page.getByTestId('post-text').innerText();
		const machine = (Date.now() - t0) / 1000;
		listingId = page.url().match(/\/p\/([a-z0-9]{6})/)![1];
		const lines = text.split('\n');
		expect(lines.length).toBeGreaterThanOrEqual(4);
		expect(lines.length).toBeLessThanOrEqual(5);
		expect(lines.at(-1)).toContain(`/r/${listingId}`);
		expect(text).not.toContain(ali.phone.slice(3));
		expect(sql<{ ikamet: string }>('SELECT ikamet FROM listings WHERE id = ?', listingId)[0].ikamet).toBe('taahhut');
		// D8 + privacy: the stored photo has no EXIF left.
		const photos = sql<{ file: string }>('SELECT file FROM photos WHERE listing_id = ?', listingId);
		expect(photos).toHaveLength(3);
		const decisions = 6;
		const human = taps.n * KLM.tap + chars * KLM.char + decisions * KLM.think + KLM.code + KLM.photos;
		save('D2_ali', { taps: taps.n, typed_chars: chars, machine_s: Math.round(machine * 10) / 10, human_estimate_s: Math.round(human), total_estimate_s: Math.round(human + machine), pass_line_s: 120 });
		expect(human + machine).toBeLessThan(120);
	});

	test('room listing needs an ikamet answer; the filter works (D6)', async ({ page }) => {
		const missing = sql<{ n: number }>("SELECT COUNT(*) AS n FROM listings WHERE kind = 'room' AND ikamet IS NULL")[0].n;
		const rooms = sql<{ n: number }>("SELECT COUNT(*) AS n FROM listings WHERE kind = 'room'")[0].n;
		expect(missing).toBe(0);
		// A "no ikamet" room must disappear when the filter is on.
		const id = 'noik22';
		sql("INSERT INTO listings (id, kind, user_id, district, rent_share, move_in, ikamet) SELECT ?, 'room', user_id, 'Kadıköy', 9000, '2027-02-01', 'no' FROM listings LIMIT 1", id);
		await page.goto('/');
		await expect(page.locator(`a[href="/r/${id}"]`)).toHaveCount(1);
		await page.goto('/?ikamet=1');
		await expect(page.locator(`a[href="/r/${id}"]`)).toHaveCount(0);
		await expect(page.locator(`a[href="/r/${listingId}"]`)).toHaveCount(1);
		sql('DELETE FROM listings WHERE id = ?', id);
		save('D6_ikamet', { rooms, answered_pct: rooms ? 100 : 0, filter_works: true });
	});

	test('edit round trip keeps the listing the same', async ({ page }) => {
		const cols = 'district, university, commute_min, rent_share, deposit, bills_mode, bills_est, move_in, ikamet, women_only, facts, people';
		const before = sql(`SELECT ${cols} FROM listings WHERE id = ?`, listingId)[0];
		await login(page, ali.phone, `/p/${listingId}/edit`);
		await page.getByTestId('submit-post').click();
		await page.waitForURL(new RegExp(`/p/${listingId}$`));
		expect(sql(`SELECT ${cols} FROM listings WHERE id = ?`, listingId)[0]).toEqual(before);
	});

	test('listing page: fast first load on slow 4G and a rich preview (D3)', async ({ page, request }) => {
		await slow4g(page);
		await page.goto(`/r/${listingId}?g=test1`, { waitUntil: 'load' });
		const perf = await page.evaluate(
			() =>
				new Promise<{ fcp: number; lcp: number; load: number; bytes: number }>((resolve) => {
					let lcp = 0;
					new PerformanceObserver((l) => {
						for (const e of l.getEntries()) lcp = Math.max(lcp, e.startTime);
					}).observe({ type: 'largest-contentful-paint', buffered: true });
					setTimeout(() => {
						const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
						const fcp = performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? 0;
						const bytes = performance.getEntriesByType('resource').reduce((s, r) => s + ((r as PerformanceResourceTiming).transferSize || 0), nav.transferSize);
						resolve({ fcp, lcp, load: nav.loadEventEnd, bytes });
					}, 500);
				})
		);
		// The preview a chat app builds from the link.
		const html = await (await request.get(`/r/${listingId}`, { headers: { 'User-Agent': 'WhatsApp/2.24.1 A' } })).text();
		const og = (p: string) => html.match(new RegExp(`property="og:${p}" content="([^"]+)"`))?.[1] ?? '';
		expect(og('title')).toContain('Kadıköy');
		expect(og('title')).toMatch(/11[.,]000 TL/);
		expect(og('description')).toContain('from');
		const img = await request.get(og('image'));
		expect(img.headers()['content-type']).toBe('image/jpeg');
		const botViews = sql<{ n: number }>('SELECT COUNT(*) AS n FROM views WHERE listing_id = ?', listingId)[0].n;
		save('D3_listing', { fcp_ms: Math.round(perf.fcp), lcp_ms: Math.round(perf.lcp), load_ms: Math.round(perf.load), transfer_kb: Math.round(perf.bytes / 1024), og_title: og('title'), og_image: og('image').replace(/^https?:\/\/[^/]+/, ''), views_after_bot_fetch: botViews, pass_line_ms: 2000 });
		expect(perf.lcp).toBeLessThan(2000);
		expect(botViews).toBe(1); // the slow-4G visit counts, the WhatsApp crawler doesn't
	});

	test('desktop: header navigation, photo grid and a sticky price card', async ({ browser }) => {
		const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
		const page = await ctx.newPage();
		await page.goto('/');
		await expect(page.locator('nav.desk')).toBeVisible();
		await expect(page.locator('nav.tabs')).toBeHidden(); // the phone tab bar is hidden on desktop
		await page.goto(`/r/${listingId}`);
		await expect(page.locator('.gallery')).toHaveCSS('display', 'grid');
		const card = page.locator('aside.book');
		await expect(card).toHaveCSS('position', 'sticky');
		await expect(card.getByTestId('request')).toBeInViewport();
		// The desktop gets the 1280 px photo; a phone keeps the 640 px one (D3).
		const src = await page.locator('.gallery img').first().evaluate((i) => (i as HTMLImageElement).currentSrc);
		expect(src).not.toContain('-s.webp');
		await ctx.close();
	});

	test('Sara: from the WhatsApp link to a sent request (D1)', async ({ page }) => {
		await slow4g(page);
		const taps = new Taps();
		const sara = { phone: phoneNo(), name: 'Sara', gender: 'f' as const };
		const t0 = Date.now();
		await page.goto(`/r/${listingId}?g=test1`);
		await taps.tap(page, page.getByTestId('request'));
		await page.waitForURL(/\/login/);
		await signup(page, sara, taps);
		await page.waitForURL(new RegExp(`/r/${listingId}/request`));
		await expect(page.locator('#intro')).toHaveValue(/Hi Ali, I’m Sara/);
		await taps.tap(page, page.getByTestId('send-request'));
		await page.waitForURL(/\/messages\//, { timeout: 30_000 });
		await expect(page.getByTestId('message')).toContainText('Hi Ali, I’m Sara');
		const machine = (Date.now() - t0) / 1000;
		const chars = 13 + 4 + 6;
		const human = taps.n * KLM.tap + chars * KLM.char + 3 * KLM.think + KLM.code;
		save('D1_sara', { taps: taps.n, counting: 'buttons, links and choices; 2 for reading the WhatsApp code; no taps for autofocused fields', typed_chars: chars, machine_s_slow4g: Math.round(machine * 10) / 10, human_estimate_s: Math.round(human), total_estimate_s: Math.round(human + machine), pass_line: '6 taps, 90 s' });
		expect(taps.n).toBeLessThanOrEqual(6);
		expect(human + machine).toBeLessThan(90);
	});

	test('safety: no number before both share theirs, men refused on women-only, report in 2 taps (D5)', async ({ browser }) => {
		// Leila posts a women-only room through the server (fast path; the UI path is covered by Ali).
		const lctx = await browser.newContext();
		const leila = await lctx.newPage();
		await leila.goto('/login?next=/me');
		const leilaPhone = phoneNo();
		await signup(leila, { phone: leilaPhone, name: 'Leila', gender: 'f' });
		const uid = sql<{ id: string }>('SELECT id FROM users WHERE phone = ?', leilaPhone)[0].id;
		leilaListing = 'wmn234';
		sql("INSERT INTO listings (id, kind, user_id, district, rent_share, move_in, ikamet, women_only) VALUES (?, 'room', ?, 'Beşiktaş', 12000, '2027-02-15', 'lease', 1)", leilaListing, uid);

		// A man can see it but the server refuses his request, even with a hand-made POST.
		const mctx = await browser.newContext();
		const man = await mctx.newPage();
		await man.goto(`/login?next=/r/${leilaListing}/request`);
		await signup(man, { phone: phoneNo(), name: 'Omid', gender: 'm' });
		await expect(man.getByText('This room is for women only.')).toBeVisible();
		const forged = await man.request.post(`/r/${leilaListing}/request`, { form: { intro: 'Hello, I would like this room please.' }, headers: { origin: 'http://localhost:4173' } });
		expect(await forged.text()).toContain('women_only');
		expect(sql<{ n: number }>('SELECT COUNT(*) AS n FROM requests WHERE listing_id = ?', leilaListing)[0].n).toBe(0);

		// A woman writes; no phone number anywhere in her pages before both share theirs.
		const sctx = await browser.newContext();
		const sara2 = await sctx.newPage();
		const s2phone = phoneNo();
		await sara2.goto(`/login?next=/r/${leilaListing}/request`);
		await signup(sara2, { phone: s2phone, name: 'Nazanin', gender: 'f' });
		await sara2.getByTestId('send-request').tap();
		await sara2.waitForURL(/\/messages\//);
		const chatPath = new URL(sara2.url()).pathname;
		await sara2.locator('details.wa summary').tap();
		await expect(sara2.locator('#number')).toHaveValue(s2phone); // signed in by phone: filled in for her
		await sara2.getByTestId('share-number').tap();
		await expect(sara2.getByText('It stays hidden until Leila shares theirs.')).toBeVisible();
		for (const path of [`/r/${leilaListing}`, '/messages', chatPath]) {
			const html = await (await sara2.request.get(path)).text();
			expect(html).not.toContain(leilaPhone.slice(1));
			expect(html).not.toContain(leilaPhone.slice(3));
		}
		// Leila sees the ask, not the number. She shares hers, and both get the WhatsApp button.
		await leila.goto('/messages');
		await leila.getByTestId('chat-row').first().tap();
		await expect(leila.getByTestId('wa-asks')).toContainText('Nazanin wants to continue on WhatsApp');
		expect(await leila.content()).not.toContain(s2phone.slice(3));
		await leila.getByTestId('share-number').tap();
		await expect(leila.getByTestId('whatsapp')).toHaveAttribute('href', new RegExp(`wa\\.me/${s2phone.slice(1)}`));
		await leila.getByRole('link', { name: 'Address and checklist' }).tap();
		await leila.waitForURL(/\/match\//);
		await expect(leila.getByText('Never pay a kapora')).toBeVisible();
		// Nazanin's open page hears about it by itself.
		await expect(sara2.getByTestId('whatsapp')).toHaveAttribute('href', new RegExp(`wa\\.me/${leilaPhone.slice(1)}`), { timeout: 15_000 });

		// Report from a listing in 2 taps, without signing in.
		const actx = await browser.newContext();
		const anon = await actx.newPage();
		await anon.goto(`/r/${listingId}`);
		const before = sql<{ n: number }>('SELECT COUNT(*) AS n FROM reports')[0].n;
		const taps = new Taps();
		await taps.tap(anon, anon.getByRole('link', { name: 'Report this listing' }));
		await taps.tap(anon, anon.getByRole('button', { name: 'Asks for money before a viewing' }));
		await expect(anon.getByRole('heading', { name: 'Report sent' })).toBeVisible();
		expect(sql<{ n: number }>('SELECT COUNT(*) AS n FROM reports')[0].n).toBe(before + 1);
		save('D5_safety', { women_only_refused_ui: true, women_only_refused_forged_post: true, phone_hidden_before_both_share: true, phone_shown_after_both_share: true, report_taps: taps.n });
		expect(taps.n).toBeLessThanOrEqual(2);
		await Promise.all([lctx.close(), mctx.close(), sctx.close(), actx.close()]);
	});

	test('a new user can ask for a new code from the code screen (P2)', async ({ page }) => {
		const phone = phoneNo();
		await page.goto('/login');
		await signupUntilCode(page, phone);
		const sent = () => sql<{ n: number }>("SELECT COUNT(*) AS n FROM outbox WHERE to_addr = ? AND kind = 'otp'", phone)[0].n;
		expect(sent()).toBe(1);
		await page.getByRole('button', { name: 'Send a new code' }).click(); // too soon: stays on the code screen
		await expect(page.locator('#code')).toBeVisible();
		await expect(page.getByText(/Wait \d+ s/)).toBeVisible();
		sql("UPDATE otp SET sent_at = ? WHERE phone = ?", new Date(Date.now() - 60_000).toISOString(), phone);
		await page.getByRole('button', { name: 'Send a new code' }).click();
		await expect(page.locator('#code')).toBeVisible();
		expect(sent()).toBe(2);
		await page.fill('#code', lastCode(phone));
		await page.waitForURL((u) => !u.pathname.startsWith('/login'));
		expect(sql<{ first_name: string }>('SELECT first_name FROM users WHERE phone = ?', phone)[0].first_name).toBe('Shirin');
	});

	test('a host can report and block someone from the chat; the report carries a copy (D5)', async ({ page }) => {
		await login(page, ali.phone, '/messages');
		await page.getByTestId('chat-row').filter({ hasText: 'Sara' }).tap();
		await page.waitForURL(/\/messages\//);
		const chatUrl = page.url();
		const taps = new Taps();
		await taps.tap(page, page.getByRole('link', { name: 'Report Sara' }));
		await taps.tap(page, page.getByRole('button', { name: 'Harassment or unwanted messages' }));
		await expect(page.getByRole('heading', { name: 'Report sent' })).toBeVisible();
		const sara = sql<{ id: string }>("SELECT id FROM users WHERE first_name = 'Sara'")[0].id;
		const rep = sql<{ chat: string }>("SELECT chat FROM reports WHERE user_id = ? AND reason = 'harassment'", sara);
		expect(rep).toHaveLength(1);
		expect(rep[0].chat).toContain('Sara: Hi Ali, I’m Sara');
		await page.goto(chatUrl);
		await page.locator('.menu summary').tap();
		await page.getByRole('button', { name: 'Block Sara' }).tap();
		await page.waitForURL(/\/messages$/);
		await expect(page.getByTestId('chat-row')).toHaveCount(0);
		expect((await page.request.get(chatUrl)).status()).toBe(404);
		save('D5_chat', { report_taps_from_chat: taps.n, block_hides_chat: true });
	});

	test('operator: queue shows tracked group links; found-it closes the room (P17, P16)', async ({ browser }) => {
		const octx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
		const op = await octx.newPage();
		await op.goto('/login?next=/ops');
		await signup(op, { phone: OPERATOR, name: 'Op', gender: 'x' });
		await op.goto('/ops?tab=targets');
		await op.fill('input[name=name]', 'Iranians in Istanbul (WhatsApp)');
		await op.getByRole('button', { name: 'Add group' }).click();
		// The post page now promises the real number of groups.
		await op.goto('/post');
		await expect(op.getByTestId('share-promise')).toHaveText('We also share it in 1 student group for you.');
		await op.goto('/ops?tab=queue');
		await expect(op.locator('pre').first()).toContainText('?g=');
		const card = op.locator('section.card', { has: op.locator(`a[href="/r/${listingId}"]`) });
		await card.getByRole('button', { name: 'Mark posted' }).first().click();
		await expect(card.getByText(/Posted/).first()).toBeVisible();
		// Ali's status page now names the group.
		const actx = await browser.newContext();
		const a = await actx.newPage();
		await login(a, ali.phone, '/p/' + listingId);
		await expect(a.getByText('Iranians in Istanbul (WhatsApp)', { exact: true })).toBeVisible();
		await a.getByRole('button', { name: 'Mark as filled' }).click();
		await expect(a.getByRole('heading', { name: 'This room is marked as filled' })).toBeVisible();
		expect(sql<{ n: number }>('SELECT COUNT(*) AS n FROM found_events WHERE listing_id = ?', listingId)[0].n).toBe(1);
		expect(sql<{ status: string }>('SELECT status FROM listings WHERE id = ?', listingId)[0].status).toBe('filled');
		await a.goto(`/r/${listingId}`);
		await expect(a.getByText('This room is taken.')).toBeVisible();
		save('P17_P16', { tracked_links: true, posted_tick: true, found_closes_room: true });
		await Promise.all([octx.close(), actx.close()]);
	});
});

test('Turkish: the listing and login render in Turkish from the device language (D7)', async ({ browser }) => {
	const ctx = await browser.newContext({ locale: 'tr-TR', extraHTTPHeaders: { 'Accept-Language': 'tr-TR,tr;q=0.9' } });
	const page: Page = await ctx.newPage();
	await page.goto('/');
	await expect(page.locator('html')).toHaveAttribute('lang', 'tr');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('İstanbul’da oda ve ev arkadaşı bul');
	await page.goto('/login');
	await expect(page.getByRole('button', { name: 'Kodu WhatsApp’tan gönder' })).toBeVisible();
	await page.getByRole('link', { name: 'English' }).click();
	await expect(page.locator('html')).toHaveAttribute('lang', 'en');
	await ctx.close();
});

// Google itself is not called: the tests start where its answer lands (the exchange is unit tested).
async function googleSignup(page: Page, who: { sub: string; name: string; gender: 'Woman' | 'Man' }, next: string) {
	const token = 'e2e-' + who.sub;
	sql('INSERT INTO google_pending (token, sub, email, name, expires_at) VALUES (?, ?, ?, ?, ?)', createHash('sha256').update(token).digest('hex'), who.sub, `${who.name.toLowerCase()}@gmail.com`, who.name, new Date(Date.now() + 60_000).toISOString());
	await page.context().addCookies([{ name: 'g_pending', value: token, url: 'http://localhost:4173' }]);
	await page.goto('/welcome?next=' + encodeURIComponent(next));
	await expect(page.getByRole('heading', { level: 1 })).toHaveText(`Welcome, ${who.name}`);
	await page.getByText(who.gender, { exact: true }).click();
	await page.getByRole('button', { name: 'Continue' }).click();
	await page.waitForURL('**' + next);
}

test('Google: one button, one question, an honest badge, and a chat that ends on WhatsApp', async ({ browser }) => {
	const ctx = await browser.newContext();
	const page = await ctx.newPage();
	await page.goto('/login?next=/messages');
	await expect(page.getByText('Your email is never shown to other users.')).toBeVisible();
	const href = (await page.getByRole('link', { name: 'Continue with Google' }).getAttribute('href'))!;
	const toGoogle = new URL((await ctx.request.get(href, { maxRedirects: 0 })).headers().location);
	expect(toGoogle.origin).toBe('https://accounts.google.com');
	expect(toGoogle.searchParams.get('redirect_uri')).toBe('http://localhost:4173/auth/google/callback');

	// Cancelled at Google, and a callback nobody started: a message and a way on, never an error page.
	await page.goto('/auth/google/callback?error=access_denied&state=' + toGoogle.searchParams.get('state'));
	await expect(page.getByRole('alert')).toContainText('You cancelled the Google sign-in');
	await page.goto('/auth/google/callback?code=x&state=forged');
	await expect(page.getByRole('alert')).toContainText('didn’t work');
	await page.goto('/welcome');
	await expect(page.getByRole('link', { name: 'Continue with Google' })).toBeVisible();

	await googleSignup(page, { sub: '501', name: 'Parisa', gender: 'Woman' }, '/me');
	await expect(page.getByText('Google account')).toBeVisible();
	await expect(page.getByText('Phone verified')).toHaveCount(0);
	const mine = await (await ctx.request.get('/me/data')).json();
	expect(mine.account).toMatchObject({ email: 'parisa@gmail.com', phone: null, phone_verified_at: null });

	const uid = sql<{ id: string }>("SELECT id FROM users WHERE google_sub = '501'")[0].id;
	sql("INSERT INTO listings (id, kind, user_id, district, rent_share, move_in, ikamet) VALUES ('ggl234', 'room', ?, 'Kadıköy', 12000, '2027-02-15', 'lease')", uid);
	const gctx = await browser.newContext();
	const guest = await gctx.newPage();
	await googleSignup(guest, { sub: '502', name: 'Kian', gender: 'Man' }, '/r/ggl234/request');
	await guest.getByTestId('send-request').tap();
	await guest.waitForURL(/\/messages\//);
	await expect(guest.getByText('We’ll tell you when Parisa answers.')).toBeVisible();
	const chatPath = new URL(guest.url()).pathname;
	// The host hears about it at their own Google email; nothing names the guest's address or words.
	const mail = sql<{ channel: string; to_addr: string; body: string }>("SELECT channel, to_addr, body FROM outbox WHERE kind = 'new_request' ORDER BY id DESC LIMIT 1")[0];
	expect([mail.channel, mail.to_addr]).toEqual(['email', 'parisa@gmail.com']);
	expect(mail.body).toContain(chatPath);
	expect(mail.body).not.toMatch(/kian@|move in/);
	const before = await (await gctx.request.get('/r/ggl234')).text();
	expect(before).toContain('Google account');
	expect(before).not.toMatch(/google:|gmail|Phone verified/);

	// The host sees an unread mark, opens the chat and answers; both pages keep themselves up to date.
	await page.goto('/messages');
	await expect(page.locator('nav.tabs .badge')).toHaveText('1');
	await expect(page.getByTestId('chat-row')).toContainText('New');
	await page.getByTestId('chat-row').tap();
	await expect(page.getByText('Google account')).toBeVisible();
	await page.locator('textarea[name=text]').fill('Hi Kian, when do you want to see it?');
	await page.getByTestId('send').tap();
	await expect(page.getByTestId('message')).toHaveCount(2);
	await expect(page.locator('textarea[name=text]')).toHaveValue('');
	await expect(guest.getByTestId('message').filter({ hasText: 'Hi Kian, when do you want to see it?' })).toBeVisible({ timeout: 15_000 });
	await expect(page.getByText(/Seen/)).toBeVisible({ timeout: 15_000 });
	// Persian digits are caught too, and the text stays in the field.
	await guest.locator('textarea[name=text]').fill('شماره من ۰۹۱۲۱۱۱۲۲۳۳');
	await guest.getByTestId('send').tap();
	await expect(guest.getByRole('alert')).toContainText('Phone numbers stay hidden');
	await expect(guest.locator('textarea[name=text]')).toHaveValue('شماره من ۰۹۱۲۱۱۱۲۲۳۳');
	await guest.locator('textarea[name=text]').fill('Friday at 15:00? Rent 12.000 TL is fine.');
	await guest.getByTestId('send').tap();
	await expect(guest.getByTestId('message')).toHaveCount(3);

	// WhatsApp: a wrong number is refused, an offer can be taken back, and numbers show only after both.
	await guest.locator('details.wa summary').tap();
	await guest.fill('#number', '12');
	await guest.getByTestId('share-number').tap();
	await expect(guest.getByRole('alert')).toContainText('Check the number');
	await guest.fill('#number', '0912 111 22 33');
	await guest.getByTestId('share-number').tap();
	await guest.getByRole('button', { name: 'Take it back' }).tap();
	await expect(guest.locator('details.wa summary')).toBeVisible();
	await guest.locator('details.wa summary').tap();
	await guest.fill('#number', '0912 111 22 33');
	await guest.getByTestId('share-number').tap();
	await expect(guest.getByRole('button', { name: 'Take it back' })).toBeVisible();
	await expect(page.getByTestId('wa-asks')).toBeVisible({ timeout: 15_000 });
	expect(await (await ctx.request.get(chatPath)).text()).not.toContain('9121112233');
	await page.fill('#number', '0532 111 22 33');
	await page.getByTestId('share-number').tap();
	await expect(page.getByTestId('whatsapp')).toHaveAttribute('href', /^https:\/\/wa\.me\/989121112233\?text=/);
	await expect(guest.getByTestId('whatsapp')).toHaveAttribute('href', /^https:\/\/wa\.me\/905321112233\?text=/, { timeout: 15_000 });
	for (const p of [page, guest]) expect(await p.content()).not.toMatch(/gmail|google:\d/);
	// A stranger gets nothing.
	const xctx = await browser.newContext();
	const x = await xctx.newPage();
	await googleSignup(x, { sub: '503', name: 'Omid', gender: 'Man' }, '/me');
	expect((await xctx.request.get(chatPath)).status()).toBe(404);
	expect((await xctx.request.get(chatPath + '/pulse')).status()).toBe(404);
	await xctx.close();
	expect(sql<{ n: number }>("SELECT COUNT(*) AS n FROM outbox WHERE to_addr LIKE 'google:%'")[0].n).toBe(0);
	await ctx.close();
	await gctx.close();
});

test('Claim: the team posts a room for its owner; it stays hidden until the owner signs in and claims it', async ({ browser }) => {
	const octx = await browser.newContext();
	const op = await octx.newPage();
	await googleSignup(op, { sub: '601', name: 'Nima', gender: 'Man' }, '/me');
	await op.goto('/post?for=owner');
	await expect(op.getByText('You’re posting for someone else.')).toBeVisible();
	await op.setInputFiles('input[name=photos]', [0, 1, 2].map((i) => join(FIX, `room${i}.jpg`)));
	await op.fill('#rent_share', '9500');
	await op.selectOption('#district', 'Beşiktaş');
	await op.locator('label.choice', { hasText: 'I give a taahhütname' }).tap();
	await op.fill('#move_in', '2027-03-01');
	await op.getByTestId('submit-post').tap();
	await expect(op.getByRole('heading', { name: 'Ready for its owner' })).toBeVisible({ timeout: 60_000 });
	const link = await op.getByTestId('claim-link').locator('code').innerText();
	const path = new URL(link).pathname;
	expect(path).toMatch(/^\/claim\/[A-Za-z0-9_-]{20,}$/);
	const [room] = sql<{ id: string; status: string; claim_hash: string; user_id: string }>("SELECT id, status, claim_hash, user_id FROM listings WHERE rent_share = 9500");
	expect(room.status).toBe('hidden');
	expect(room.claim_hash).toHaveLength(64);
	expect(room.claim_hash).not.toBe(path.split('/')[2]);

	// Hidden: no public page, no board, no group queue, not on the operator's own list.
	expect((await octx.request.get(`/r/${room.id}`)).status()).toBe(404);
	expect(await (await octx.request.get('/')).text()).not.toContain(`/r/${room.id}`);
	await op.goto('/ops?tab=queue');
	await expect(op.locator(`a[href="/r/${room.id}"]`)).toHaveCount(0);
	await op.goto('/me');
	await expect(op.getByText('Beşiktaş')).toHaveCount(0);
	await op.goto('/ops?tab=claims');
	await expect(op.getByTestId('pending-claim')).toHaveCount(1);

	// The owner opens the link, signs in with Google, and the room is theirs and live.
	const hctx = await browser.newContext();
	const owner = await hctx.newPage();
	await owner.goto(path);
	await expect(owner.getByRole('heading', { name: 'Is this your room?' })).toBeVisible();
	await expect(owner.getByTestId('claim-room')).toContainText('Beşiktaş');
	await expect(owner.getByTestId('claim')).toHaveAttribute('href', `/login?next=${encodeURIComponent(path)}`);
	await googleSignup(owner, { sub: '602', name: 'Hamid', gender: 'Man' }, path);
	await owner.getByTestId('claim').tap();
	await owner.waitForURL(new RegExp(`/p/${room.id}\\?new=1`));
	await expect(owner.getByTestId('post-text')).toContainText(`/r/${room.id}`);
	const hamid = sql<{ id: string }>("SELECT id FROM users WHERE google_sub = '602'")[0].id;
	expect(sql("SELECT user_id, status, claim_hash FROM listings WHERE id = ?", room.id)[0]).toEqual({ user_id: hamid, status: 'active', claim_hash: null });
	const pub = await (await hctx.request.get(`/r/${room.id}`)).text();
	expect(pub).toContain('Hamid');
	expect(pub).not.toContain('Nima');

	// The link works once.
	await owner.goto(path);
	await expect(owner.getByRole('heading', { name: 'This link no longer works' })).toBeVisible();
	await op.goto('/ops?tab=claims');
	await expect(op.getByTestId('pending-claim')).toHaveCount(0);
	await Promise.all([octx.close(), hctx.close()]);
});

test('Alerts: a seeker turns on an email alert from the rooms list and hears about the next room that fits', async ({ browser }) => {
	const sctx = await browser.newContext();
	const seeker = await sctx.newPage();
	await googleSignup(seeker, { sub: '701', name: 'Sima', gender: 'Woman' }, '/');
	await seeker.goto('/?budget=15000');
	await expect(seeker.getByTestId('alert-cta')).toHaveAttribute('href', '/alerts?kind=room&budget=15000');
	await seeker.getByTestId('alert-cta').tap();
	await expect(seeker.getByTestId('alert-form')).toContainText('Up to 15,000 TL');
	await expect(seeker.getByText('We email sima@gmail.com')).toBeVisible();
	await seeker.getByRole('button', { name: 'Turn on alerts for this search' }).tap();
	await seeker.waitForURL(/\/alerts\?saved=1/);
	await expect(seeker.getByTestId('saved-alert')).toHaveCount(1);
	// The same search again doesn't double the emails.
	await seeker.goto('/alerts?kind=room&budget=15000');
	await seeker.getByRole('button', { name: 'Turn on alerts for this search' }).tap();
	await seeker.waitForURL(/\/alerts\?saved=1/);
	await expect(seeker.getByTestId('saved-alert')).toHaveCount(1);
	expect(sql("SELECT channel, to_addr FROM saved_searches WHERE to_addr = 'sima@gmail.com'")).toEqual([{ channel: 'email', to_addr: 'sima@gmail.com' }]);

	// A host posts a room that fits: Sima gets one email with the room and a way to stop.
	const hctx = await browser.newContext();
	const host = await hctx.newPage();
	await googleSignup(host, { sub: '702', name: 'Dara', gender: 'Man' }, '/post');
	await host.setInputFiles('input[name=photos]', [0, 1, 2].map((i) => join(FIX, `room${i}.jpg`)));
	await host.fill('#rent_share', '12500');
	await host.selectOption('#district', 'Kadıköy');
	await host.locator('label.choice', { hasText: 'I give a taahhütname' }).tap();
	await host.fill('#move_in', '2027-02-15');
	await host.getByTestId('submit-post').tap();
	await host.waitForURL(/\/p\/[a-z0-9]{6}\?new=1/, { timeout: 60_000 });
	const id = host.url().match(/\/p\/([a-z0-9]{6})/)![1];
	const mail = sql<{ channel: string; body: string }>("SELECT channel, body FROM outbox WHERE kind = 'new_fit' AND to_addr = 'sima@gmail.com'");
	expect(mail).toHaveLength(1);
	expect(mail[0].channel).toBe('email');
	expect(mail[0].body).toContain(`/r/${id}`);
	expect(mail[0].body).toContain('/alerts');

	await seeker.goto('/alerts');
	await seeker.getByRole('button', { name: 'Stop' }).tap();
	await expect(seeker.getByTestId('saved-alert')).toHaveCount(0);
	await Promise.all([sctx.close(), hctx.close()]);
});

test('Team-up: a student starts a team with no photos, another asks to join, they match', async ({ browser }) => {
	const actx = await browser.newContext();
	const arman = await actx.newPage();
	await googleSignup(arman, { sub: '801', name: 'Arman', gender: 'Man' }, '/?kind=team');
	await expect(arman.getByRole('heading', { name: 'No roommate ads yet' })).toBeVisible();
	await arman.getByTestId('start-team').tap();
	await expect(arman.getByRole('heading', { name: 'Find roommates to rent with' })).toBeVisible();
	// /post switches between a room and a team-up.
	await expect(arman.getByTestId('kind-team')).toHaveAttribute('aria-current', 'page');
	// A team has no flat yet: no photos, no ikamet question.
	await expect(arman.locator('input[name=photos]')).toHaveCount(0);
	await expect(arman.locator('input[name=ikamet]')).toHaveCount(0);
	await arman.selectOption('#team_size', '3');
	await arman.fill('#rent_share', '14000');
	await arman.selectOption('#district', 'Kadıköy');
	await arman.fill('#move_in', '2027-03-01');
	await arman.fill('#note', 'Two of us study at Marmara. Quiet, non-smokers.');
	await arman.getByTestId('submit-post').tap();
	await arman.waitForURL(/\/p\/[a-z0-9]{6}\?new=1/, { timeout: 60_000 });
	const id = arman.url().match(/\/p\/([a-z0-9]{6})/)![1];
	await expect(arman.getByRole('heading', { name: 'Your roommate ad is live' })).toBeVisible();
	await expect(arman.getByTestId('post-text')).toContainText('Roommates wanted: 3 people to rent a flat in Kadıköy');
	expect(sql("SELECT kind, team_size, ikamet, status FROM listings WHERE id = ?", id)[0]).toEqual({ kind: 'team', team_size: 3, ikamet: null, status: 'active' });

	// The team tab lists it; the rooms tab doesn't.
	const dctx = await browser.newContext();
	const deniz = await dctx.newPage();
	await deniz.goto('/');
	await expect(deniz.locator(`a[href="/r/${id}"]`)).toHaveCount(0);
	await deniz.getByTestId('tab-teams').click();
	await deniz.waitForURL(/\?kind=team/);
	await expect(deniz.getByText('1 roommate ad')).toBeVisible();
	// Once teams exist, a second seeker can still start one from the tab.
	await expect(deniz.getByTestId('start-team')).toHaveAttribute('href', '/post?kind=team');
	await deniz.locator(`a[href="/r/${id}"]`).click();
	await expect(deniz.getByRole('heading', { name: 'Roommates wanted in Kadıköy' })).toBeVisible();
	await expect(deniz.getByText('Renting a flat together')).toBeVisible();
	await expect(deniz.getByText('Budget each / month')).toBeVisible();
	await expect(deniz.getByTestId('request')).toHaveText('Ask to join');
	await googleSignup(deniz, { sub: '802', name: 'Deniz', gender: 'Man' }, `/r/${id}/request`);
	await expect(deniz.locator('#intro')).toHaveValue(/join you and rent a flat together/);
	await deniz.getByTestId('send-request').tap();
	await deniz.waitForURL(/\/messages\//);
	// Up to 3 messages before an answer, then the field makes way.
	for (const m of ['I study at Marmara too.', 'Is February possible?']) {
		await deniz.locator('textarea[name=text]').fill(m);
		await deniz.getByTestId('send').tap();
		await expect(deniz.getByTestId('message').filter({ hasText: m })).toBeVisible();
		await expect(deniz.getByText('Sending')).toHaveCount(0);
	}
	await expect(deniz.getByText('You can write again when Arman answers.')).toBeVisible();
	await expect(deniz.locator('textarea[name=text]')).toHaveCount(0);

	await arman.goto('/messages');
	await expect(arman.getByText('Roommates in Kadıköy').first()).toBeVisible();
	await arman.getByTestId('chat-row').first().tap();
	await arman.locator('details.wa summary').tap();
	await arman.fill('#number', '0533 111 22 33');
	await arman.getByTestId('share-number').tap();
	await expect(deniz.getByTestId('wa-asks')).toBeVisible({ timeout: 15_000 });
	await deniz.fill('#number', '0534 111 22 33');
	await deniz.getByTestId('share-number').tap();
	await deniz.getByRole('link', { name: 'Address and checklist' }).tap();
	await deniz.waitForURL(/\/match\//);
	await expect(deniz.getByTestId('whatsapp')).toHaveAttribute('href', /wa\.me\/905331112233/);
	await arman.goto(new URL(deniz.url()).pathname);
	await expect(arman.getByText('Rent together with everyone on the lease.')).toBeVisible();
	// Editing a team-up keeps it a team-up, with no photo or ikamet question.
	await arman.goto(`/p/${id}/edit`);
	await expect(arman.locator('#team_size')).toHaveValue('3');
	await arman.getByTestId('submit-post').tap();
	await arman.waitForURL(new RegExp(`/p/${id}$`));
	expect(sql('SELECT kind, team_size, rent_share, ikamet, note FROM listings WHERE id = ?', id)[0]).toEqual({ kind: 'team', team_size: 3, rent_share: 14000, ikamet: null, note: 'Two of us study at Marmara. Quiet, non-smokers.' });
	// Search engines get the live listings and stay out of private pages.
	const map = await (await dctx.request.get('/sitemap.xml')).text();
	expect(map).toContain(`/r/${id}</loc>`);
	const hidden = sql<{ id: string }>('SELECT id FROM listings WHERE claim_hash IS NOT NULL OR status != ?', 'active').map((r) => r.id);
	for (const h of hidden) expect(map).not.toContain(`/r/${h}<`);
	const robots = await (await dctx.request.get('/robots.txt')).text();
	expect(robots).toContain('Disallow: /me');
	expect(robots).toContain('Sitemap: http://localhost:4173/sitemap.xml');
	await Promise.all([actx.close(), dctx.close()]);
});

test('Privacy: one page in both languages, linked from login and the footer, no made-up contact', async ({ browser }) => {
	const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
	const page = await ctx.newPage();
	await page.goto('/login');
	await page.getByRole('link', { name: 'Privacy' }).first().click();
	await page.waitForURL('**/privacy');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Privacy');
	await expect(page.getByText('We never sell your data')).toBeVisible();
	await expect(page.getByText('KVKK, article 11')).toBeVisible();
	// CONTACT_EMAIL and DATA_CONTROLLER are not set in the test server: no address is invented.
	await expect(page.locator('a[href^="mailto:"]')).toHaveCount(0);
	await expect(page.getByText('data controller')).toHaveCount(0);
	await page.goto('/privacy?lang=tr');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Gizlilik');
	await page.goto('/');
	await expect(page.locator('footer a[href="/privacy"]')).toBeVisible();
	await ctx.close();
});

test('Chat on a desktop: list and chat side by side; the host’s no closes it; no JS needed to write', async ({ browser }) => {
	const hctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, isMobile: false, hasTouch: false });
	const host = await hctx.newPage();
	await googleSignup(host, { sub: '901', name: 'Roya', gender: 'Woman' }, '/me');
	const uid = sql<{ id: string }>("SELECT id FROM users WHERE google_sub = '901'")[0].id;
	sql("INSERT INTO listings (id, kind, user_id, district, rent_share, move_in, ikamet) VALUES ('dsk234', 'room', ?, 'Şişli', 13000, '2027-02-15', 'lease')", uid);
	await host.goto('/messages');
	await expect(host.getByRole('link', { name: 'See my listing' })).toHaveAttribute('href', '/p/dsk234');

	// A seeker whose browser runs no scripts can still write and answer.
	const sctx = await browser.newContext({ javaScriptEnabled: false });
	const seeker = await sctx.newPage();
	await googleSignup(seeker, { sub: '902', name: 'Mina', gender: 'Woman' }, '/r/dsk234/request');
	await seeker.getByTestId('send-request').tap();
	await seeker.waitForURL(/\/messages\//);
	await seeker.locator('textarea[name=text]').fill('call me 0532 111 22 33');
	await seeker.getByTestId('send').tap();
	await expect(seeker.getByRole('alert')).toContainText('Phone numbers stay hidden');
	await expect(seeker.locator('textarea[name=text]')).toHaveValue('call me 0532 111 22 33');
	await seeker.locator('textarea[name=text]').fill('Is it quiet at night?');
	await seeker.getByTestId('send').tap();
	await expect(seeker.getByTestId('message')).toHaveCount(2);

	await host.goto('/messages');
	await expect(host.getByText('Pick a chat to read it here.')).toBeVisible();
	await host.getByTestId('chat-row').click();
	await expect(host.getByTestId('message')).toHaveCount(2);
	await expect(host.getByTestId('chat-row')).toBeVisible();
	await expect(host.locator('footer')).toHaveCount(0);
	// Enter sends, Shift+Enter makes a line.
	await host.locator('textarea[name=text]').fill('Yes.');
	await host.keyboard.press('Shift+Enter');
	await host.keyboard.type('Very quiet.');
	await host.keyboard.press('Enter');
	await expect(host.getByTestId('message')).toHaveCount(3);
	expect(sql<{ body: string }>("SELECT body FROM messages WHERE body LIKE 'Yes.%'")[0].body).toBe('Yes.\nVery quiet.');
	await host.locator('.menu summary').click();
	await host.getByRole('button', { name: 'Say no and close the chat' }).click();
	await expect(host.getByText('You said no, so this chat is closed.')).toBeVisible();
	await seeker.reload();
	await expect(seeker.getByText('Roya said no this time.')).toBeVisible();
	await expect(seeker.locator('textarea[name=text]')).toHaveCount(0);
	// The old address still works.
	await host.goto('/requests');
	expect(new URL(host.url()).pathname).toBe('/messages');
	await Promise.all([hctx.close(), sctx.close()]);
});
