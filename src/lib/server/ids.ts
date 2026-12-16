import { randomBytes, createHash, randomInt } from 'node:crypto';

// No 0/O, 1/l/I: listing codes are read aloud and typed from group posts.
const ALPHA = 'abcdefghjkmnpqrstuvwxyz23456789';

export function shortId(len = 6): string {
	const bytes = randomBytes(len);
	let out = '';
	for (let i = 0; i < len; i++) out += ALPHA[bytes[i] % ALPHA.length];
	return out;
}

export function longId(): string {
	return randomBytes(16).toString('base64url');
}

export function sha256(s: string): string {
	return createHash('sha256').update(s).digest('hex');
}

export function otpCode(): string {
	return String(randomInt(0, 1_000_000)).padStart(6, '0');
}
