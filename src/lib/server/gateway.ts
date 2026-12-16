// Login codes through Telegram Gateway (core.telegram.org/gateway): the person types their number
// on the site and the code arrives in their Telegram from the official "Verification Codes" chat.
// No bot to open, nothing to share. About $0.01 per delivered code; undelivered codes are refunded.
// Env: TELEGRAM_GATEWAY_TOKEN (from gateway.telegram.org). Used while WhatsApp isn't set up.
export function gatewayReady(): boolean {
	return Boolean(process.env.TELEGRAM_GATEWAY_TOKEN);
}

export async function sendGatewayCode(phone: string, code: string, ttlSeconds: number): Promise<boolean> {
	try {
		const r = await fetch('https://gatewayapi.telegram.org/sendVerificationMessage', {
			method: 'POST',
			signal: AbortSignal.timeout(8000),
			headers: { Authorization: `Bearer ${process.env.TELEGRAM_GATEWAY_TOKEN}`, 'Content-Type': 'application/json' },
			body: JSON.stringify({ phone_number: phone, code, ttl: ttlSeconds })
		});
		const j = (await r.json()) as { ok: boolean; error?: string };
		if (!j.ok) console.error('gateway', j.error);
		return j.ok;
	} catch (e) {
		console.error('gateway', e);
		return false;
	}
}
