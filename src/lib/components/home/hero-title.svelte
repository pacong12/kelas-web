<script lang="ts">
	import { onMount, tick } from 'svelte';

	/**
	 * Home hero headline, animated:
	 *  - letters rise in one by one;
	 *  - a highlighter block glides between key words (morphing size and logo color); hovering a word
	 *    pulls it there;
	 *  - the verb cycles ngobrol / chat / curhat with a left-to-right "decode" scramble;
	 *  - letters near the cursor lift a little.
	 * The real sentence is in a visually hidden span for screen readers and search engines.
	 */

	const VERBS = ['ngobrol', 'chat', 'curhat'];
	// Words of the two lines; `verb` marks the rotating slot
	const LINE1 = ['Ngedit', 'video', 'cukup', '§verb'];
	const LINE2 = ['sama', 'Claude.'];
	const WORDS = [...LINE1, ...LINE2];
	const STOPS = [3, 5, 0]; // where the highlighter goes on its own: verb, Claude, Ngedit
	const HL = [
		{ bg: 'var(--primary)', fg: '#fff' },
		{ bg: 'var(--hot)', fg: '#fff' },
		{ bg: 'var(--bh-yellow)', fg: '#141414' }
	];
	const GLYPHS = 'abcdefghijklmnopqrstuvwxyz';

	let title: HTMLElement;
	let wordEls = $state<HTMLSpanElement[]>([]);
	let verbIndex = $state(0);
	let verbText = $state(VERBS[0]);
	let target = $state(-1);
	let colorIdx = $state(0);
	let box = $state({ x: 0, y: 0, w: 0, h: 0, on: false });
	let hovering = false;
	let lift = $state<number[]>([]);
	// After the entrance, new letters (from the verb swap) appear without replaying it
	let entered = $state(false);

	const textOf = (w: string) => (w === '§verb' ? verbText : w);

	function measure() {
		const el = wordEls[target];
		if (!el || !title) return;
		const t = title.getBoundingClientRect();
		const r = el.getBoundingClientRect();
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

	// Decode the next verb: letters resolve left to right through random glyphs
	function scrambleTo(next: string) {
		const from = verbText;
		const len = Math.max(from.length, next.length);
		const start = performance.now();
		const DUR = 520;
		const step = (now: number) => {
			const k = Math.min(1, (now - start) / DUR);
			const settled = Math.floor(k * len);
			let s = '';
			for (let i = 0; i < len; i++) {
				if (i < settled) s += next[i] ?? '';
				else if (i < next.length) s += GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
			}
			verbText = s;
			if (target === 3) measure();
			if (k < 1) requestAnimationFrame(step);
			else {
				verbText = next;
				tick().then(() => target === 3 && measure());
			}
		};
		requestAnimationFrame(step);
	}

	// Letters near the cursor lift
	let raf = 0;
	let mx = 0;
	let my = 0;
	function onMove(e: PointerEvent) {
		if (e.pointerType !== 'mouse') return;
		mx = e.clientX;
		my = e.clientY;
		if (raf) return;
		raf = requestAnimationFrame(() => {
			raf = 0;
			const chars = title.querySelectorAll<HTMLElement>('.ch');
			lift = Array.from(chars, (c) => {
				const r = c.getBoundingClientRect();
				const d = Math.hypot(mx - (r.left + r.width / 2), my - (r.top + r.height / 2));
				return Math.max(0, 1 - d / 140);
			});
		});
	}
	function onLeave() {
		hovering = false;
		lift = [];
	}

	onMount(() => {
		let timer: ReturnType<typeof setInterval>;
		let stop = 0;
		// Start gliding once the letters are in
		const enteredAt = setTimeout(() => (entered = true), 1900);
		const startAt = setTimeout(() => {
			moveTo(STOPS[0]);
			timer = setInterval(() => {
				if (document.hidden) return;
				if (!hovering) {
					stop = (stop + 1) % STOPS.length;
					// Each time the highlighter comes back to the verb, swap the verb
					if (STOPS[stop] === 3) {
						verbIndex = (verbIndex + 1) % VERBS.length;
						scrambleTo(VERBS[verbIndex]);
					}
					moveTo(STOPS[stop]);
				}
			}, 2100);
		}, 1100);
		const ro = new ResizeObserver(() => measure());
		ro.observe(title);
		document.fonts?.ready.then(() => measure());
		return () => {
			clearTimeout(startAt);
			clearTimeout(enteredAt);
			clearInterval(timer);
			ro.disconnect();
			cancelAnimationFrame(raf);
		};
	});

	// Running index of each character, for the entrance stagger and the lift
	const charStart = $derived.by(() => {
		let n = 0;
		return WORDS.map((w) => {
			const s = n;
			n += textOf(w).length;
			return s;
		});
	});
</script>

<h1
	bind:this={title}
	class="title display relative isolate text-[clamp(2.6rem,6.6vw,5rem)]"
	class:entered
	onpointermove={onMove}
	onpointerleave={onLeave}
>
	<span class="sr-only">Ngedit video cukup {VERBS[verbIndex]} sama Claude.</span>

	<!-- Highlighter -->
	<span
		class="marker absolute top-0 left-0 -z-10 rounded-[0.12em]"
		class:on={box.on}
		style="transform:translate({box.x}px,{box.y}px); width:{box.w}px; height:{box.h}px; background:{HL[colorIdx].bg}"
		aria-hidden="true"
	></span>

	<span aria-hidden="true">
		{#each WORDS as w, wi (wi)}
			{@const text = textOf(w)}
			{#if wi === LINE1.length}<br />{/if}
			<span
				bind:this={wordEls[wi]}
				class="word inline-block whitespace-nowrap"
				class:dim={wi >= LINE1.length}
				class:lit={target === wi}
				style={target === wi ? `color:${HL[colorIdx].fg}` : ''}
				role="presentation"
				onpointerenter={() => {
					hovering = true;
					moveTo(wi);
				}}
			>
				{#each text as ch, ci (ci)}
					{@const n = charStart[wi] + ci}
					<span class="ch inline-block" style="--n:{n}; --lift:{lift[n] ?? 0}">{ch}</span>
				{/each}
			</span>{#if wi < WORDS.length - 1 && wi !== LINE1.length - 1}{' '}{/if}
		{/each}
	</span>
</h1>

<style>
	/* Letters rise in, one after another */
	.ch {
		animation: char-in 750ms cubic-bezier(0.22, 1, 0.36, 1) calc(80ms + var(--n) * 22ms) both;
		transition: translate 300ms cubic-bezier(0.22, 1, 0.36, 1);
		translate: 0 calc(var(--lift) * -0.12em);
	}
	.entered .ch {
		animation: none;
	}
	@keyframes char-in {
		from {
			opacity: 0;
			transform: translateY(0.55em) rotate(8deg);
			filter: blur(6px);
		}
	}
	.word {
		transition: color 350ms;
	}
	/* Highlighter glides and morphs between words */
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
