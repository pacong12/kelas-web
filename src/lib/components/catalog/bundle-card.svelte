<script lang="ts">
	import ArrowRightIcon from '@lucide/svelte/icons/arrow-right';
	import CheckIcon from '@lucide/svelte/icons/check';
	import { Button } from '$lib/components/ui/button/index.js';
	import CourseCover from '$lib/components/learn/course-cover.svelte';
	import { auth } from '$lib/auth.svelte.js';
	import { rupiah } from '$lib/format.js';
	import { reveal } from '$lib/motion.js';
	import { bundleSummary, isCourseItem, itemCover, itemHref, itemPrice, itemSlug, itemTitle } from '$lib/bundles.js';
	import type { BundleItem, CatalogBundle } from '$lib/types.js';

	/**
	 * Promo bundle: covers of the classes inside fanned out, what's included with each class's own
	 * price, the bundle price against their total, and a "save x%" stamp. Classes the signed-in
	 * member already owns are ticked.
	 */
	let { bundle, index = 0 }: { bundle: CatalogBundle; index?: number } = $props();

	const before = $derived(bundle.compareAtPrice ?? bundle.worth);
	const save = $derived(before > bundle.price ? Math.round((1 - bundle.price / before) * 100) : 0);
	// Only classes are known to be owned here (downloads aren't in the session)
	const owns = (i: BundleItem) => isCourseItem(i) && (auth.user?.enrollments.some((e) => e.product.slug === i.product.slug) ?? false);
	const ownsAll = $derived(bundle.items.every(owns));
	// What the classes still missing cost on their own: for someone who has part of the bundle that can
	// be the cheaper way, so don't push the bundle then
	const missingCost = $derived(bundle.items.reduce((t, i) => t + (owns(i) ? 0 : itemPrice(i)), 0));
	const cheaperAlone = $derived(!ownsAll && missingCost <= bundle.price);
	const href = $derived(`/checkout?bundle=${encodeURIComponent(bundle.slug)}`);
</script>

<article
	use:reveal
	style="--d:{index * 90}ms"
	class="bundle group bg-card relative isolate grid grid-cols-1 overflow-hidden rounded-3xl md:grid-cols-[1fr_1.1fr]"
>
	<!-- Covers fanned out on a blue field with logo shapes -->
	<div class="stage bg-primary relative min-h-56 overflow-hidden">
		<span class="sh circle" aria-hidden="true"></span>
		<span class="sh quarter" aria-hidden="true"></span>
		<span class="sh tri" aria-hidden="true"></span>
		<div class="fan absolute inset-0 grid place-items-center">
			{#each bundle.items.slice(0, 3) as it, i (itemSlug(it))}
				<div
					class="card-cover absolute w-[58%] overflow-hidden rounded-xl border-2 border-white/90 shadow-[0_24px_50px_-20px_rgb(0_0_0/0.6)]"
					style="--i:{i - (Math.min(bundle.items.length, 3) - 1) / 2}"
				>
					<CourseCover title={itemTitle(it)} coverUrl={itemCover(it)} />
				</div>
			{/each}
		</div>
		{#if save}
			<span class="stamp absolute top-5 left-5 grid size-20 place-items-center rounded-full text-center leading-none">
				<span class="text-[10px] font-semibold tracking-wider uppercase">Hemat</span>
				<span class="display text-2xl">{save}%</span>
			</span>
		{/if}
	</div>

	<div class="flex min-w-0 flex-col gap-5 p-7 md:p-9">
		<div>
			<p class="text-hot font-mono text-xs tracking-[0.18em] uppercase">Promo bundel · {bundleSummary(bundle.items)}</p>
			<h3 class="display mt-3 text-3xl md:text-4xl">{bundle.title}</h3>
			{#if bundle.description}<p class="text-muted-foreground mt-2 leading-relaxed">{bundle.description}</p>{/if}
		</div>

		<ul class="border-border flex flex-col border-y">
			{#each bundle.items as it (itemSlug(it))}
				{@const mine = owns(it)}
				<li class="border-border flex items-center gap-3 py-3 text-sm not-last:border-b">
					<span class="tick grid size-5 shrink-0 place-items-center rounded-full"><CheckIcon class="size-3" strokeWidth={3} /></span>
					<a href={itemHref(it)} class="min-w-0 flex-1 truncate font-medium hover:underline">{itemTitle(it)}</a>
					<span class="text-muted-foreground shrink-0 text-xs">
						{#if mine}Sudah kamu punya{:else}<span class="line-through">{rupiah(itemPrice(it))}</span>{/if}
					</span>
				</li>
			{/each}
		</ul>

		<div class="mt-auto flex flex-wrap items-end justify-between gap-4">
			<div>
				{#if before > bundle.price}<p class="text-muted-foreground text-sm line-through">{rupiah(before)}</p>{/if}
				<p class="text-4xl font-semibold tracking-tight tabular-nums">{rupiah(bundle.price)}</p>
				<p class="text-muted-foreground text-xs">sekali bayar · akses selamanya</p>
			</div>
			{#if ownsAll}
				<Button variant="secondary" href="/learn">Sudah kamu miliki semua</Button>
			{:else if cheaperAlone}
				<p class="text-muted-foreground max-w-48 text-right text-sm">
					Kamu sudah punya sebagian. Lebih murah beli sisanya satuan: {rupiah(missingCost)}.
				</p>
			{:else}
				<Button size="lg" {href} class="group/b">
					Ambil bundel <ArrowRightIcon class="transition-transform group-hover/b:translate-x-1" />
				</Button>
			{/if}
		</div>
	</div>
</article>

<style>
	.bundle {
		border: 1px solid color-mix(in oklab, var(--primary) 35%, var(--border));
		box-shadow: 0 30px 80px -50px color-mix(in oklab, var(--primary) 80%, transparent);
	}
	/* Covers fan out further on hover */
	.card-cover {
		transform: translateX(calc(var(--i) * 26%)) rotate(calc(var(--i) * 7deg)) translateY(calc(var(--i) * var(--i) * 6%));
		transition: transform 700ms cubic-bezier(0.22, 1, 0.36, 1);
	}
	.group:hover .card-cover {
		transform: translateX(calc(var(--i) * 34%)) rotate(calc(var(--i) * 10deg)) translateY(calc(var(--i) * var(--i) * 8% - 3%));
	}
	.sh {
		position: absolute;
		transition: transform 900ms cubic-bezier(0.22, 1, 0.36, 1);
	}
	.circle {
		right: -3rem;
		bottom: -3rem;
		width: 11rem;
		height: 11rem;
		border-radius: 50%;
		background: var(--bh-red);
	}
	.quarter {
		left: -1rem;
		bottom: -1rem;
		width: 6rem;
		height: 6rem;
		border-radius: 0 100% 0 0;
		background: var(--bh-yellow);
	}
	.tri {
		right: 18%;
		top: 10%;
		width: 3rem;
		height: 3rem;
		background: rgb(255 255 255 / 0.15);
		clip-path: polygon(0 100%, 100% 0, 100% 100%);
	}
	.group:hover .circle {
		transform: scale(1.12) translate(-0.5rem, -0.5rem);
	}
	.group:hover .quarter {
		transform: rotate(-12deg) scale(1.1);
	}
	.stamp {
		z-index: 2;
		background: var(--bh-yellow);
		color: #141414;
		align-content: center;
		rotate: -10deg;
		animation: wobble 4s ease-in-out infinite;
	}
	@keyframes wobble {
		50% {
			rotate: 6deg;
			scale: 1.06;
		}
	}
	.tick {
		background: color-mix(in oklab, var(--primary) 16%, transparent);
		color: var(--primary);
	}
	:global(.dark) .tick {
		color: #7392e3;
	}
	@media (prefers-reduced-motion: reduce) {
		.stamp {
			animation: none;
		}
	}
</style>
