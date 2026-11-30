<script lang="ts">
	import ArrowRightIcon from '@lucide/svelte/icons/arrow-right';
	import { rupiah } from '$lib/format.js';

	/**
	 * Buy bar that slides up from the bottom once the hero is gone, and hides again wherever a buy button
	 * is already on screen (elements matching `hideOn`).
	 */
	let {
		title,
		price,
		before,
		href,
		hideOn,
		rescan
	}: {
		title: string;
		price: number;
		before: number | null;
		href: string;
		hideOn: string;
		/** Changes when sections were added after load, so they're observed too */
		rescan?: unknown;
	} = $props();

	let visible = $state(false);
	$effect(() => {
		void rescan;
		const seen = new Set<Element>();
		const io = new IntersectionObserver((entries) => {
			for (const e of entries) e.isIntersecting ? seen.add(e.target) : seen.delete(e.target);
			visible = seen.size === 0;
		});
		document.querySelectorAll(hideOn).forEach((el) => io.observe(el));
		return () => io.disconnect();
	});
</script>

<div class="bar fixed inset-x-3 bottom-3 z-30 mx-auto flex max-w-xl items-center gap-4 rounded-2xl py-2.5 pr-2.5 pl-5" class:on={visible} inert={!visible}>
	<div class="min-w-0 flex-1">
		<p class="truncate text-xs text-white/80">{title}</p>
		<p class="flex items-baseline gap-2">
			<span class="text-lg font-semibold tabular-nums">{rupiah(price)}</span>
			{#if before}<s class="truncate text-xs text-white/70 tabular-nums">{rupiah(before)}</s>{/if}
		</p>
	</div>
	<a {href} class="cta group/c">Beli kelas <ArrowRightIcon class="size-4 transition-transform group-hover/c:translate-x-1" /></a>
</div>

<style>
	.bar {
		background: #141414;
		color: #fff;
		box-shadow:
			inset 0 0 0 1px rgb(255 255 255 / 0.14),
			0 24px 60px -20px rgb(0 0 0 / 0.7);
		margin-bottom: env(safe-area-inset-bottom);
		opacity: 0;
		transform: translateY(140%);
		transition:
			transform 500ms cubic-bezier(0.22, 1, 0.36, 1),
			opacity 300ms;
	}
	.bar.on {
		opacity: 1;
		transform: none;
	}
	.cta {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		flex-shrink: 0;
		height: 2.9rem;
		padding-inline: 1.15rem;
		border-radius: 0.8rem;
		background: #f2b705;
		color: #141414;
		font-weight: 600;
		transition: transform 250ms cubic-bezier(0.34, 1.56, 0.64, 1);
	}
	.cta:active {
		transform: scale(0.95);
	}
	.cta:focus-visible {
		outline: 3px solid #fff;
		outline-offset: 2px;
	}
</style>
