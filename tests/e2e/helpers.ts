import { DatabaseSync } from 'node:sqlite';
import { join } from 'node:path';
import type { Page, BrowserContext, CDPSession } from '@playwright/test';

export const DATA = join(process.cwd(), '.e2e', 'data');
export const FIX = join(process.cwd(), '.e2e', 'fixtures');

export function sql<T = Record<string, unknown>>(query: string, ...args: (string | number)[]): T[] {
	const db = new DatabaseSync(join(DATA, 'hamkhooneh.db'));
	try {
		return db.prepare(query).all(...args) as T[];
	} finally {
		db.close();
	}
}

export function lastCode(phone: string): string {
	const row = sql<{ body: string }>("SELECT body FROM outbox WHERE to_addr = ? AND kind = 'otp' ORDER BY id DESC LIMIT 1", phone)[0];
	return row.body.match(/\d{6}/)![0];
}

let n = 0;
export function phoneNo(): string {
	n++;
	return `+90532${String(Date.now() % 100000).padStart(5, '0')}${String(n).padStart(2, '0')}`;
}

// Chrome DevTools "Slow 4G" as used by Lighthouse mobile: 150 ms RTT, 1.6 Mbps down,
// 750 kbps up, plus 4x CPU slowdown for a mid-range Android phone.
export async function slow4g(page: Page): Promise<CDPSession> {
	const cdp = await page.context().newCDPSession(page);
	await cdp.send('Network.enable');
	await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 });
	await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
	return cdp;
}

// Counting rule for D1 and D2 (every thumb action except typing):
// - each tap on a button, link, choice tile or checkbox counts 1;
// - focusing a field by tapping counts 1, unless the page autofocuses it or the keyboard's
//   Next key moves there (that key is typing);
// - getting the WhatsApp code counts a fixed 2 (pull down the notification, push it back up);
// - typing characters is not a tap.
export class Taps {
	n = 0;
	async tap(page: Page, selector: string | ReturnType<Page['locator']>) {
		const loc = typeof selector === 'string' ? page.locator(selector) : selector;
		await loc.first().tap();
		this.n++;
	}
}

export const CODE_READ_TAPS = 2;

export async function signup(page: Page, opts: { phone: string; name: string; gender: 'f' | 'm' | 'x' }, taps?: Taps) {
	await page.fill('#phone', opts.phone); // autofocused
	await page.fill('#first_name', opts.name); // reached with the keyboard's Next key
	const g = page.locator(`input[name=gender][value=${opts.gender}]`);
	if (taps) await taps.tap(page, g.locator('xpath=..'));
	else await g.check();
	const send = page.getByRole('button', { name: 'Get my code' });
	if (taps) await taps.tap(page, send);
	else await send.click();
	await page.waitForSelector('#code');
	if (taps) taps.n += CODE_READ_TAPS;
	await page.fill('#code', lastCode(opts.phone)); // autofocused; 6 digits submit by themselves
	await page.waitForURL((u) => !u.pathname.startsWith('/login'));
}

// Sign in again as someone who already has an account.
export async function login(page: Page, phone: string, next: string) {
	sql('DELETE FROM otp WHERE phone = ?', phone); // skip the 30 s resend wait between test steps
	await page.goto('/login?next=' + encodeURIComponent(next));
	await page.fill('#phone', phone);
	await page.getByRole('button', { name: 'Get my code' }).click();
	await page.waitForSelector('#code');
	await page.fill('#code', lastCode(phone));
	await page.waitForURL((u) => !u.pathname.startsWith('/login'));
}

export async function newPhone(context: BrowserContext): Promise<Page> {
	return context.newPage();
}
