<script lang="ts">
	import '../app.css';
	import { ModeWatcher } from 'mode-watcher';
	import { browser } from '$app/env';
	import { onNavigate } from '$app/navigation';
	import favicon from '$lib/assets/favicon.svg';
	import { Toaster } from '$lib/components/ui/sonner/index.js';
	import Backdrop from '$lib/components/backdrop.svelte';
	import { restoreSession } from '$lib/auth.svelte.js';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	if (browser) restoreSession(); // /lp is prerendered at build time

	// Smooth page changes (View Transitions API): only the element named `page` animates (app.css).
	// Same-page updates (filters, query params) stay instant.
	onNavigate((nav) => {
		if (!document.startViewTransition) return;
		if (nav.from?.url.pathname === nav.to?.url.pathname) return;
		return new Promise((resolve) => {
			document.startViewTransition(async () => {
				resolve();
				await nav.complete;
			});
		});
	});
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<title>framix</title>
</svelte:head>

<!-- Transitions stay on: the theme toggle animates the switch itself (mode-toggle.svelte) -->
<ModeWatcher disableTransitions={false} defaultMode="dark" />
<Toaster richColors />
<!-- Layered, animated background behind every page (no flat backgrounds) -->
<Backdrop />

{@render children()}
