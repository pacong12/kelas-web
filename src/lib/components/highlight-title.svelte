<script lang="ts">
	import { onMount } from 'svelte';
	import { cn } from '$lib/utils.js';

	/**
	 * Heading whose highlighter moves from word to word in the logo colors; hovering a word moves it
	 * there. Kept light on purpose: every word owns its highlight (a ::before that sweeps in/out with
	 * a transform), so nothing is measured, laid out or animated in JS per frame. Words rise in once
	 * when the heading first comes into view, and the highlighter only cycles while it's on screen.
	 *
	 * `lines`: words per line (lines from `dimFrom` on use the dimmed second-line color).
	 * `stops`: word indices (across all lines) to visit; by default the longest words.
	 */
	let {
		lines,
		tag = 'h2',
		dimFrom = 1,
		stops,
		interval = 2400,
		class: className
	}: {
		lines: string[][];
		tag?: 'h1' | 'h2' | 'h3';
		dimFrom?: number;
		stops?: number[];
		interval?: number;
		class?: string;
	} = $props();

	const HL = [
		{ bg: 'var(--primary)', fg: '#fff' },
		{ bg: 'var(--hot)', fg: '#fff' },
		{ bg: 'var(--bh-yellow)', fg: '#141414' }
	];

	const words = $derived(lines.flatMap((l, li) => l.map((w, wi) => ({ text: w, line: li, last: wi === l.length - 1 }))));
	const route = $derived.by(() => {
		if (stops?.length) return stops;
		return words
			.map((w, i) => ({ i, len: w.text.replace(/[^\p{L}\p{N}]/gu, '').length }))
			.filter((w) => w.len >= 3)
			.sort((a, b) => b.len - a.len)
			.slice(0, 3)
			.map((w) => w.i)
			.sort((a, b) => a - b);
	});

	let el = $state<HTMLElement>();
	let active = $state(-1);
	// Color given to each word the last time it was lit (kept while it sweeps out)
	let colorOf = $state<number[]>([]);
	let turn = 0;
	let shown = $state(false);
	let hovering = false;

	function light(i: number) {
		if (i === active) return;
		turn = (turn + 1) % HL.length;
		colorOf[i] = turn;
		active = i;
	}

	onMount(() => {
		let stop = 0;
		let visible = false;
		const io = new IntersectionObserver(([e]) => {
			visible = e.isIntersecting;
			if (visible && !shown) {
				shown = true;
				setTimeout(() => route.length && light(route[0]), 700);
			}
		});
		io.observe(el!);
		const timer = setInterval(() => {
			if (!visible || hovering || document.hidden || !route.length || !shown) return;
			stop = (stop + 1) % route.length;
			light(route[stop]);
		}, interval);
		return () => {
			clearInterval(timer);
			io.disconnect();
		};
	});
</script>

<!-- Pointer handlers only move the decorative highlighter; the element is a real heading tag -->
<!-- svelte-ignore a11y_no_static_element_interactions -->
<svelte:element
	this={tag}
	bind:this={el}
	class={cn('hltitle display relative isolate', shown && 'go', className)}
	onpointerleave={() => (hovering = false)}
>
	<span class="sr-only">{lines.map((l) => l.join(' ')).join(' ')}</span>
	<span aria-hidden="true">
		{#each words as w, wi (wi)}
			{#if wi > 0 && w.line !== words[wi - 1].line}<br />{/if}
			{@const c = HL[colorOf[wi] ?? 0]}
			<span
				class="word relative inline-block"
				class:dim={w.line >= dimFrom}
				class:lit={active === wi}
				style="--d:{wi * 55}ms; --hl:{c.bg}; --hl-fg:{c.fg}"
				role="presentation"
				onpointerenter={() => {
					hovering = true;
					light(wi);
				}}>{w.text}</span
			>{#if !w.last}{' '}{/if}
		{/each}
	</span>
</svelte:element>

<style>
	/* Words rise in once (transform/opacity only) */
	.hltitle:not(.go) .word {
		opacity: 0;
	}
	.go .word {
		animation: word-in 650ms cubic-bezier(0.22, 1, 0.36, 1) var(--d) both;
	}
	@keyframes word-in {
		from {
			opacity: 0;
			transform: translateY(0.35em);
		}
	}
	/* Each word's own highlighter: sweeps in from the left, out to the right */
	.word {
		transition: color 300ms;
	}
	.word::before {
		content: '';
		position: absolute;
		inset: 0.1em -0.08em 0.02em;
		z-index: -1;
		border-radius: 0.12em;
		background: var(--hl);
		transform: scaleX(0);
		transform-origin: right;
		transition: transform 500ms cubic-bezier(0.65, 0, 0.35, 1);
	}
	.word.lit {
		color: var(--hl-fg);
	}
	.word.lit::before {
		transform: scaleX(1);
		transform-origin: left;
	}
</style>
