// Every outgoing message goes through the outbox. A provider sends it when its account is
// configured (PLAN section 9). Without one, outside production, the message stays in the outbox
// with status 'dev' so a developer or test can read it. In production without a provider,
// nothing pretends to send: callers get `false` and must tell the user.
import { one, run } from './db.ts';

export type Channel = 'whatsapp' | 'telegram' | 'email';

export function providerReady(channel: Channel): boolean {
	if (channel === 'whatsapp') return Boolean(process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_ID);
	if (channel === 'email') return Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
	// No Telegram sender exists; never mark its messages as sent.
	return false;
}

export function devDelivery(): boolean {
	return process.env.NODE_ENV !== 'production' || process.env.DEV_OUTBOX === '1';
}

export function channelsAvailable(): Channel[] {
	const all: Channel[] = ['whatsapp', 'telegram', 'email'];
	return all.filter((c) => providerReady(c) || devDelivery());
}

// An email needs a subject line; the other channels ignore it.
export async function send(channel: Channel, to: string, kind: string, body: string, subject?: string): Promise<boolean> {
	const ready = providerReady(channel);
	if (!ready && !devDelivery()) return false;
	const info = await run('INSERT INTO outbox (channel, to_addr, kind, body, status) VALUES (?, ?, ?, ?, ?)', channel, to, kind, body, ready ? 'queued' : 'dev');
	if (!ready) {
		if (process.env.NODE_ENV !== 'test') console.log(`[dev outbox] ${channel} → ${to} (${kind}): ${body}`);
		return true;
	}
	try {
		if (channel === 'whatsapp') await sendWhatsApp(to, kind, body);
		if (channel === 'email') await sendEmail(to, subject ?? 'Barinest', body);
		await run("UPDATE outbox SET status='sent', sent_at=datetime('now') WHERE id=?", info.lastId);
		return true;
	} catch (e) {
		await run("UPDATE outbox SET status='failed', error=? WHERE id=?", String(e), info.lastId);
		return false;
	}
}

async function sendWhatsApp(to: string, kind: string, body: string): Promise<void> {
	const url = `https://graph.facebook.com/v21.0/${process.env.WHATSAPP_PHONE_ID}/messages`;
	const template = process.env.WHATSAPP_OTP_TEMPLATE;
	const code = kind === 'otp' ? body.match(/\d{6}/)?.[0] : undefined;
	const payload =
		kind === 'otp' && template && code
			? {
					messaging_product: 'whatsapp',
					to: to.replace('+', ''),
					type: 'template',
					template: {
						name: template,
						language: { code: 'en' },
						components: [
							{ type: 'body', parameters: [{ type: 'text', text: code }] },
							{ type: 'button', sub_type: 'url', index: '0', parameters: [{ type: 'text', text: code }] }
						]
					}
				}
			: { messaging_product: 'whatsapp', to: to.replace('+', ''), type: 'text', text: { body } };
	const res = await fetch(url, {
		method: 'POST',
		headers: { Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`, 'Content-Type': 'application/json' },
		body: JSON.stringify(payload)
	});
	if (!res.ok) throw new Error(`whatsapp ${res.status}: ${(await res.text()).slice(0, 300)}`);
}

// Resend's HTTP API (resend.com/docs/api-reference/emails/send-email). It sends only from a
// domain verified in the Resend account, so EMAIL_FROM must be an address on that domain.
async function sendEmail(to: string, subject: string, body: string): Promise<void> {
	const res = await fetch('https://api.resend.com/emails', {
		method: 'POST',
		headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
		body: JSON.stringify({ from: process.env.EMAIL_FROM, to: [to], subject, text: body })
	});
	if (!res.ok) throw new Error(`email ${res.status}: ${(await res.text()).slice(0, 300)}`);
}

// For tests and the dev console: the latest dev message to an address.
export async function lastDevMessage(to: string, kind?: string): Promise<string | undefined> {
	const row = await one(`SELECT body FROM outbox WHERE to_addr = ? ${kind ? 'AND kind = ?' : ''} ORDER BY id DESC LIMIT 1`, ...(kind ? [to, kind] : [to])) as { body: string } | undefined;
	return row?.body;
}
