<script lang="ts">
	import '../app.css';
	import { ModeWatcher } from 'mode-watcher';
	import { browser } from '$app/env';
	import { onNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import favicon from '$lib/assets/favicon.svg';
	import { Toaster } from '$lib/components/ui/sonner/index.js';
	import Backdrop from '$lib/components/backdrop.svelte';
	import { restoreSession } from '$lib/auth.svelte.js';
	import { captureReferral } from '$lib/referral.js';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	if (browser) restoreSession(); // /lp is prerendered at build time

	// Affiliate link (?ref=KODE) on any page: remembered for the checkout
	$effect(() => {
		if (page.url.searchParams.has('ref')) captureReferral(page.url);
	});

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

<ModeWatcher defaultMode="dark" disableTransitions={false} />
<Toaster richColors />
<!-- Layered, animated background behind every page (no flat backgrounds) -->
<Backdrop />

{@render children()}
