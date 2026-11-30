<script lang="ts">
	import ArrowUpRightIcon from '@lucide/svelte/icons/arrow-up-right';
	import FileVideoIcon from '@lucide/svelte/icons/file-video';
	import MusicIcon from '@lucide/svelte/icons/music';
	import ScissorsIcon from '@lucide/svelte/icons/scissors';
	import ZapIcon from '@lucide/svelte/icons/zap';
	import { reveal } from '$lib/motion.js';
	import { OTHER_PRODUCTS } from '$lib/other-products.js';

	/**
	 * "Produk lain" as cards in the logo colors. Each card has a Bauhaus shape in its corner
	 * (circle, quarter, triangle, square) that swells on hover, and its icon tile tilts.
	 */
	const ICONS = { sfx: MusicIcon, template: FileVideoIcon, service: ScissorsIcon, motion: ZapIcon };
	const TONES = [
		{ c: 'var(--primary)', fg: '#fff', shape: 'circle' },
		{ c: 'var(--hot)', fg: '#fff', shape: 'quarter' },
		{ c: 'var(--bh-yellow)', fg: '#141414', shape: 'triangle' },
		{ c: 'var(--dim)', fg: '#fff', shape: 'square' }
	];
</script>

<ul class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
	{#each OTHER_PRODUCTS as p, i (p.title)}
		{@const Icon = ICONS[p.icon]}
		{@const t = TONES[i % TONES.length]}
		<li use:reveal style="--d:{i * 80}ms; --c:{t.c}; --cf:{t.fg}" class="flex">
			<svelte:element
				this={p.href ? 'a' : 'div'}
				href={p.href}
				target={p.href?.startsWith('http') ? '_blank' : undefined}
				rel={p.href?.startsWith('http') ? 'noopener' : undefined}
				class="card group bg-card border-border relative isolate flex flex-1 flex-col gap-5 overflow-hidden rounded-2xl border p-6 transition-[border-color,translate] duration-500 {p.href
					? 'hover:-translate-y-1'
					: ''}"
			>
				<span class="shape {t.shape}" aria-hidden="true"></span>
				<span class="tile grid size-12 place-items-center rounded-xl"><Icon class="size-5" /></span>
				<div class="flex flex-1 flex-col gap-1.5">
					<h3 class="text-lg leading-snug font-semibold tracking-[-0.01em]">{p.title}</h3>
					<p class="text-muted-foreground text-sm leading-relaxed">{p.body}</p>
				</div>
				<div class="border-border flex items-end justify-between gap-3 border-t pt-4">
					<p class="price flex items-baseline gap-1.5">
						{#if p.pricePrefix}<span class="text-muted-foreground text-xs">{p.pricePrefix}</span>{/if}
						<span class="text-2xl font-semibold tracking-tight tabular-nums">{p.price}</span>
					</p>
					{#if p.href}
						<span
							class="go border-foreground/15 grid size-9 shrink-0 place-items-center rounded-full border transition-[background-color,color,border-color]"
							aria-hidden="true"
						>
							<ArrowUpRightIcon class="size-4 transition-transform duration-300 group-hover:rotate-45" />
						</span>
					{:else}
						<span class="text-muted-foreground text-xs">Segera hadir</span>
					{/if}
				</div>
			</svelte:element>
		</li>
	{/each}
</ul>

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
