<script lang="ts">
	import ArrowRightIcon from '@lucide/svelte/icons/arrow-right';
	import CheckIcon from '@lucide/svelte/icons/check';
	import CourseCover from '$lib/components/learn/course-cover.svelte';
	import { auth } from '$lib/auth.svelte.js';
	import { duration, rupiah } from '$lib/format.js';
	import { classPlan } from '$lib/learn.js';
	import { reveal } from '$lib/motion.js';
	import { cn } from '$lib/utils.js';
	import type { CatalogItem } from '$lib/types.js';

	/** A class in the catalog: cover, size, and its one price (or "owned" for a member who bought it). */
	let { item, index = 0, wide = false }: { item: CatalogItem; index?: number; wide?: boolean } = $props();

	const owned = $derived(auth.user?.enrollments.some((e) => e.product.slug === item.slug) ?? false);
	const plan = $derived(classPlan(item.plans));
	/** Several plans (Dasar / Pro): show the cheapest as "Mulai …" */
	const tiered = $derived(item.plans.length > 1);
	const price = $derived(tiered ? (item.startingPrice ?? plan?.price ?? 0) : (plan?.price ?? 0));
</script>

<article
	use:reveal
	style="--d:{index * 90}ms"
	class={cn(
		'group bg-card border-border hover:border-foreground/20 relative flex overflow-hidden rounded-2xl border transition-[border-color,translate] duration-500 hover:-translate-y-1',
		wide ? 'flex-col md:flex-row' : 'flex-col'
	)}
>
	<div class={cn('border-border overflow-hidden', wide ? 'border-b md:w-1/2 md:border-r md:border-b-0' : 'border-b')}>
		<CourseCover
			title={item.title}
			coverUrl={item.coverUrl}
			class="h-full *:transition-transform *:duration-700 *:ease-[cubic-bezier(.22,1,.36,1)] group-hover:*:scale-[1.04]"
		/>
	</div>
	<div class={cn('flex flex-1 flex-col gap-3 p-6', wide && 'md:p-10')}>
		<p class="text-muted-foreground font-mono text-xs">
			{item.moduleCount} modul · {item.lessonCount} video{#if item.totalDurationSec}&nbsp;· {duration(item.totalDurationSec)}{/if}
		</p>
		<h3 class={cn('leading-snug font-semibold', wide ? 'display text-3xl md:text-4xl' : 'text-xl')}>
			<a href="/courses/{item.slug}" class="after:absolute after:inset-0">{item.title}</a>
		</h3>
		{#if item.description}
			<p class={cn('text-muted-foreground text-sm leading-relaxed', !wide && 'line-clamp-2')}>{item.description}</p>
		{/if}

		<div class="mt-auto flex items-end justify-between gap-3 pt-4">
			{#if owned}
				<span class="bg-primary text-primary-foreground flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium">
					<CheckIcon class="size-3" strokeWidth={3} /> Sudah kamu miliki
				</span>
			{:else if plan}
				<p class="flex items-baseline gap-2">
					{#if tiered}<span class="text-muted-foreground text-xs">Mulai</span>{/if}
					<span class="text-2xl font-semibold tracking-tight tabular-nums">{rupiah(price)}</span>
					{#if item.compareAtPrice && item.compareAtPrice > price}
						<span class="text-muted-foreground text-sm line-through">{rupiah(item.compareAtPrice)}</span>
					{/if}
				</p>
			{/if}
			<span
				class="border-foreground/15 group-hover:bg-primary group-hover:text-primary-foreground grid size-10 shrink-0 place-items-center rounded-full border transition-[background-color,color,border-color]"
				aria-hidden="true"
			>
				<ArrowRightIcon class="size-4 transition-transform duration-300 group-hover:-rotate-45" />
			</span>
		</div>
	</div>
</article>
