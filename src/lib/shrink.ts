// Vercel refuses a request body over 4.5 MB with a bare error page (a D4 dead end), and phone
// photos are 3 to 6 MB each. So the phone shrinks every photo before upload, until the whole form
// fits. The server resizes again either way; this only decides what crosses the network.
export const UPLOAD_BUDGET = 3_800_000; // all files in one form
export const UPLOAD_MAX = 4_400_000; // refuse to submit above this; the text fields need the rest

function encode(bmp: ImageBitmap, max: number, quality: number): Promise<Blob> {
	const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
	const c = document.createElement('canvas');
	c.width = Math.round(bmp.width * scale);
	c.height = Math.round(bmp.height * scale);
	c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height);
	// Re-encoding through a canvas also drops EXIF, including the GPS location, on the phone.
	return new Promise((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new Error('encode'))), 'image/jpeg', quality));
}

// Steps from best to smallest; the first one that fits this file's share of the budget wins.
const STEPS: [number, number][] = [
	[1, 0.82],
	[1, 0.7],
	[0.8, 0.65],
	[0.6, 0.6],
	[0.45, 0.55]
];

export async function shrinkFiles(files: File[], max = 1280, budget = UPLOAD_BUDGET): Promise<File[]> {
	const share = budget / Math.max(1, files.length);
	const out: File[] = [];
	for (const file of files) {
		try {
			const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
			let blob: Blob | null = null;
			for (const [s, q] of STEPS) {
				blob = await encode(bmp, Math.round(max * s), q);
				if (blob.size <= share) break;
			}
			bmp.close();
			out.push(new File([blob!], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' }));
		} catch {
			out.push(file); // the server still reads it; the size check below catches a too-big form
		}
	}
	return out;
}

export async function shrinkInput(input: HTMLInputElement, max = 1280, limit = 8): Promise<void> {
	if (!input.files?.length || typeof DataTransfer === 'undefined' || typeof createImageBitmap === 'undefined') return;
	const files = await shrinkFiles(Array.from(input.files).slice(0, limit), max);
	const dt = new DataTransfer();
	for (const f of files) dt.items.add(f);
	input.files = dt.files;
}

export function fileBytes(form: HTMLFormElement): number {
	let n = 0;
	for (const el of Array.from(form.querySelectorAll<HTMLInputElement>('input[type=file]'))) for (const f of Array.from(el.files ?? [])) n += f.size;
	return n;
}
