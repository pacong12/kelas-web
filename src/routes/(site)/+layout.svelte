<script lang="ts">
	import { page } from '$app/state';
	import AppShell from '$lib/components/app-shell.svelte';
	import SiteFooter from '$lib/components/site-footer.svelte';
	import SiteHeader from '$lib/components/site-header.svelte';
	import { auth } from '$lib/auth.svelte.js';
	import { loadOwnedCourses } from '$lib/learning.svelte.js';
	import { memberArea } from '$lib/member-nav.svelte.js';
	import type { LayoutProps } from './$types';

	/**
	 * Public pages. Signed-in users browsing the catalog keep their sidebar, so following "Katalog" from
	 * the member menu doesn't drop them out of the app; sign-in/password pages always use the top header.
	 */
	let { children }: LayoutProps = $props();

	const authPage = $derived(page.route.id?.startsWith('/(site)/(auth)') ?? false);

	// The member's classes feed the Perpustakaan menu
	$effect(() => {
		if (auth.user) loadOwnedCourses();
	});
</script>

{#if auth.user && !authPage}
	<AppShell area={memberArea()}>{@render children()}</AppShell>
{:else}
	<SiteHeader />
	<main class="min-h-[calc(100svh-4rem)]" style="view-transition-name: page">
		{@render children()}
	</main>
	{#if !authPage}<SiteFooter />{/if}
{/if}
