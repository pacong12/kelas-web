<script lang="ts">
	import MoonIcon from '@lucide/svelte/icons/moon';
	import SunIcon from '@lucide/svelte/icons/sun';
	import { mode, setMode } from 'mode-watcher';
	import { cn } from '$lib/utils.js';

	/**
	 * Light / dark toggle. Until the visitor presses it the site follows the system theme; after that the
	 * choice is saved in this browser by mode-watcher. The new theme spreads as a circle from the button
	 * (View Transitions API); browsers without it get a short color fade instead of a hard flip.
	 */
	let { class: className }: { class?: string } = $props();

	const dark = $derived(mode.current === 'dark');

	function toggle(e: MouseEvent) {
		const next = dark ? 'light' : 'dark';
		const apply = () => {
			setMode(next);
			// Apply right away so the transition snapshot already has the new colors
			document.documentElement.classList.toggle('dark', next === 'dark');
			document.documentElement.style.colorScheme = next;
		};

		const root = document.documentElement;
		if (!document.startViewTransition) {
			root.classList.add('theme-fading');
			apply();
			setTimeout(() => root.classList.remove('theme-fading'), 450);
			return;
		}

		const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
		const x = r.left + r.width / 2;
		const y = r.top + r.height / 2;
		const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
		root.classList.add('theme-switch');
		const transition = document.startViewTransition(apply);
		transition.finished.finally(() => root.classList.remove('theme-switch'));
		transition.ready.then(() => {
			root.animate(
				{ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
				{ duration: 600, easing: 'cubic-bezier(.65,0,.35,1)', pseudoElement: '::view-transition-new(root)' }
			);
		});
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
	<SunIcon
		aria-hidden="true"
		class="col-start-1 row-start-1 size-4 transition-[rotate,scale,opacity] duration-500 ease-[cubic-bezier(.34,1.56,.64,1)] {dark
			? 'scale-0 -rotate-90 opacity-0'
			: 'scale-100 rotate-0 opacity-100'}"
	/>
	<MoonIcon
		aria-hidden="true"
		class="col-start-1 row-start-1 size-4 transition-[rotate,scale,opacity] duration-500 ease-[cubic-bezier(.34,1.56,.64,1)] {dark
			? 'scale-100 rotate-0 opacity-100'
			: 'scale-0 rotate-90 opacity-0'}"
	/>
</button>
