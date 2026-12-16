// Photos: auto-rotated, resized to WebP, location data stripped (sharp drops all metadata
// unless asked to keep it; we never call withMetadata). One JPEG per listing for link previews,
// because some chat apps don't render WebP previews. Images are stored in the database (media
// table): serverless hosts have no lasting disk, and an account deletion then removes them in
// the same transaction as the rows.
import sharp from 'sharp';
import { one, run } from './db.ts';
import { shortId } from './ids.ts';

export const MAX_BYTES = 12 * 1024 * 1024;
const OK_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif', 'image/avif'];

export function validPhoto(f: unknown): f is File {
	return f instanceof File && f.size > 0 && f.size <= MAX_BYTES && (OK_TYPES.includes(f.type) || f.type === '');
}

async function putMedia(name: string, type: string, data: Buffer): Promise<void> {
	await run('INSERT OR REPLACE INTO media (name, type, data) VALUES (?, ?, ?)', name, type, data);
}

export async function getMedia(name: string): Promise<{ type: string; data: Uint8Array } | null> {
	const row = (await one('SELECT type, data FROM media WHERE name = ?', name)) as { type: string; data: ArrayBuffer } | undefined;
	return row ? { type: row.type, data: new Uint8Array(row.data) } : null;
}

export async function deleteMedia(...names: string[]): Promise<void> {
	if (names.length) await run(`DELETE FROM media WHERE name IN (${names.map(() => '?').join(',')})`, ...names);
}

// Names a photo leaves in the media table; deleting a photo deletes all of them.
export function photoNames(base: string): string[] {
	return [`${base}.webp`, `${base}-s.webp`, `${base}-og.jpg`];
}

export async function processPhoto(buf: Buffer): Promise<{ base: string; w: number; h: number; big: Buffer }> {
	const base = shortId(12);
	const img = sharp(buf, { failOn: 'error' }).rotate();
	const big = await img.clone().resize({ width: 1280, height: 1280, fit: 'inside', withoutEnlargement: true }).webp({ quality: 72 }).toBuffer({ resolveWithObject: true });
	const small = await img.clone().resize({ width: 640, height: 640, fit: 'inside', withoutEnlargement: true }).webp({ quality: 68 }).toBuffer();
	await putMedia(`${base}.webp`, 'image/webp', big.data);
	await putMedia(`${base}-s.webp`, 'image/webp', small);
	return { base, w: big.info.width, h: big.info.height, big: big.data };
}

// A student document: one WebP under docs/, never served at /media, deleted after review.
export async function processDoc(buf: Buffer): Promise<string> {
	const base = shortId(12);
	const data = await sharp(buf, { failOn: 'error' }).rotate().resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true }).webp({ quality: 80 }).toBuffer();
	await putMedia(`docs/${base}.webp`, 'image/webp', data);
	return base;
}

export async function makePreview(base: string, big: Buffer): Promise<void> {
	const jpg = await sharp(big).resize(1200, 630, { fit: 'cover' }).jpeg({ quality: 78, mozjpeg: true }).toBuffer();
	await putMedia(`${base}-og.jpg`, 'image/jpeg', jpg);
}

export type Prepared = { base: string; w: number; h: number };

// Process every photo before the listing exists, so a bad file never leaves a half listing.
export async function preparePhotos(files: File[]): Promise<Prepared[]> {
	const out: Prepared[] = [];
	let first: Buffer | null = null;
	for (const f of files) {
		const { big, ...p } = await processPhoto(Buffer.from(await f.arrayBuffer()));
		first ??= big;
		out.push(p);
	}
	if (out[0] && first) await makePreview(out[0].base, first);
	return out;
}

export async function attachPhotos(listingId: string, prepared: Prepared[], startIdx = 0): Promise<void> {
	for (const [i, p] of prepared.entries())
		await run('INSERT INTO photos (id, listing_id, idx, file, w, h) VALUES (?, ?, ?, ?, ?, ?)', shortId(10), listingId, startIdx + i, p.base, p.w, p.h);
}
