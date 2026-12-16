import adapterNode from '@sveltejs/adapter-node';
import adapterVercel from '@sveltejs/adapter-vercel';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

// Vercel sets VERCEL=1 during its build. Everywhere else (local runs, the e2e tests, a VPS)
// the app builds as a plain Node server.
const adapter = process.env.VERCEL
	? // Dublin: the closest region where the Vercel Marketplace offers Turso (it has no Frankfurt).
		// Functions and database share a region, because a page makes several queries.
		adapterVercel({ runtime: 'nodejs24.x', regions: ['dub1'] })
	: adapterNode();

export default defineConfig({
	plugins: [
		sveltekit({
			compilerOptions: {
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},
			adapter
		})
	]
});
