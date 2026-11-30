import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

export default defineConfig({
	plugins: [
		tailwindcss(),
		sveltekit({
			compilerOptions: {
				// Same scoped class on server and client. The default hashes the file path, which on Windows can
				// arrive with D: for one and d: for the other, so prerendered pages lost their styles in dev.
				cssHash: ({ hash, css, filename }) => {
					const path = filename && `/${filename.split(/[/\\]/).join('/').toLowerCase()}`;
					const i = path ? path.search(/[/](node_modules|src)[/]/) : -1;
					return `svelte-${hash(path && i >= 0 ? path.slice(i) : (path ?? css))}`;
				},
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},
			// shadcn-svelte components import from $lib, which SvelteKit 3 no longer defines by default.
			alias: { $lib: 'src/lib' },
			// SPA: the access token lives only in browser memory, so every page renders on the client.
			// fallback = empty shell served for every route (configure this on the web server / host).
			adapter: adapter({ fallback: 'index.html' })
		})
	],
	server: {
		// Building while the dev server runs shouldn't reload open pages
		watch: { ignored: ['**/build/**', '**/.svelte-kit/output/**'] },
		// Dev: /api is proxied to kelas-api, so frontend & API share one origin (no CORS).
		proxy: { '/api': process.env.API_PROXY_TARGET ?? 'http://localhost:3000' }
	}
});
