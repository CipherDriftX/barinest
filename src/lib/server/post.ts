// Shared by "post" and "edit": read the form, check photos and the closed-area rule.
import { parseListing, type FieldErrors } from './listings.ts';
import { validPhoto } from './photos.ts';
import { isClosed } from './areas.ts';

export type PostResult =
	| { ok: true; value: NonNullable<ReturnType<typeof parseListing>['value']>; photos: File[]; values: Record<string, string> }
	| { ok: false; errors: FieldErrors; closedWarn: boolean; values: Record<string, string> };

export function readPost(f: FormData, opts: { requirePhotos: boolean }): PostResult {
	const raw: Record<string, string> = {};
	for (const [k, v] of f.entries()) if (typeof v === 'string') raw[k] = v;
	const parsed = parseListing(raw);
	const errors: FieldErrors = { ...parsed.errors };
	const photos = f.getAll('photos').filter((p): p is File => p instanceof File && p.size > 0);
	const kind = raw.kind === 'team' ? 'team' : 'room';
	if (kind === 'room' && opts.requirePhotos && photos.length < 3) errors.photos = 'post.err_photos';
	if (photos.length > 8) errors.photos = 'post.err_photos_max';
	if (photos.some((p) => !validPhoto(p))) errors.photos = 'post.err_photo_file';
	const closedWarn = kind === 'room' && isClosed(raw.district ?? '') && raw.closed_ok !== '1';
	if (Object.keys(errors).length || closedWarn || !parsed.value) return { ok: false, errors, closedWarn, values: raw };
	return { ok: true, value: parsed.value, photos, values: raw };
}
