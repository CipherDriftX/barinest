// Photos: auto-rotated, resized to WebP, location data stripped (sharp drops all metadata
// unless asked to keep it; we never call withMetadata). One JPEG per listing for link previews,
// because some chat apps don't render WebP previews.
import sharp from 'sharp';
import { mkdirSync, unlinkSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { dataDir, run } from './db.ts';
import { shortId } from './ids.ts';

export const MAX_BYTES = 12 * 1024 * 1024;
const OK_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif', 'image/avif'];

export function uploadsDir(): string {
	const d = join(dataDir(), 'uploads');
	mkdirSync(d, { recursive: true });
	return d;
}

export function validPhoto(f: unknown): f is File {
	return f instanceof File && f.size > 0 && f.size <= MAX_BYTES && (OK_TYPES.includes(f.type) || f.type === '');
}

export async function processPhoto(buf: Buffer): Promise<{ base: string; w: number; h: number }> {
	const base = shortId(12);
	const dir = uploadsDir();
	const img = sharp(buf, { failOn: 'error' }).rotate();
	const big = await img.clone().resize({ width: 1280, height: 1280, fit: 'inside', withoutEnlargement: true }).webp({ quality: 72 }).toFile(join(dir, `${base}.webp`));
	await img.clone().resize({ width: 640, height: 640, fit: 'inside', withoutEnlargement: true }).webp({ quality: 68 }).toFile(join(dir, `${base}-s.webp`));
	return { base, w: big.width, h: big.height };
}

export async function makePreview(base: string): Promise<void> {
	const dir = uploadsDir();
	await sharp(join(dir, `${base}.webp`)).resize(1200, 630, { fit: 'cover' }).jpeg({ quality: 78, mozjpeg: true }).toFile(join(dir, `${base}-og.jpg`));
}

export type Prepared = { base: string; w: number; h: number };

// Process every photo before the listing exists, so a bad file never leaves a half listing.
export async function preparePhotos(files: File[]): Promise<Prepared[]> {
	const out: Prepared[] = [];
	for (const f of files) out.push(await processPhoto(Buffer.from(await f.arrayBuffer())));
	if (out[0]) await makePreview(out[0].base);
	return out;
}

export async function attachPhotos(listingId: string, prepared: Prepared[], startIdx = 0): Promise<void> {
	for (const [i, p] of prepared.entries())
		await run('INSERT INTO photos (id, listing_id, idx, file, w, h) VALUES (?, ?, ?, ?, ?, ?)', shortId(10), listingId, startIdx + i, p.base, p.w, p.h);
}

export function deleteFile(name: string): void {
	const p = join(uploadsDir(), name);
	if (existsSync(p)) unlinkSync(p);
}
