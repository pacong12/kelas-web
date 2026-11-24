<script lang="ts">
	import { page } from '$app/state';
	import { Skeleton } from '$lib/components/ui/skeleton/index.js';
	import AppShell from '$lib/components/app-shell.svelte';
	import { auth } from '$lib/auth.svelte.js';
	import { requireLogin } from '$lib/guard.js';
	import { loadOwnedCourses } from '$lib/learning.svelte.js';
	import { memberArea } from '$lib/member-nav.svelte.js';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	$effect(() => {
		requireLogin(page.url);
	});

	// The member's classes feed the Perpustakaan menu
	$effect(() => {
		if (auth.user) loadOwnedCourses();
	});
</script>

{#if auth.user}
	<AppShell area={memberArea()}>{@render children()}</AppShell>
{:else}
	<div class="flex min-h-svh">
		<Skeleton class="hidden w-64 rounded-none md:block" />
		<div class="flex flex-1 flex-col gap-4 p-6"><Skeleton class="h-8 w-48" /><Skeleton class="h-64 w-full" /></div>
	</div>
{/if}
