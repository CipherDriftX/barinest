// Telegram: the second way in, for numbers WhatsApp Business can't reach (+98) and for everyone
// until the WhatsApp account exists. Telegram itself confirms the phone number: the person shares
// their own contact with the bot, and the bot only sends a login code when that number matches
// the one typed on the site. Linked chats also receive the app's messages.
// Env: TELEGRAM_BOT_TOKEN, TELEGRAM_BOT_USERNAME, TELEGRAM_WEBHOOK_SECRET.
import { one, run } from './db.ts';
import { sha256, otpCode, longId } from './ids.ts';
import { normalizePhone } from './auth.ts';

export const TG_TOKEN_MIN = 15;
const CODE_TTL_MIN = 10;

export function tgReady(): boolean {
	return Boolean(process.env.TELEGRAM_BOT_TOKEN);
}

export async function tgApi(method: string, body: unknown): Promise<{ ok: boolean; result?: unknown; description?: string }> {
	const r = await fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/${method}`, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify(body),
		signal: AbortSignal.timeout(8000)
	});
	return (await r.json()) as { ok: boolean; result?: unknown; description?: string };
}

export function botLink(token: string): string {
	return `https://t.me/${process.env.TELEGRAM_BOT_USERNAME ?? ''}?start=${token}`;
}

export async function linkedChat(phone: string): Promise<string | null> {
	const r = (await one('SELECT chat_id FROM telegram_links WHERE phone = ?', phone)) as { chat_id: string } | undefined;
	return r?.chat_id ?? null;
}

export async function newLoginToken(phone: string): Promise<string> {
	const token = longId().replace(/[^A-Za-z0-9]/g, '').slice(0, 24);
	await run('INSERT INTO tg_tokens (token, phone, expires_at) VALUES (?, ?, ?)', token, phone, new Date(Date.now() + TG_TOKEN_MIN * 60_000).toISOString());
	return token;
}

// Put a fresh code on the phone's pending login and send it to the linked chat.
export async function sendLoginCode(phone: string, chatId: string, lang: string): Promise<boolean> {
	const code = otpCode();
	const now = new Date();
	const upd = await run(
		'UPDATE otp SET code_hash = ?, expires_at = ?, attempts = 0 WHERE phone = ?',
		sha256(phone + ':' + code),
		new Date(now.getTime() + CODE_TTL_MIN * 60_000).toISOString(),
		phone
	);
	if (!upd.changes) return false;
	const r = await tgApi('sendMessage', { chat_id: chatId, text: msg(lang, 'code', code), reply_markup: { remove_keyboard: true } });
	return r.ok;
}

export async function sendTelegramText(chatId: string, text: string): Promise<boolean> {
	return (await tgApi('sendMessage', { chat_id: chatId, text, disable_web_page_preview: false })).ok;
}

type Update = {
	message?: {
		chat: { id: number };
		from?: { id: number; language_code?: string };
		text?: string;
		contact?: { phone_number: string; user_id?: number };
	};
};

function msg(lang: string, key: 'share' | 'code' | 'mismatch' | 'own' | 'expired' | 'hello', extra = ''): string {
	const tr = lang === 'tr';
	switch (key) {
		case 'share':
			return tr ? 'BARINEST’e giriş için numaranı paylaş: aşağıdaki düğmeye dokun.' : 'To sign in to BARINEST, share your number: tap the button below.';
		case 'code':
			return tr ? `BARINEST kodun: ${extra}\nKimseyle paylaşma. Kodu sitede yaz.` : `Your BARINEST code: ${extra}\nNever share it. Type it on the website.`;
		case 'mismatch':
			return tr ? 'Bu Telegram hesabının numarası, sitede yazdığın numarayla aynı değil. Aynı numarayı kullan.' : 'This Telegram account’s number is not the one you typed on the website. Use the same number.';
		case 'own':
			return tr ? 'Lütfen kendi numaranı paylaş.' : 'Please share your own number.';
		case 'expired':
			return tr ? 'Bu giriş bağlantısının süresi doldu. Sitede yeniden kod iste.' : 'This sign-in link has expired. Ask for a new code on the website.';
		case 'hello':
			return tr ? 'Merhaba! BARINEST bildirimleri buraya gelir. Giriş yapmak için siteden başla.' : 'Hi! BARINEST messages arrive here. To sign in, start on the website.';
	}
}

export async function handleUpdate(u: Update): Promise<void> {
	const m = u.message;
	if (!m) return;
	const chatId = String(m.chat.id);
	const lang = m.from?.language_code?.startsWith('tr') ? 'tr' : 'en';
	if (m.text?.startsWith('/start')) {
		const token = m.text.split(' ')[1] ?? '';
		const row = token ? ((await one('SELECT phone, expires_at FROM tg_tokens WHERE token = ?', token)) as { phone: string; expires_at: string } | undefined) : undefined;
		if (!token) return void (await tgApi('sendMessage', { chat_id: chatId, text: msg(lang, 'hello') }));
		if (!row || Date.parse(row.expires_at) < Date.now()) return void (await tgApi('sendMessage', { chat_id: chatId, text: msg(lang, 'expired') }));
		await run('UPDATE tg_tokens SET chat_id = ? WHERE token = ?', chatId, token);
		await tgApi('sendMessage', {
			chat_id: chatId,
			text: msg(lang, 'share'),
			reply_markup: { keyboard: [[{ text: lang === 'tr' ? 'Numaramı paylaş' : 'Share my number', request_contact: true }]], one_time_keyboard: true, resize_keyboard: true }
		});
		return;
	}
	if (m.contact) {
		// Telegram vouches for the number only when it is the sender's own contact.
		if (!m.from || m.contact.user_id !== m.from.id) return void (await tgApi('sendMessage', { chat_id: chatId, text: msg(lang, 'own') }));
		const phone = normalizePhone(m.contact.phone_number.startsWith('+') ? m.contact.phone_number : '+' + m.contact.phone_number);
		const row = (await one(
			'SELECT token, phone FROM tg_tokens WHERE chat_id = ? AND expires_at > ? ORDER BY expires_at DESC LIMIT 1',
			chatId,
			new Date().toISOString()
		)) as { token: string; phone: string } | undefined;
		if (!row) return void (await tgApi('sendMessage', { chat_id: chatId, text: msg(lang, 'expired') }));
		if (!phone || phone !== row.phone) return void (await tgApi('sendMessage', { chat_id: chatId, text: msg(lang, 'mismatch'), reply_markup: { remove_keyboard: true } }));
		await run(
			'INSERT INTO telegram_links (phone, chat_id, tg_user_id) VALUES (?, ?, ?) ON CONFLICT(phone) DO UPDATE SET chat_id = excluded.chat_id, tg_user_id = excluded.tg_user_id, linked_at = datetime(\'now\')',
			phone,
			chatId,
			String(m.from.id)
		);
		await run('DELETE FROM tg_tokens WHERE token = ?', row.token);
		await sendLoginCode(phone, chatId, lang);
	}
}
