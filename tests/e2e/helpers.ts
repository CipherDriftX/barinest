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

// Counts taps the way a person would: every click on a button, link, radio or checkbox.
// Typing into a field is not a tap (the field focus is part of typing).
export class Taps {
	n = 0;
	async tap(page: Page, selector: string | ReturnType<Page['locator']>) {
		const loc = typeof selector === 'string' ? page.locator(selector) : selector;
		await loc.first().tap();
		this.n++;
	}
}

export async function signup(page: Page, opts: { phone: string; name: string; gender: 'f' | 'm' | 'x' }, taps?: Taps) {
	await page.fill('#phone', opts.phone);
	await page.fill('#first_name', opts.name);
	const g = page.locator(`input[name=gender][value=${opts.gender}]`);
	if (taps) await taps.tap(page, g.locator('xpath=..'));
	else await g.check();
	const send = page.getByRole('button', { name: /WhatsApp/ });
	if (taps) await taps.tap(page, send);
	else await send.click();
	await page.waitForSelector('#code');
	await page.fill('#code', lastCode(opts.phone));
	const cont = page.getByRole('button', { name: /Continue|Devam/ });
	if (taps) await taps.tap(page, cont);
	else await cont.click();
	await page.waitForURL((u) => !u.pathname.startsWith('/login'));
}

export async function newPhone(context: BrowserContext): Promise<Page> {
	return context.newPage();
}
