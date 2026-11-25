<script lang="ts">
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import CourseCover from '$lib/components/learn/course-cover.svelte';
	import { auth } from '$lib/auth.svelte.js';
	import { duration, rupiah } from '$lib/format.js';
	import type { CatalogItem } from '$lib/types.js';

	/** Class cards (catalog and landing page). Classes the member owns get "Buka kelas". */
	let { items }: { items: CatalogItem[] } = $props();

	const owned = (slug: string) => auth.user?.enrollments.some((e) => e.product.slug === slug) ?? false;
</script>

<div class="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
	{#each items as item (item.slug)}
		{@const mine = owned(item.slug)}
		<Card.Root class="overflow-hidden pt-0">
			<a href="/courses/{item.slug}" tabindex="-1" aria-hidden="true">
				<CourseCover title={item.title} coverUrl={item.coverUrl} />
			</a>
			<Card.Header>
				<Card.Title class="line-clamp-2 leading-snug">
					<a href="/courses/{item.slug}" class="hover:underline">{item.title}</a>
				</Card.Title>
				{#if item.description}<Card.Description class="line-clamp-2">{item.description}</Card.Description>{/if}
			</Card.Header>
			<Card.Content class="mt-auto flex flex-col gap-3">
				<p class="text-muted-foreground text-sm">
					{item.moduleCount} modul · {item.lessonCount} pelajaran{#if item.totalDurationSec}&nbsp;· {duration(item.totalDurationSec)}{/if}
				</p>
				{#if mine}
					<Badge variant="secondary" class="w-fit">Sudah kamu miliki</Badge>
				{:else if item.startingPrice !== null}
					<div class="flex items-baseline gap-2">
						<span class="text-muted-foreground text-sm">Mulai</span>
						<span class="text-lg font-semibold">{rupiah(item.startingPrice)}</span>
						{#if item.compareAtPrice && item.compareAtPrice > item.startingPrice}
							<span class="text-muted-foreground text-sm line-through">{rupiah(item.compareAtPrice)}</span>
						{/if}
					</div>
				{/if}
			</Card.Content>
			<Card.Footer class="gap-2">
				{#if mine}
					<Button href="/learn/{item.slug}" class="flex-1">Buka kelas</Button>
					<Button href="/courses/{item.slug}" variant="outline">Detail</Button>
				{:else}
					<Button href="/courses/{item.slug}" class="w-full">Lihat kelas</Button>
				{/if}
			</Card.Footer>
		</Card.Root>
	{/each}
</div>
