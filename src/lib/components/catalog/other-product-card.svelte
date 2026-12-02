<script lang="ts">
	import ArrowUpRightIcon from '@lucide/svelte/icons/arrow-up-right';
	import { rupiah } from '$lib/format.js';
	import { otherProductHref, otherProductIcon, type OtherProduct } from '$lib/other-products.js';

	/**
	 * One "Produk lain" card in a logo color. A Bauhaus shape in its corner (circle, quarter, triangle,
	 * square) swells on hover, and the icon tile tilts. `preview` (admin form) renders it without a link.
	 */
	let { product: p, index = 0, preview = false }: { product: Omit<OtherProduct, 'id'>; index?: number; preview?: boolean } = $props();

	const TONES = [
		{ c: 'var(--primary)', fg: '#fff', shape: 'circle' },
		{ c: 'var(--hot)', fg: '#fff', shape: 'quarter' },
		{ c: 'var(--bh-yellow)', fg: '#141414', shape: 'triangle' },
		{ c: 'var(--dim)', fg: '#fff', shape: 'square' }
	];
	const t = $derived(TONES[index % TONES.length]);
	const Icon = $derived(otherProductIcon(p.icon));
	const link = $derived(otherProductHref(p));
	const href = $derived(preview ? undefined : (link ?? undefined));
	const external = $derived(href?.startsWith('http'));
</script>

<svelte:element
	this={href ? 'a' : 'div'}
	{href}
	target={external ? '_blank' : undefined}
	rel={external ? 'noopener' : undefined}
	style="--c:{t.c}; --cf:{t.fg}"
	class="card group bg-card border-border relative isolate flex min-w-0 flex-1 flex-col gap-5 overflow-hidden rounded-2xl border p-6 transition-[border-color,translate] duration-500 {href
		? 'hover:-translate-y-1'
		: ''}"
>
	<span class="shape {t.shape}" aria-hidden="true"></span>
	<span class="tile grid size-12 place-items-center rounded-xl"><Icon class="size-5" /></span>
	<div class="flex flex-1 flex-col gap-1.5">
		<h3 class="text-lg leading-snug font-semibold tracking-[-0.01em] break-words">{p.title}</h3>
		<p class="text-muted-foreground text-sm leading-relaxed break-words">{p.description}</p>
	</div>
	<div class="border-border flex flex-wrap items-end justify-between gap-2 border-t pt-4">
		<div>
			{#if p.startsFrom || (p.compareAtPrice && p.compareAtPrice > p.price)}
				<p class="text-muted-foreground flex gap-1.5 text-xs tabular-nums">
					{#if p.startsFrom}<span>mulai</span>{/if}
					{#if p.compareAtPrice && p.compareAtPrice > p.price}<span class="sr-only">harga sebelumnya</span><s>{rupiah(p.compareAtPrice)}</s>{/if}
				</p>
			{/if}
			<p class="price text-xl font-semibold tracking-tight tabular-nums">{p.price ? rupiah(p.price) : 'Gratis'}</p>
		</div>
		{#if link}
			<span
				class="go border-foreground/15 grid size-9 shrink-0 place-items-center rounded-full border transition-[background-color,color,border-color]"
				aria-hidden="true"
			>
				<ArrowUpRightIcon class="size-4 transition-transform duration-300 group-hover:rotate-45" />
			</span>
		{:else}
			<span class="text-muted-foreground pb-1 text-xs">Segera hadir</span>
		{/if}
	</div>
</svelte:element>

<style>
	.card:hover {
		border-color: color-mix(in oklab, var(--c) 45%, transparent);
	}
	.tile {
		background: var(--c);
		color: var(--cf);
		transition: transform 500ms cubic-bezier(0.34, 1.56, 0.64, 1);
	}
	.card:hover .tile {
		transform: rotate(-8deg) scale(1.08);
	}
	.price {
		color: var(--c);
	}
	.card:hover .go {
		background: var(--c);
		color: var(--cf);
		border-color: var(--c);
	}
	/* Bauhaus shape in the top-right corner, swells on hover */
	.shape {
		position: absolute;
		z-index: -1;
		top: -2.5rem;
		right: -2.5rem;
		width: 7.5rem;
		height: 7.5rem;
		background: var(--c);
		opacity: 0.1;
		transition:
			transform 700ms cubic-bezier(0.22, 1, 0.36, 1),
			opacity 500ms;
	}
	.card:hover .shape {
		transform: scale(1.6) rotate(25deg);
		opacity: 0.16;
	}
	.shape.circle {
		border-radius: 50%;
	}
	.shape.quarter {
		border-radius: 0 0 0 100%;
	}
	.shape.triangle {
		clip-path: polygon(0 0, 100% 0, 100% 100%);
	}
	.shape.square {
		border-radius: 0.75rem;
		rotate: 15deg;
	}
</style>
