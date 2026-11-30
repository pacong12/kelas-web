<script lang="ts">
	import { onMount } from 'svelte';
	import Volume2Icon from '@lucide/svelte/icons/volume-2';
	import VolumeXIcon from '@lucide/svelte/icons/volume-x';

	/**
	 * Giant "framix" at the bottom of the home page, made to be played with:
	 *  - hover a letter: it plays its own note (pentatonic, synthesized with Web Audio, no files),
	 *    jumps, takes a logo color, and its neighbours ripple;
	 *  - letters near the cursor get bolder (Geist is a variable font);
	 *  - click/tap: a chord and a burst of Bauhaus shapes from the pointer;
	 *  - idle: an occasional silent wave.
	 * Browsers only allow sound after the visitor has clicked/tapped/typed once on the page; the
	 * hint below the word says so until then. The sound switch is remembered in this browser.
	 */

	const LETTERS = [...'framix'];
	// C major pentatonic, one note per letter
	const NOTES = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
	const COLORS = ['var(--dim)', 'var(--hot)', 'var(--bh-yellow)'];
	const SHAPES = ['circle', 'square', 'triangle', 'quarter'] as const;

	let section: HTMLElement;
	let letterEls = $state<HTMLSpanElement[]>([]);

	// Per-letter animation state: a counter (re-triggers the jump) and its strength
	let jumps = $state(LETTERS.map(() => ({ n: 0, s: 1 })));
	let colorOf = $state<number[]>(LETTERS.map(() => -1));
	let weights = $state<number[]>(LETTERS.map(() => 600));
	let bursts = $state<{ id: number; x: number; y: number; dx: number; dy: number; r: number; shape: string; color: string }[]>([]);

	let soundOn = $state(true);
	let unlocked = $state(false);
	let ctx: AudioContext | null = null;
	let lastPlay: number[] = LETTERS.map(() => 0);
	let lastActivity = 0;
	let burstId = 0;

	// ── Sound ──
	function unlock() {
		if (!ctx) {
			const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
			if (!AC) return;
			ctx = new AC();
		}
		ctx.resume().then(() => (unlocked = ctx?.state === 'running'));
	}

	function pluck(freq: number, vol = 0.16, len = 0.7) {
		if (!soundOn || !ctx || ctx.state !== 'running') return;
		const t = ctx.currentTime;
		const out = ctx.createGain();
		out.gain.setValueAtTime(0.0001, t);
		out.gain.linearRampToValueAtTime(vol, t + 0.006);
		out.gain.exponentialRampToValueAtTime(0.0001, t + len);
		const tone = ctx.createOscillator();
		tone.type = 'triangle';
		tone.frequency.setValueAtTime(freq, t);
		const shimmer = ctx.createOscillator();
		shimmer.type = 'sine';
		shimmer.frequency.setValueAtTime(freq * 2, t);
		const shimmerGain = ctx.createGain();
		shimmerGain.gain.value = 0.25;
		tone.connect(out);
		shimmer.connect(shimmerGain).connect(out);
		out.connect(ctx.destination);
		tone.start(t);
		shimmer.start(t);
		tone.stop(t + len + 0.05);
		shimmer.stop(t + len + 0.05);
	}

	function toggleSound() {
		soundOn = !soundOn;
		try {
			localStorage.setItem('framix-sound', soundOn ? '1' : '0');
		} catch {
			/* storage blocked: the choice just isn't remembered */
		}
		if (soundOn) {
			unlock();
			setTimeout(() => pluck(NOTES[2], 0.12), 30);
		}
	}

	// ── Motion ──
	function jump(i: number, strength = 1) {
		if (i < 0 || i >= LETTERS.length) return;
		jumps[i] = { n: jumps[i].n + 1, s: strength };
	}

	function hit(i: number, withSound = true) {
		lastActivity = performance.now();
		jump(i, 1);
		setTimeout(() => {
			jump(i - 1, 0.45);
			jump(i + 1, 0.45);
		}, 70);
		setTimeout(() => {
			jump(i - 2, 0.2);
			jump(i + 2, 0.2);
		}, 140);
		colorOf[i] = (colorOf[i] + 1) % COLORS.length;
		const now = performance.now();
		if (withSound && now - lastPlay[i] > 110) {
			lastPlay[i] = now;
			pluck(NOTES[i]);
		}
	}

	function burst(e: PointerEvent, i: number) {
		const r = section.getBoundingClientRect();
		const x = e.clientX - r.left;
		const y = e.clientY - r.top;
		const fresh = Array.from({ length: 10 }, (_, k) => {
			const ang = (k / 10) * Math.PI * 2 + Math.random() * 0.5;
			const dist = 90 + Math.random() * 120;
			return {
				id: ++burstId,
				x,
				y,
				dx: Math.cos(ang) * dist,
				dy: Math.sin(ang) * dist - 40,
				r: Math.random() * 540 - 270,
				shape: SHAPES[k % SHAPES.length],
				color: ['#1E3F8F', '#D72B1F', '#F2B705'][k % 3]
			};
		});
		bursts = [...bursts, ...fresh];
		const ids = new Set(fresh.map((b) => b.id));
		setTimeout(() => (bursts = bursts.filter((b) => !ids.has(b.id))), 1000);
		// A little chord
		pluck(NOTES[i], 0.14, 0.9);
		setTimeout(() => pluck(NOTES[i] * 1.25, 0.1, 0.8), 60);
		setTimeout(() => pluck(NOTES[i] * 1.5, 0.08, 0.8), 120);
		jump(i, 1.6);
	}

	// Letters near the pointer get bolder
	let raf = 0;
	let px = 0;
	function onMove(e: PointerEvent) {
		if (e.pointerType !== 'mouse') return;
		px = e.clientX;
		lastActivity = performance.now();
		if (raf) return;
		raf = requestAnimationFrame(() => {
			raf = 0;
			weights = letterEls.map((el) => {
				if (!el) return 600;
				const r = el.getBoundingClientRect();
				const d = Math.abs(px - (r.left + r.width / 2));
				const k = Math.max(0, 1 - d / (r.width * 1.8));
				return Math.round(420 + 280 * k);
			});
		});
	}
	function onLeave() {
		weights = LETTERS.map(() => 600);
	}

	onMount(() => {
		try {
			soundOn = localStorage.getItem('framix-sound') !== '0';
		} catch {
			/* keep default */
		}
		// Browsers allow audio only after a gesture: unlock on the first one anywhere
		const first = () => {
			unlock();
			removeEventListener('pointerdown', first);
			removeEventListener('keydown', first);
		};
		addEventListener('pointerdown', first);
		addEventListener('keydown', first);

		// Idle wave while visible and untouched
		let visible = false;
		const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
		io.observe(section);
		const id = setInterval(() => {
			if (!visible || document.hidden || performance.now() - lastActivity < 4000) return;
			LETTERS.forEach((_, i) => setTimeout(() => jump(i, 0.5), i * 90));
		}, 5500);

		return () => {
			clearInterval(id);
			io.disconnect();
			cancelAnimationFrame(raf);
			removeEventListener('pointerdown', first);
			removeEventListener('keydown', first);
		};
	});
</script>

<section
	bind:this={section}
	class="border-border relative isolate overflow-hidden border-t px-4 pt-16 pb-10 select-none md:pt-24"
	aria-label="framix"
	onpointermove={onMove}
	onpointerleave={onLeave}
>
	<p
		class="wordmark display flex justify-center text-[clamp(5rem,25vw,24rem)] leading-[0.78] tracking-[-0.06em]"
		aria-hidden="true"
	>
		{#each LETTERS as ch, i (i)}
			<span
				bind:this={letterEls[i]}
				class="letter relative cursor-pointer"
				style="font-weight:{weights[i]}; color:{colorOf[i] >= 0 ? COLORS[colorOf[i]] : 'inherit'}"
				role="presentation"
				onpointerenter={() => hit(i)}
				onpointerdown={(e) => {
					unlock();
					if (e.pointerType !== 'mouse') hit(i);
					burst(e, i);
				}}
			>
				{#key jumps[i].n}
					<span class="jump inline-block" style="--s:{jumps[i].n ? jumps[i].s : 0}">{ch}</span>
				{/key}
			</span>
		{/each}
	</p>

	<!-- Burst shapes -->
	{#each bursts as b (b.id)}
		<span
			class="shard pointer-events-none absolute {b.shape}"
			style="left:{b.x}px; top:{b.y}px; --dx:{b.dx}px; --dy:{b.dy}px; --r:{b.r}deg; background:{b.color}"
			aria-hidden="true"
		></span>
	{/each}

	<div class="text-muted-foreground mx-auto mt-8 flex max-w-6xl flex-wrap items-center justify-between gap-3 text-xs">
		<p>
			Arahkan kursor (atau ketuk) tiap huruf, lalu klik.
			{#if soundOn && !unlocked}<span class="text-hot">Klik sekali di mana saja untuk menyalakan suara.</span>{/if}
		</p>
		<button
			type="button"
			onclick={toggleSound}
			aria-pressed={soundOn}
			class="border-foreground/15 hover:bg-foreground/5 hover:text-foreground flex items-center gap-2 rounded-full border px-3 py-1.5 transition-colors active:scale-95"
		>
			{#if soundOn}<Volume2Icon class="size-3.5" /> Suara nyala{:else}<VolumeXIcon class="size-3.5" /> Suara mati{/if}
		</button>
	</div>
</section>

<style>
	.letter {
		transition:
			font-weight 350ms cubic-bezier(0.22, 1, 0.36, 1),
			color 300ms;
	}
	/* Jump: height scales with --s (1 = the hovered letter, smaller for neighbours) */
	.jump {
		animation: jump 650ms cubic-bezier(0.34, 1.56, 0.64, 1);
	}
	@keyframes jump {
		30% {
			transform: translateY(calc(var(--s) * -16%)) rotate(calc(var(--s) * -6deg)) scale(calc(1 + var(--s) * 0.06));
		}
		60% {
			transform: translateY(calc(var(--s) * 3%)) rotate(calc(var(--s) * 2deg));
		}
	}
	/* Shapes flying out of a click */
	.shard {
		width: 18px;
		height: 18px;
		margin: -9px 0 0 -9px;
		animation: shard 950ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
	}
	.shard.circle {
		border-radius: 50%;
	}
	.shard.triangle {
		clip-path: polygon(0 100%, 100% 0, 100% 100%);
	}
	.shard.quarter {
		border-radius: 0 100% 0 0;
	}
	@keyframes shard {
		from {
			transform: translate(0, 0) scale(0.4) rotate(0);
			opacity: 1;
		}
		to {
			transform: translate(var(--dx), var(--dy)) scale(1) rotate(var(--r));
			opacity: 0;
		}
	}
</style>
