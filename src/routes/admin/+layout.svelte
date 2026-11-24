<script lang="ts">
	import ShieldAlertIcon from '@lucide/svelte/icons/shield-alert';
	import { page } from '$app/state';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Empty from '$lib/components/ui/empty/index.js';
	import { Skeleton } from '$lib/components/ui/skeleton/index.js';
	import AppShell from '$lib/components/app-shell.svelte';
	import { auth } from '$lib/auth.svelte.js';
	import { homeFor, requireLogin } from '$lib/guard.js';
	import { adminNav } from '$lib/navigation.js';
	import type { LayoutProps } from './$types';

	// UI gate only: every /api/admin/* endpoint is also restricted to SUPERADMIN by the API.
	let { children }: LayoutProps = $props();

	$effect(() => {
		requireLogin(page.url);
	});
</script>

{#if auth.user?.role === 'SUPERADMIN'}
	<AppShell area={adminNav}>{@render children()}</AppShell>
{:else if auth.user}
	<Empty.Root class="min-h-svh">
		<Empty.Header>
			<Empty.Media variant="icon"><ShieldAlertIcon /></Empty.Media>
			<Empty.Title>Tidak punya akses</Empty.Title>
			<Empty.Description>Halaman ini hanya untuk admin.</Empty.Description>
		</Empty.Header>
		<Empty.Content><Button href={homeFor(auth.user)}>Kembali</Button></Empty.Content>
	</Empty.Root>
{:else}
	<div class="flex min-h-svh">
		<Skeleton class="hidden w-64 rounded-none md:block" />
		<div class="flex flex-1 flex-col gap-4 p-6"><Skeleton class="h-8 w-48" /><Skeleton class="h-64 w-full" /></div>
	</div>
{/if}
