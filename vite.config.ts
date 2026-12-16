import adapterNode from '@sveltejs/adapter-node';
import adapterVercel from '@sveltejs/adapter-vercel';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

// Vercel sets VERCEL=1 during its build. Everywhere else (local runs, the e2e tests, a VPS)
// the app builds as a plain Node server.
const adapter = process.env.VERCEL
	? // Frankfurt is the closest region to Istanbul; keep the Turso database there too.
		adapterVercel({ runtime: 'nodejs24.x', regions: ['fra1'] })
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
