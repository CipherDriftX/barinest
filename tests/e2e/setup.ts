import { rmSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';

// Test fixtures. The empty test database is made in playwright.config.ts (D8: tests never touch production data).
export default async function setup() {
	const root = join(process.cwd(), '.e2e');
	rmSync(join(root, 'dod.json'), { force: true });
	mkdirSync(join(root, 'fixtures'), { recursive: true });
	// Phone-sized photos (4000x3000 JPEG, about 3 MB each), like a real camera roll.
	const colors = ['#c9b79c', '#8aa1b1', '#b7a1a1', '#a3b18a'];
	for (let i = 0; i < 4; i++) {
		const noise = Buffer.alloc(400 * 300 * 3);
		for (let j = 0; j < noise.length; j++) noise[j] = (j * 7919 + i * 104729) % 251;
		await sharp(noise, { raw: { width: 400, height: 300, channels: 3 } })
			.resize(4000, 3000, { kernel: 'nearest' })
			.composite([{ input: { create: { width: 4000, height: 3000, channels: 4, background: colors[i] + '99' } } }])
			.jpeg({ quality: 92 })
			.withMetadata({ exif: { IFD0: { Make: 'TestPhone', Model: 'GPS test' } } })
			.toFile(join(root, 'fixtures', `room${i}.jpg`));
	}
}
