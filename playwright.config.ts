import { defineConfig } from '@playwright/test';
import { join } from 'node:path';
import { rmSync } from 'node:fs';

const DATA = join(process.cwd(), '.e2e', 'data');
// Fresh, empty database per run. Only the main process cleans; workers load this file too.
if (!process.env.TEST_WORKER_INDEX) rmSync(DATA, { recursive: true, force: true });
export const BASE = 'http://localhost:4173';
export const OPERATOR = '+905550000001';

export default defineConfig({
	testDir: 'tests/e2e',
	workers: 1,
	fullyParallel: false,
	timeout: 120_000,
	reporter: [['list']],
	globalSetup: './tests/e2e/setup.ts',
	use: {
		baseURL: BASE,
		viewport: { width: 360, height: 760 },
		deviceScaleFactor: 2,
		isMobile: true,
		hasTouch: true,
		userAgent: 'Mozilla/5.0 (Linux; Android 13; SM-A346B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
		locale: 'en-GB'
	},
	webServer: {
		command: 'node build',
		url: BASE,
		reuseExistingServer: false,
		env: {
			PORT: '4173',
			ORIGIN: BASE,
			DATA_DIR: DATA,
			BODY_SIZE_LIMIT: '4500000', // Vercel's request cap, so the tests catch a form that won't fit
			OPERATOR_PHONES: OPERATOR,
			OPERATOR_EMAILS: 'nima@gmail.com', // a Google operator, for the claim scenario
			GOOGLE_CLIENT_ID: 'e2e-client', // shows the button; the tests never reach Google
			GOOGLE_CLIENT_SECRET: 'e2e-secret',
			NODE_ENV: 'production',
			DEV_OUTBOX: '1'
		}
	}
});
