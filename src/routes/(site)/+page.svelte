<script lang="ts">
	import LibraryIcon from '@lucide/svelte/icons/library';
	import * as Empty from '$lib/components/ui/empty/index.js';
	import { Skeleton } from '$lib/components/ui/skeleton/index.js';
	import ErrorAlert from '$lib/components/error-alert.svelte';
	import PageHeader from '$lib/components/page-header.svelte';
	import SiteContainer from '$lib/components/site-container.svelte';
	import { api } from '$lib/api.js';
	import { auth } from '$lib/auth.svelte.js';
	import CatalogGrid from '$lib/components/catalog-grid.svelte';
	import Landing from '$lib/components/landing/landing.svelte';
	import type { CatalogItem } from '$lib/types.js';

	const catalog = api<CatalogItem[]>('/catalog', { auth: false });

</script>

<!-- Visitors get the landing page; signed-in members the plain catalog (the "Katalog" menu item) -->
{#if !auth.user}
	<Landing />
{:else}
<SiteContainer>
	<PageHeader title="Katalog kelas" description="Belajar dari materi video, prompt siap pakai, dan file pendukung." />

	{#await catalog}
		<div class="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
			{#each [1, 2, 3] as i (i)}<Skeleton class="h-96 rounded-xl" />{/each}
		</div>
	{:then items}
		{#if items.length === 0}
			<Empty.Root class="border border-dashed">
				<Empty.Header>
					<Empty.Media variant="icon"><LibraryIcon /></Empty.Media>
					<Empty.Title>Belum ada kelas</Empty.Title>
					<Empty.Description>Kelas baru akan segera hadir.</Empty.Description>
				</Empty.Header>
			</Empty.Root>
		{:else}
			<CatalogGrid {items} />
		{/if}
	{:catch err}
		<ErrorAlert error={err} />
	{/await}
</SiteContainer>
{/if}
