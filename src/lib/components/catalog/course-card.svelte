<script lang="ts">
	import ArrowRightIcon from '@lucide/svelte/icons/arrow-right';
	import LockIcon from '@lucide/svelte/icons/lock';
	import CheckIcon from '@lucide/svelte/icons/check';
	import CourseCover from '$lib/components/learn/course-cover.svelte';
	import { auth } from '$lib/auth.svelte.js';
	import { duration, rupiah } from '$lib/format.js';
	import { reveal } from '$lib/motion.js';
	import { cn } from '$lib/utils.js';
	import type { CatalogItem } from '$lib/types.js';

	/**
	 * A class in the catalog: cover, size, and its plans as chips (each plan unlocks more modules).
	 * A signed-in owner sees their plan ticked and, if there's a higher one, what an upgrade costs
	 * (they only pay the difference).
	 */
	let { item, index = 0, wide = false }: { item: CatalogItem; index?: number; wide?: boolean } = $props();

	const COLORS = [
		{ c: 'var(--primary)', fg: '#fff' },
		{ c: 'var(--hot)', fg: '#fff' },
		{ c: 'var(--bh-yellow)', fg: '#141414' }
	];

	const owned = $derived(auth.user?.enrollments.find((e) => e.product.slug === item.slug));
	const plans = $derived([...item.plans].sort((a, b) => a.tier - b.tier));
	const ownedPlan = $derived(owned ? plans.find((p) => p.code === owned.planCode) : undefined);
	const nextPlan = $derived(owned ? plans.find((p) => p.tier > owned.tier) : undefined);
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

		<!-- Plans: higher tiers unlock more modules -->
		{#if plans.length}
			<ul class="mt-2 flex flex-wrap gap-2" aria-label="Paket">
				{#each plans as plan, i (plan.code)}
					{@const mine = !!owned && owned.tier >= plan.tier}
					<li
						class="chip flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium"
						class:mine
						style="--c:{COLORS[i % COLORS.length].c}; --cf:{COLORS[i % COLORS.length].fg}"
					>
						{#if mine}<CheckIcon class="size-3" strokeWidth={3} />{:else if owned}<LockIcon class="size-3" />{/if}
						{plan.name}
						{#if !owned}<span class="text-muted-foreground font-normal tabular-nums">{rupiah(plan.price)}</span>{/if}
					</li>
				{/each}
			</ul>
		{/if}

		<div class="mt-auto flex items-end justify-between gap-3 pt-4">
			{#if owned && nextPlan}
				<div>
					<p class="text-muted-foreground text-xs">Kamu punya {ownedPlan?.name ?? 'paket ini'} · upgrade ke {nextPlan.name}</p>
					<p class="flex items-baseline gap-2">
						<span class="text-2xl font-semibold tracking-tight tabular-nums">+{rupiah(nextPlan.price - (ownedPlan?.price ?? 0))}</span>
						<span class="text-muted-foreground text-xs">bayar selisih</span>
					</p>
				</div>
			{:else if owned}
				<span class="text-sm font-medium">Semua modul sudah terbuka</span>
			{:else if item.startingPrice !== null}
				<div>
					<p class="text-muted-foreground text-xs">Mulai</p>
					<p class="flex items-baseline gap-2">
						<span class="text-2xl font-semibold tracking-tight tabular-nums">{rupiah(item.startingPrice)}</span>
						{#if item.compareAtPrice && item.compareAtPrice > item.startingPrice}
							<span class="text-muted-foreground text-sm line-through">{rupiah(item.compareAtPrice)}</span>
						{/if}
					</p>
				</div>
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

<style>
	.chip {
		border-color: color-mix(in oklab, var(--c) 35%, transparent);
		background: color-mix(in oklab, var(--c) 8%, transparent);
	}
	.chip.mine {
		background: var(--c);
		border-color: var(--c);
		color: var(--cf);
	}
</style>
