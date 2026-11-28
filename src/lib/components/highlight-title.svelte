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
	 * `auto`: false = the highlighter only moves on hover.
	 * `roll`: one word slot that sits in a permanent highlight box and flips (3D roll) through
	 *   `words`; the box resizes to each word (measured once, CSS width transition) and its color
	 *   changes on every flip.
	 */
	let {
		lines,
		tag = 'h2',
		dimFrom = 1,
		stops,
		interval = 2400,
		auto = true,
		roll,
		class: className
	}: {
		lines: string[][];
		tag?: 'h1' | 'h2' | 'h3';
		dimFrom?: number;
		stops?: number[];
		interval?: number;
		auto?: boolean;
		roll?: { at: number; words: string[]; every?: number };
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
	// Rolling slot: current and previous word (the previous one flips out)
	let rollIdx = $state(0);
	let rollPrev = $state(-1);
	// Natural width of each rolling word, so the box can fit the current one
	let rollWidths = $state<number[]>([]);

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
				if (auto) setTimeout(() => route.length && light(route[0]), 700);
			}
		});
		io.observe(el!);
		const timer = setInterval(() => {
			if (!auto || !visible || hovering || document.hidden || !route.length || !shown) return;
			stop = (stop + 1) % route.length;
			light(route[stop]);
		}, interval);
		const rollTimer = roll
			? setInterval(() => {
					if (!visible || document.hidden || !shown) return;
					rollPrev = rollIdx;
					rollIdx = (rollIdx + 1) % roll.words.length;
				}, roll.every ?? 2200)
			: undefined;
		return () => {
			clearInterval(timer);
			clearInterval(rollTimer);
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
			{#if roll && roll.at === wi}
				{@const rc = HL[rollIdx % HL.length]}
				{@const rwW = rollWidths[rollIdx]}
				<span
					class="roller relative inline-grid grid-cols-[100%] justify-items-center align-bottom"
					style="--d:{wi * 55}ms; --hl:{rc.bg}; --hl-fg:{rc.fg}; {rwW ? `width:calc(${rwW}px + 0.2em)` : ''}"
				>
					{#each roll.words as rw, ri (ri)}
						<span
							class="rw col-start-1 row-start-1 whitespace-nowrap"
							class:cur={ri === rollIdx}
							class:out={ri === rollPrev}
							bind:offsetWidth={rollWidths[ri]}>{rw}</span
						>
					{/each}
				</span>{#if !w.last}{' '}{/if}
			{:else}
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
			{/if}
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
	/* Rolling slot: a fixed highlight box; words flip through it (transform/opacity only) */
	.go .roller {
		animation: word-in 650ms cubic-bezier(0.22, 1, 0.36, 1) var(--d) both;
	}
	.hltitle:not(.go) .roller {
		opacity: 0;
	}
	.roller {
		color: var(--hl-fg);
		padding-inline: 0.1em;
		perspective: 600px;
		/* Clip the roll vertically only: a longer word leaving may overhang the narrower box */
		clip-path: inset(0.06em -2em 0 -2em);
		transition: width 550ms cubic-bezier(0.65, 0, 0.35, 1);
	}
	.roller::before {
		content: '';
		position: absolute;
		inset: 0.1em 0 0.02em;
		z-index: -1;
		border-radius: 0.12em;
		background: var(--hl);
		transition: background-color 450ms;
	}
	.rw {
		transform: rotateX(-90deg) translateY(0.4em);
		opacity: 0;
		backface-visibility: hidden;
		transform-origin: 50% 50% -0.4em;
	}
	.rw.cur,
	.rw.out {
		transition:
			transform 600ms cubic-bezier(0.65, 0, 0.35, 1),
			opacity 400ms;
	}
	.rw.cur {
		transform: none;
		opacity: 1;
	}
	.rw.out:not(.cur) {
		transform: rotateX(90deg) translateY(-0.4em);
		opacity: 0;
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
