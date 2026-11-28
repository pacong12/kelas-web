<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { cn } from '$lib/utils.js';

	/**
	 * Heading with a highlighter that glides between words (logo colors, morphing to each word),
	 * letters that rise in, and letters that lift near the cursor. Hovering a word pulls the
	 * highlighter to it. Same feel as the home hero (hero-title.svelte), for any text.
	 *
	 * `lines`: words per line (lines after `dimFrom` use the dimmed second-line color).
	 * `stops`: word indices (across all lines) the highlighter visits; by default the longest words.
	 */
	let {
		lines,
		tag = 'h2',
		dimFrom = 1,
		stops,
		interval = 2400,
		class: className,
		id
	}: {
		lines: string[][];
		tag?: 'h1' | 'h2' | 'h3';
		dimFrom?: number;
		stops?: number[];
		interval?: number;
		class?: string;
		id?: string;
	} = $props();

	const HL = [
		{ bg: 'var(--primary)', fg: '#fff' },
		{ bg: 'var(--hot)', fg: '#fff' },
		{ bg: 'var(--bh-yellow)', fg: '#141414' }
	];

	const words = $derived(lines.flatMap((l, li) => l.map((w, wi) => ({ text: w, line: li, last: wi === l.length - 1 }))));
	// Default stops: up to three of the longest words, kept in reading order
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
	const charStart = $derived.by(() => {
		let n = 0;
		return words.map((w) => {
			const s = n;
			n += w.text.length;
			return s;
		});
	});

	let el = $state<HTMLElement>();
	let wordEls = $state<HTMLSpanElement[]>([]);
	let target = $state(-1);
	let colorIdx = $state(0);
	let box = $state({ x: 0, y: 0, w: 0, h: 0, on: false });
	let lift = $state<number[]>([]);
	let entered = $state(false);
	// Letters animate in only once the heading is on screen
	let shown = $state(false);
	let hovering = false;

	function measure() {
		const w = wordEls[target];
		if (!w || !el) return;
		const t = el.getBoundingClientRect();
		const r = w.getBoundingClientRect();
		const padX = r.height * 0.08;
		box = { x: r.left - t.left - padX, y: r.top - t.top + r.height * 0.1, w: r.width + padX * 2, h: r.height * 0.86, on: true };
	}

	async function moveTo(i: number) {
		if (i === target) return;
		target = i;
		colorIdx = (colorIdx + 1) % HL.length;
		await tick();
		measure();
	}

	let raf = 0;
	let mx = 0;
	let my = 0;
	function onMove(e: PointerEvent) {
		if (e.pointerType !== 'mouse' || !el) return;
		mx = e.clientX;
		my = e.clientY;
		if (raf) return;
		raf = requestAnimationFrame(() => {
			raf = 0;
			lift = Array.from(el!.querySelectorAll<HTMLElement>('.ch'), (c) => {
				const r = c.getBoundingClientRect();
				return Math.max(0, 1 - Math.hypot(mx - (r.left + r.width / 2), my - (r.top + r.height / 2)) / 130);
			});
		});
	}

	onMount(() => {
		let timer: ReturnType<typeof setInterval> | undefined;
		let stop = 0;
		let started = false;
		const start = () => {
			if (started || !route.length) return;
			started = true;
			moveTo(route[0]);
			timer = setInterval(() => {
				if (document.hidden || hovering || !route.length) return;
				stop = (stop + 1) % route.length;
				moveTo(route[stop]);
			}, interval);
		};
		// Start when the heading is on screen (after its letters are in)
		const io = new IntersectionObserver(([e]) => {
			if (!e.isIntersecting) return;
			shown = true;
			setTimeout(start, 900);
			setTimeout(() => (entered = true), 1600);
			io.disconnect();
		});
		io.observe(el!);
		const ro = new ResizeObserver(() => measure());
		ro.observe(el!);
		document.fonts?.ready.then(() => measure());
		return () => {
			clearInterval(timer);
			io.disconnect();
			ro.disconnect();
			cancelAnimationFrame(raf);
		};
	});
</script>

<!-- Pointer handlers only drive the decorative letter lift; the element is a real heading tag -->
<!-- svelte-ignore a11y_no_static_element_interactions -->
<svelte:element
	this={tag}
	bind:this={el}
	{id}
	class={cn('hltitle display relative isolate', shown && 'go', entered && 'entered', className)}
	onpointermove={onMove}
	onpointerleave={() => {
		hovering = false;
		lift = [];
	}}
>
	<span class="sr-only">{lines.map((l) => l.join(' ')).join(' ')}</span>
	<span
		class="marker absolute top-0 left-0 -z-10 rounded-[0.12em]"
		class:on={box.on}
		style="transform:translate({box.x}px,{box.y}px); width:{box.w}px; height:{box.h}px; background:{HL[colorIdx].bg}"
		aria-hidden="true"
	></span>
	<span aria-hidden="true">
		{#each words as w, wi (wi)}
			{#if wi > 0 && w.line !== words[wi - 1].line}<br />{/if}
			<span
				bind:this={wordEls[wi]}
				class="word inline-block"
				class:dim={w.line >= dimFrom}
				style={target === wi ? `color:${HL[colorIdx].fg}` : ''}
				role="presentation"
				onpointerenter={() => {
					hovering = true;
					moveTo(wi);
				}}
			>
				{#each w.text as ch, ci (ci)}
					{@const n = charStart[wi] + ci}
					<span class="ch inline-block" style="--n:{n}; --lift:{lift[n] ?? 0}">{ch}</span>
				{/each}
			</span>{#if !w.last}{' '}{/if}
		{/each}
	</span>
</svelte:element>

<style>
	.hltitle:not(.go) .ch {
		opacity: 0;
	}
	.go .ch {
		animation: char-in 700ms cubic-bezier(0.22, 1, 0.36, 1) calc(60ms + var(--n) * 18ms) both;
	}
	.ch {
		transition: translate 300ms cubic-bezier(0.22, 1, 0.36, 1);
		translate: 0 calc(var(--lift) * -0.12em);
	}
	.entered .ch {
		animation: none;
	}
	@keyframes char-in {
		from {
			opacity: 0;
			transform: translateY(0.5em) rotate(6deg);
		}
	}
	.word {
		transition: color 350ms;
	}
	.marker {
		opacity: 0;
		transition:
			transform 650ms cubic-bezier(0.65, 0, 0.35, 1),
			width 650ms cubic-bezier(0.65, 0, 0.35, 1),
			height 650ms cubic-bezier(0.65, 0, 0.35, 1),
			background-color 450ms,
			opacity 400ms;
	}
	.marker.on {
		opacity: 1;
	}
</style>
