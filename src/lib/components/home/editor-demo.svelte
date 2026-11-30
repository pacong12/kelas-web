<script lang="ts">
	import { onMount } from 'svelte';
	import CheckIcon from '@lucide/svelte/icons/check';
	import PauseIcon from '@lucide/svelte/icons/pause';
	import PlayIcon from '@lucide/svelte/icons/play';
	import RotateCcwIcon from '@lucide/svelte/icons/rotate-ccw';
	import SparklesIcon from '@lucide/svelte/icons/sparkles';

	/**
	 * Hero motion graphic, one loop of ~14 s:
	 *   1. framix brand reveal (the logo assembles, the wordmark types in), then the camera dives in;
	 *   2. a mock editor: the prompt is typed to Claude (camera on the chat), the pauses are cut from
	 *      the timeline (camera pulls back), word captions pop on the phone (camera on the phone),
	 *      SFX markers land, the video renders and the camera punches in once.
	 * Everything is driven by one requestAnimationFrame clock capped at 60 fps; only transform and
	 * opacity change per frame. The clock stops while the demo is off screen, in a hidden tab, or paused.
	 */

	const PROMPT = 'edit video mentah ini: buang jeda, kasih caption per kata + SFX';
	const WORDS = ['ngedit', 'video', 'cukup', 'ngobrol', 'sama', 'Claude'];
	const STEPS = ['Jeda dibuang', 'Caption per kata', 'SFX ditambah', 'Render 60 fps'];
	const LETTERS = [...'framix'];
	// Timeline: talking clips and the dead air between them (widths in %)
	const CLIPS = [
		{ w: 17, gap: false },
		{ w: 7, gap: true },
		{ w: 21, gap: false },
		{ w: 6, gap: true },
		{ w: 15, gap: false },
		{ w: 8, gap: true },
		{ w: 19, gap: false },
		{ w: 7, gap: true }
	];
	const SFX_AT = [12, 38, 61, 84];

	// Timings (ms from the start of the loop)
	const CYCLE = 14000;
	const T = {
		brandOut: 2500,
		brandEnd: 3100,
		typeStart: 2900,
		typeEnd: 4900,
		thinkEnd: 5500,
		cut: 6200,
		steps: 6500,
		stepGap: 600,
		captions: 7300,
		sfx: 8000,
		render: 9000,
		done: 10800
	};

	// Camera: focus point (fraction of the stage) and zoom, eased between keys
	const CAMERA: [at: number, fx: number, fy: number, s: number][] = [
		[0, 0.5, 0.5, 1.3],
		[2600, 0.5, 0.5, 1.3],
		[3300, 0.42, 0.28, 1.5],
		[5500, 0.42, 0.28, 1.5],
		[6100, 0.5, 0.62, 1],
		[7000, 0.5, 0.62, 1],
		[7500, 0.84, 0.38, 1.6],
		[8700, 0.84, 0.38, 1.6],
		[9300, 0.5, 0.5, 1],
		[10800, 0.5, 0.5, 1],
		[11000, 0.5, 0.5, 1.06],
		[11500, 0.5, 0.5, 1],
		[CYCLE, 0.5, 0.5, 1]
	];

	const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
	const inOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
	const backOut = (x: number) => 1 + 2.70158 * (x - 1) ** 3 + 1.70158 * (x - 1) ** 2;
	const bounceOut = (x: number) => {
		const n = 7.5625,
			d = 2.75;
		if (x < 1 / d) return n * x * x;
		if (x < 2 / d) return n * (x -= 1.5 / d) * x + 0.75;
		if (x < 2.5 / d) return n * (x -= 2.25 / d) * x + 0.9375;
		return n * (x -= 2.625 / d) * x + 0.984375;
	};

	let t = $state(0);
	let paused = $state(false);
	let root: HTMLElement;

	/** 0→1 progress of a segment starting at `start` lasting `dur` ms */
	const p = (start: number, dur: number) => clamp01((t - start) / dur);

	// ── Camera ──
	const camera = $derived.by(() => {
		let i = 0;
		while (i < CAMERA.length - 2 && t >= CAMERA[i + 1][0]) i++;
		const [a, ax, ay, as] = CAMERA[i];
		const [b, bx, by, bs] = CAMERA[i + 1];
		const k = inOut(clamp01((t - a) / (b - a || 1)));
		const s = as + (bs - as) * k;
		// Keep the edges of the stage inside the frame
		const lim = (f: number) => Math.min(1 - 0.5 / s, Math.max(0.5 / s, f));
		const fx = lim(ax + (bx - ax) * k);
		const fy = lim(ay + (by - ay) * k);
		return `translate(${(0.5 - fx * s) * 100}%, ${(0.5 - fy * s) * 100}%) scale(${s})`;
	});

	// ── Brand reveal ──
	// The layer stays mounted (no re-creation each loop); its exit zoom is a CSS animation on the compositor
	const showBrand = $derived(t < T.brandEnd);
	const brandLeaving = $derived(t >= T.brandOut);
	const brand = $derived.by(() => {
		return {
			tile: `transform:scale(${backOut(p(100, 380))})`,
			crossV: `transform:scaleY(${inOut(p(380, 360))})`,
			crossH: `transform:scaleX(${inOut(p(380, 360))})`,
			sun: `transform:translateY(${(1 - bounceOut(p(560, 620))) * -140}px)`,
			tri: `transform:translate(${(1 - backOut(p(780, 420))) * 70}px, ${(1 - backOut(p(780, 420))) * 70}px)`,
			letters: LETTERS.map((_, i) => {
				const k = backOut(p(1000 + i * 85, 280));
				return `opacity:${clamp01(k * 1.5)}; transform:translateY(${(1 - k) * 0.5}em)`;
			}),
			// Index of the last letter shown so far; the cursor sits right after it
			cursorAt: Math.min(LETTERS.length - 1, Math.max(-1, Math.floor((t - 1000) / 85))),
			cursorOn: t > 950 && t < 1900 && Math.floor(t / 260) % 2 === 0,
			underline: `transform:scaleX(${inOut(p(1650, 420))})`,
			tagline: `opacity:${p(1900, 400)}; transform:translateY(${(1 - inOut(p(1900, 400))) * 8}px)`
		};
	});

	// ── Editor ──
	const typed = $derived(PROMPT.slice(0, Math.floor(p(T.typeStart, T.typeEnd - T.typeStart) * PROMPT.length)));
	const typing = $derived(t < T.typeEnd);
	const thinking = $derived(t >= T.typeEnd && t < T.thinkEnd);
	const replied = $derived(t >= T.thinkEnd);
	const cut = $derived(t >= T.cut);
	const stepsDone = $derived(STEPS.filter((_, i) => t >= T.steps + i * T.stepGap).length);
	const captions = $derived(t >= T.captions);
	const word = $derived(captions ? Math.floor((t - T.captions) / 380) % WORDS.length : 0);
	const sfx = $derived(t >= T.sfx);
	const render = $derived(inOut(p(T.render, T.done - T.render)));
	const done = $derived(t >= T.done);

	onMount(() => {
		let visible = false;
		let raf = 0;
		let last = 0;
		const FRAME = 1000 / 60;

		const frame = (now: number) => {
			raf = requestAnimationFrame(frame);
			const dt = now - last;
			// Cap at 60 fps on high refresh screens (small tolerance so 60 Hz screens don't skip frames)
			if (dt < FRAME - 1.5) return;
			last = now;
			if (!paused) t = (t + Math.min(dt, 50)) % CYCLE;
		};
		const start = () => {
			if (raf || !visible || document.hidden) return;
			last = performance.now();
			raf = requestAnimationFrame(frame);
		};
		const stop = () => {
			cancelAnimationFrame(raf);
			raf = 0;
		};
		const io = new IntersectionObserver(([e]) => {
			visible = e.isIntersecting;
			if (visible) start();
			else stop();
		});
		const onVisibility = () => (document.hidden ? stop() : start());
		io.observe(root);
		document.addEventListener('visibilitychange', onVisibility);
		return () => {
			stop();
			io.disconnect();
			document.removeEventListener('visibilitychange', onVisibility);
		};
	});

	function replay() {
		t = 0;
		paused = false;
	}
</script>

<figure
	bind:this={root}
	class="bg-card border-border w-full max-w-xl overflow-hidden rounded-2xl border text-left text-sm shadow-[0_40px_120px_-60px_rgb(0_0_0/0.6)]"
	aria-label="Animasi: logo framix tersusun, lalu prompt dikirim ke Claude, jeda video dibuang, caption per kata dan SFX ditambahkan, dan video dirender 60 fps."
>
	<!-- Window bar -->
	<div class="border-border bg-muted/50 relative z-20 flex items-center gap-2 border-b px-4 py-2.5">
		<span class="bg-bh-blue size-2.5" aria-hidden="true"></span>
		<span class="bg-bh-red size-2.5 rounded-full" aria-hidden="true"></span>
		<span class="bg-bh-yellow size-2.5 [clip-path:polygon(0_100%,100%_0,100%_100%)]" aria-hidden="true"></span>
		<span class="text-muted-foreground ml-2 truncate font-mono text-xs" aria-hidden="true">video-mentah.mp4</span>
		<span
			aria-hidden="true"
			class="ml-auto rounded-full px-2 py-0.5 font-mono text-[10px] font-bold transition-colors duration-300 {done ? 'bg-secondary text-secondary-foreground' : 'bg-foreground/10'}"
		>
			{done ? 'SIAP UPLOAD' : cut ? 'MENGEDIT…' : showBrand ? 'MEMUAT…' : 'MENTAH'}
		</span>
		<button
			type="button"
			onclick={replay}
			aria-label="Putar ulang animasi"
			title="Putar ulang"
			class="text-muted-foreground hover:bg-foreground/10 hover:text-foreground focus-visible:ring-ring grid size-6 place-items-center rounded-full outline-none transition-[background-color,rotate,color] duration-300 hover:-rotate-90 focus-visible:ring-2 active:scale-90"
		>
			<RotateCcwIcon class="size-3" />
		</button>
		<button
			type="button"
			onclick={() => (paused = !paused)}
			aria-label={paused ? 'Putar animasi' : 'Jeda animasi'}
			title={paused ? 'Putar' : 'Jeda'}
			class="text-muted-foreground hover:bg-foreground/10 hover:text-foreground focus-visible:ring-ring grid size-6 place-items-center rounded-full outline-none transition-colors focus-visible:ring-2 active:scale-90"
		>
			{#if paused}<PlayIcon class="size-3" />{:else}<PauseIcon class="size-3" />{/if}
		</button>
	</div>

	<!-- Viewport: the camera moves the stage inside it -->
	<div class="relative overflow-hidden" class:frozen={paused} aria-hidden="true">
		<div class="stage" style="transform:{camera}">
			<div class="grid grid-cols-[1fr_auto] gap-3 p-3 sm:gap-4 sm:p-4">
				<!-- Chat -->
				<div class="flex min-w-0 flex-col gap-2.5">
					<div class="flex items-center gap-1.5 text-xs font-bold">
						<SparklesIcon class="text-bh-red size-3.5" /> Claude
					</div>
					<div class="bg-primary text-primary-foreground ml-4 min-h-9 self-end rounded-2xl rounded-br-md px-3.5 py-2 text-xs leading-relaxed sm:text-[13px]">
						{typed}{#if typing}<span class="caret bg-primary-foreground ml-px inline-block h-3.5 w-0.5 translate-y-0.5"></span>{/if}
					</div>
					{#if thinking}
						<div class="bg-muted flex w-fit gap-1 rounded-2xl rounded-bl-md px-3.5 py-2.5">
							{#each [0, 1, 2] as i (i)}<span class="dot bg-foreground/60 size-1.5 rounded-full" style="animation-delay:{i * 120}ms"></span>{/each}
						</div>
					{:else if replied}
						<div class="enter bg-muted mr-2 flex flex-col gap-1.5 rounded-2xl rounded-bl-md px-3.5 py-2.5 text-xs sm:text-[13px]">
							<span>Siap, aku kerjain ya:</span>
							<ul class="flex flex-col gap-1">
								{#each STEPS as step, i (step)}
									<li class="flex items-center gap-1.5 transition-opacity duration-300 {i < stepsDone ? 'opacity-100' : 'opacity-30'}">
										<span
											class="grid size-3.5 shrink-0 place-items-center rounded-full transition-colors duration-300 {i < stepsDone
												? 'bg-primary text-primary-foreground'
												: 'border-foreground/40 border'}"
										>
											{#if i < stepsDone}<CheckIcon class="tick size-2.5" strokeWidth={4} />{/if}
										</span>
										{step}
									</li>
								{/each}
							</ul>
						</div>
					{/if}
				</div>

				<!-- Phone preview (9:16) -->
				<div class="border-foreground/15 bg-bh-blue relative aspect-[9/16] w-28 overflow-hidden rounded-xl border sm:w-36">
					<div class="sun bg-bh-yellow absolute top-[8%] -right-6 size-16 rounded-full opacity-90"></div>
					<div class="absolute inset-x-0 bottom-0 flex flex-col items-center">
						<div class="head bg-bh-paper size-12 rounded-full sm:size-16" class:talk={cut && !done}></div>
						<div class="bg-bh-red -mt-1 h-16 w-24 rounded-t-full sm:h-20 sm:w-32"></div>
					</div>
					{#if sfx}
						<span class="pop bg-bh-yellow absolute top-[18%] left-[12%] size-4 [clip-path:polygon(50%_0,100%_100%,0_100%)]"></span>
						<span class="pop bg-bh-paper absolute top-[30%] right-[14%] size-3 rounded-full" style="animation-delay:150ms"></span>
					{/if}
					{#if captions}
						<div class="absolute inset-x-0 bottom-[14%] flex justify-center">
							{#key word}
								<span
									class="pop bg-bh-yellow text-bh-ink border-bh-ink font-display border-2 px-1.5 text-sm font-extrabold uppercase sm:text-base"
								>
									{WORDS[word]}
								</span>
							{/key}
						</div>
					{/if}
					{#if done}
						<span class="pop bg-bh-ink text-bh-paper absolute top-1.5 left-1.5 px-1 font-mono text-[9px] font-bold">60 FPS</span>
					{/if}
				</div>
			</div>

			<!-- Timeline -->
			<div class="border-border flex flex-col gap-1.5 border-t px-3 py-3 sm:px-4">
				<div class="relative h-3">
					{#if sfx}
						{#each SFX_AT as x, i (x)}
							<span
								class="drop bg-bh-yellow absolute top-0 size-3 [clip-path:polygon(0_0,100%_0,50%_100%)]"
								style="left:{x}%; animation-delay:{i * 110}ms"
							></span>
						{/each}
					{/if}
				</div>
				<div class="relative flex h-9 gap-px overflow-hidden rounded-md">
					{#each CLIPS as clip, i (i)}
						<div
							class="clip h-full {clip.gap ? 'gap-hatch' : 'bg-bh-blue'}"
							style="flex-grow:{cut && clip.gap ? 0 : clip.w}; opacity:{cut && clip.gap ? 0 : 1}"
						>
							{#if !clip.gap}<div class="wave h-full w-full opacity-60"></div>{/if}
						</div>
					{/each}
					<span class="playhead pointer-events-none absolute inset-0" class:run={cut}
						><span class="bg-bh-red absolute inset-y-0 left-0 w-0.5"></span></span
					>
				</div>
				<div class="bg-foreground/10 h-1 overflow-hidden rounded-full">
					<div class="bg-primary h-full origin-left" style="transform:scaleX({render})"></div>
				</div>
				<div class="text-muted-foreground flex justify-between font-mono text-[10px]">
					<span>{cut ? '00:41' : '00:58'}</span>
					<span
						>{done ? 'render selesai' : render > 0 ? `render ${Math.round(render * 100)}%` : cut ? 'jeda dibuang' : 'durasi mentah'}</span
					>
				</div>
			</div>
		</div>

		<!-- Brand reveal (covers the editor at the start of each loop) -->
		<div
			class="brand bg-card absolute inset-0 z-10 grid place-items-center"
			class:leaving={brandLeaving}
			class:invisible={!showBrand}
		>
				<div class="flex items-center gap-4 sm:gap-5">
					<svg viewBox="0 0 100 100" class="size-16 overflow-visible sm:size-20">
						<g style={brand.tile} class="origin-c"><rect width="100" height="100" fill="#1E3F8F" /></g>
						<circle cx="28.5" cy="28.5" r="20.5" fill="#D72B1F" style={brand.sun} />
						<path d="M100 51.5V100H51.5Z" fill="#F2B705" style={brand.tri} />
						<rect x="48.2" width="3.6" height="100" fill="#141414" style={brand.crossV} class="origin-top" />
						<rect y="48.2" width="100" height="3.6" fill="#141414" style={brand.crossH} class="origin-left" />
					</svg>
					<div class="flex flex-col">
						<div class="font-display relative text-4xl leading-none font-bold tracking-tight sm:text-5xl">
							{#if brand.cursorAt < 0}<span class="relative inline-block h-[1em] w-0 align-top"
									><span class="bg-bh-red absolute top-[0.1em] left-0 h-[0.85em] w-[0.08em]" class:opacity-0={!brand.cursorOn}></span></span
								>{/if}{#each LETTERS as ch, i (i)}<span class="inline-block" style={brand.letters[i]}>{ch}</span
								>{#if i === brand.cursorAt}<span class="relative inline-block h-[1em] w-0 align-top"
										><span class="bg-bh-red absolute top-[0.1em] left-[0.04em] h-[0.85em] w-[0.08em]" class:opacity-0={!brand.cursorOn}
										></span></span
									>{/if}{/each}
							<span class="bg-bh-yellow absolute inset-x-0 -bottom-1.5 -z-10 h-2.5 origin-left" style={brand.underline}></span>
						</div>
						<span class="text-muted-foreground mt-2.5 text-xs font-bold tracking-[0.2em] uppercase" style={brand.tagline}
							>kelas ngedit pakai AI</span
						>
					</div>
				</div>
			</div>
	</div>
</figure>

<style>
	.stage {
		transform-origin: 0 0;
		will-change: transform;
	}
	.brand {
		transform-origin: 30% 50%;
		will-change: transform, opacity;
	}
	/* Camera dives into the logo, then the editor shows through */
	.brand.leaving {
		animation: dive 600ms cubic-bezier(0.55, 0, 0.75, 0.2) forwards;
	}
	@keyframes dive {
		60% {
			opacity: 1;
		}
		to {
			transform: scale(4);
			opacity: 0;
		}
	}
	.brand :global(.origin-c) {
		transform-origin: 50px 50px;
	}
	.brand :global(.origin-top) {
		transform-origin: 50px 0;
	}
	.brand :global(.origin-left) {
		transform-origin: 0 50px;
	}
	.clip {
		flex-basis: 0;
		transition:
			flex-grow 700ms cubic-bezier(0.65, 0, 0.35, 1),
			opacity 400ms;
	}
	.gap-hatch {
		background: repeating-linear-gradient(-45deg, var(--bh-red) 0 3px, transparent 3px 7px);
	}
	.wave {
		background: repeating-linear-gradient(90deg, transparent 0 2px, rgb(255 255 255 / 0.55) 2px 3px, transparent 3px 5px);
		mask: linear-gradient(transparent 30%, #000 30% 70%, transparent 70%);
	}
	.playhead.run {
		animation: sweep 4s linear infinite;
	}
	.caret {
		animation: blink 0.8s steps(1) infinite;
	}
	.dot {
		animation: bounce 0.9s ease-in-out infinite;
	}
	.pop {
		animation: pop 360ms cubic-bezier(0.34, 1.56, 0.64, 1) both;
	}
	.drop {
		animation: drop 420ms cubic-bezier(0.34, 1.56, 0.64, 1) both;
	}
	.enter {
		animation: enter 380ms cubic-bezier(0.22, 1, 0.36, 1) both;
	}
	.enter :global(.tick) {
		animation: pop 300ms cubic-bezier(0.34, 1.56, 0.64, 1) both;
	}
	.head.talk {
		animation: nod 0.5s ease-in-out infinite;
	}
	.sun {
		animation: float 4s ease-in-out infinite;
	}
	/* Pause also stops the CSS loops */
	.frozen :global(*) {
		animation-play-state: paused !important;
	}
	@keyframes sweep {
		from {
			transform: translateX(0);
		}
		to {
			transform: translateX(100%);
		}
	}
	@keyframes blink {
		50% {
			opacity: 0;
		}
	}
	@keyframes bounce {
		50% {
			transform: translateY(-3px);
		}
	}
	@keyframes pop {
		from {
			transform: scale(0.3) rotate(-8deg);
			opacity: 0;
		}
	}
	@keyframes drop {
		from {
			transform: translateY(-14px);
			opacity: 0;
		}
	}
	@keyframes enter {
		from {
			transform: translateY(10px) scale(0.96);
			opacity: 0;
		}
	}
	@keyframes nod {
		50% {
			transform: translateY(2px) rotate(-3deg);
		}
	}
	@keyframes float {
		50% {
			transform: translateY(6px);
		}
	}
</style>
