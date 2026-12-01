<script module lang="ts">
	let transitionTimeout: ReturnType<typeof setTimeout>;
</script>

<script lang="ts">
	import MoonIcon from '@lucide/svelte/icons/moon';
	import SunIcon from '@lucide/svelte/icons/sun';
	import { mode, setMode } from 'mode-watcher';
	import { cn } from '$lib/utils.js';

	let { class: className }: { class?: string } = $props();

	const dark = $derived(mode.current === 'dark');
	let presses = $state(0);

	function toggle() {
		const root = document.documentElement;
		clearTimeout(transitionTimeout);
		root.classList.add('theme-transition');
		void getComputedStyle(document.body).transitionDuration;
		setMode(dark ? 'light' : 'dark');
		presses += 1;
		transitionTimeout = setTimeout(() => root.classList.remove('theme-transition'), 260);
	}
</script>

<button
	type="button"
	onclick={toggle}
	aria-label={dark ? 'Ganti ke mode terang' : 'Ganti ke mode gelap'}
	aria-pressed={dark}
	title={dark ? 'Mode terang' : 'Mode gelap'}
	class={cn(
		'border-foreground/15 hover:bg-foreground/5 hover:border-foreground/25 focus-visible:ring-ring relative grid size-9 shrink-0 place-items-center overflow-hidden rounded-full border outline-none transition-[background-color,border-color,scale] focus-visible:ring-3 active:scale-90',
		className
	)}
>
	{#if presses}
		{#key presses}
			<span class="theme-pulse" class:to-dark={dark} aria-hidden="true"></span>
		{/key}
	{/if}
	<SunIcon
		aria-hidden="true"
		class="col-start-1 row-start-1 size-4 motion-safe:transition-[rotate,scale,opacity] motion-safe:duration-250 ease-out {dark
			? 'scale-0 -rotate-90 opacity-0'
			: 'scale-100 rotate-0 opacity-100'}"
	/>
	<MoonIcon
		aria-hidden="true"
		class="col-start-1 row-start-1 size-4 motion-safe:transition-[rotate,scale,opacity] motion-safe:duration-250 ease-out {dark
			? 'scale-100 rotate-0 opacity-100'
			: 'scale-0 rotate-90 opacity-0'}"
	/>
</button>

<style>
	.theme-pulse {
		position: absolute;
		inset: 1px;
		border: 2px solid #b77911;
		border-radius: inherit;
		pointer-events: none;
		animation: pulse 250ms ease-out both;
	}
	.theme-pulse.to-dark {
		border-color: #7392e3;
	}
	@keyframes pulse {
		from { opacity: 0.85; transform: scale(0.65); }
		to { opacity: 0; transform: scale(1); }
	}
	@media (prefers-reduced-motion: reduce) {
		.theme-pulse {
			animation-name: pulse-opacity;
			animation-duration: 180ms;
		}
		@keyframes pulse-opacity {
			from { opacity: 0.7; }
			to { opacity: 0; }
		}
	}
</style>
