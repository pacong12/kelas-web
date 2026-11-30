<script lang="ts">
	import { AspectRatio } from '$lib/components/ui/aspect-ratio/index.js';
	import BhTile from '$lib/components/bauhaus/tile.svelte';
	import { hash, randomComposition, rng } from '$lib/bauhaus.js';
	import { cn } from '$lib/utils.js';

	/**
	 * Course cover image, or a Bauhaus composition generated from the title (same title → same cover)
	 * with the course initials when there is none. While the image loads (or if it fails) the
	 * composition shows underneath and the photo fades in on top. 16:9 by default;
	 * `fill` drops the ratio so the cover fills a box sized by its parent instead.
	 */
	let {
		title,
		coverUrl,
		fill = false,
		class: className
	}: { title: string; coverUrl: string | null; fill?: boolean; class?: string } = $props();

	const initials = $derived(
		title
			.split(/[\s:]+/)
			.filter(Boolean)
			.slice(0, 2)
			.map((w) => w[0]?.toUpperCase())
			.join('')
	);
	// 4 square columns; 3 rows overflow a 16:9 box and are cropped
	const tiles = $derived(randomComposition(12, rng(hash(title))));

	let loaded = $state(false);
	let failed = $state(false);
	$effect(() => {
		void coverUrl;
		loaded = false;
		failed = false;
	});
</script>

{#snippet pattern()}
	<div class="@container relative size-full overflow-hidden" aria-hidden="true">
		<div class="grid grid-cols-4">
			{#each tiles as tile, i (i)}<BhTile {tile} class="aspect-square h-auto" />{/each}
		</div>
		<span
			class="bg-bh-paper text-bh-ink border-bh-ink font-display absolute bottom-[6%] left-[4%] border-2 px-1.5 text-xs font-bold tracking-tight @[14rem]:px-2 @[14rem]:py-0.5 @[14rem]:text-xl"
		>
			{initials}
		</span>
	</div>
{/snippet}

{#snippet cover()}
	{#if coverUrl}
		<div class="relative size-full">
			{#if !loaded}<div class="absolute inset-0">{@render pattern()}</div>{/if}
			{#if !failed}
				<img
					src={coverUrl}
					alt=""
					class="relative size-full object-cover transition-opacity duration-500"
					class:opacity-0={!loaded}
					loading="lazy"
					onload={() => (loaded = true)}
					onerror={() => (failed = true)}
				/>
			{/if}
		</div>
	{:else}
		{@render pattern()}
	{/if}
{/snippet}

{#if fill}
	<div class={cn('bg-muted size-full overflow-hidden', className)}>{@render cover()}</div>
{:else}
	<AspectRatio ratio={16 / 9} class={cn('bg-muted overflow-hidden', className)}>{@render cover()}</AspectRatio>
{/if}
