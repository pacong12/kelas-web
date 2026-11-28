<script lang="ts">
	import { onMount } from 'svelte';
	import type { HTMLAnchorAttributes } from 'svelte/elements';
	import { cn } from '$lib/utils.js';

	/**
	 * Interactive framix logo (site header, app sidebar): the red sun and yellow triangle lean toward
	 * the cursor (anywhere on the page, like eyes), hovering makes the sun hop and the wordmark wave,
	 * and a click spins the mark. Pointer tracking is throttled to one update per animation frame.
	 * `subtitle` adds a second line under the wordmark; other attributes (e.g. the sidebar menu
	 * button's props) are passed to the link.
	 */
	let {
		href = '/',
		class: className,
		subtitle,
		textClass,
		onclick,
		...rest
	}: HTMLAnchorAttributes & { subtitle?: string; textClass?: string } = $props();

	const LETTERS = [...'framix'];
	let mark: SVGSVGElement;
	let mx = $state(0);
	let my = $state(0);
	let spins = $state(0);

	onMount(() => {
		if (!matchMedia('(pointer: fine)').matches) return;
		let pending = false;
		let x = 0;
		let y = 0;
		const onMove = (e: PointerEvent) => {
			x = e.clientX;
			y = e.clientY;
			if (pending) return;
			pending = true;
			requestAnimationFrame(() => {
				pending = false;
				const r = mark.getBoundingClientRect();
				const dx = x - (r.left + r.width / 2);
				const dy = y - (r.top + r.height / 2);
				const len = Math.hypot(dx, dy) || 1;
				const pull = Math.min(1, len / 240);
				mx = (dx / len) * pull;
				my = (dy / len) * pull;
			});
		};
		addEventListener('pointermove', onMove, { passive: true });
		return () => removeEventListener('pointermove', onMove);
	});
</script>

<a
	aria-label={subtitle ? `framix — ${subtitle}` : 'framix — beranda'}
	{...rest}
	{href}
	class={cn('brand flex items-center gap-2 outline-none', className)}
	onclick={(e) => {
		spins++;
		onclick?.(e);
	}}
>
	<svg
		bind:this={mark}
		viewBox="0 0 100 100"
		class="mark size-7! shrink-0 rounded-[6px]"
		style="--mx:{mx}; --my:{my}; rotate:{spins * 360}deg"
		aria-hidden="true"
	>
		<rect width="100" height="100" fill="#1E3F8F" />
		<g class="hop"><circle class="sun" cx="28.5" cy="28.5" r="20.5" fill="#D72B1F" /></g>
		<path class="tri" d="M100 51.5V100H51.5Z" fill="#F2B705" />
		<path d="M48.2 0h3.6v100h-3.6zM0 48.2h100v3.6H0z" fill="#141414" />
	</svg>
	{#if subtitle}
		<span class={cn('grid flex-1 text-left leading-tight', textClass)} aria-hidden="true">
			<span class="word font-display truncate text-lg font-bold tracking-tight">
				{#each LETTERS as ch, i (i)}<span style="--i:{i}">{ch}</span>{/each}
			</span>
			<span class="text-muted-foreground truncate text-xs">{subtitle}</span>
		</span>
	{:else}
		<span class={cn('word font-display text-xl font-semibold tracking-[-0.04em]', textClass)} aria-hidden="true">
			{#each LETTERS as ch, i (i)}<span style="--i:{i}">{ch}</span>{/each}
		</span>
	{/if}
</a>

<style>
	.mark {
		transition:
			rotate 800ms cubic-bezier(0.34, 1.56, 0.64, 1),
			scale 150ms ease-out;
	}
	.brand:active .mark {
		scale: 0.88;
	}
	.brand:focus-visible .mark {
		outline: 3px solid var(--ring);
		outline-offset: 3px;
	}
	/* Look toward the cursor */
	.sun {
		transform: translate(calc(var(--mx) * 9px), calc(var(--my) * 9px));
		transition: transform 300ms cubic-bezier(0.22, 1, 0.36, 1);
	}
	.tri {
		transform: translate(calc(var(--mx) * -5px), calc(var(--my) * -5px));
		transition: transform 300ms cubic-bezier(0.22, 1, 0.36, 1);
	}
	/* Hover: the sun hops, the letters wave */
	.brand:hover .hop {
		animation: hop 600ms cubic-bezier(0.34, 1.56, 0.64, 1);
	}
	.word span {
		display: inline-block;
	}
	.brand:hover .word span {
		animation: wave 500ms cubic-bezier(0.34, 1.56, 0.64, 1) calc(var(--i) * 45ms);
	}
	.brand:hover .word span:nth-child(3n + 1) {
		color: var(--bh-red);
	}
	.brand:hover .word span:nth-child(3n + 2) {
		color: var(--primary);
	}
	.word span {
		transition: color 250ms;
	}
	@keyframes hop {
		40% {
			transform: translateY(-14px);
		}
	}
	@keyframes wave {
		40% {
			transform: translateY(-6px) rotate(-6deg);
		}
	}
</style>
