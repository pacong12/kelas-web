<script lang="ts">
	import { onMount } from 'svelte';
	import CheckIcon from '@lucide/svelte/icons/check';
	import PauseIcon from '@lucide/svelte/icons/pause';
	import PlayIcon from '@lucide/svelte/icons/play';
	import SparklesIcon from '@lucide/svelte/icons/sparkles';

	/**
	 * Hero motion graphic: a mock editor where a prompt is sent to Claude, the pauses in the timeline
	 * are cut, word captions pop on the phone preview, SFX markers appear and the video renders.
	 * One cheap timer drives the whole loop; it stops while off screen, in a hidden tab, or when the
	 * visitor presses pause. With prefers-reduced-motion it keeps playing (the changes are small and
	 * in place) but pops become fades.
	 */

	const PROMPT = 'edit video mentah ini: buang jeda, kasih caption per kata + SFX';
	const WORDS = ['ngedit', 'video', 'cukup', 'ngobrol', 'sama', 'Claude'];
	const STEPS = ['Jeda dibuang', 'Caption per kata', 'SFX ditambah', 'Render 60 fps'];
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

	const CYCLE = 12500;
	const T = { typed: 2400, think: 3200, cut: 3300, steps: 3700, stepGap: 850, captions: 4600, sfx: 5500, render: 6400, done: 8600 };

	let t = $state(0);
	let paused = $state(false);
	let root: HTMLElement;

	const typed = $derived(PROMPT.slice(0, Math.min(PROMPT.length, Math.floor((t / T.typed) * PROMPT.length))));
	const typing = $derived(t < T.typed);
	const thinking = $derived(t >= T.typed && t < T.think);
	const replied = $derived(t >= T.think);
	const cut = $derived(t >= T.cut);
	const stepsDone = $derived(STEPS.filter((_, i) => t >= T.steps + i * T.stepGap).length);
	const captions = $derived(t >= T.captions);
	const word = $derived(captions ? Math.floor((t - T.captions) / 420) % WORDS.length : 0);
	const sfx = $derived(t >= T.sfx);
	const render = $derived(Math.max(0, Math.min(100, ((t - T.render) / (T.done - T.render)) * 100)));
	const done = $derived(t >= T.done);

	onMount(() => {
		let visible = false;
		let last = performance.now();
		const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
		io.observe(root);
		const id = setInterval(() => {
			const now = performance.now();
			if (visible && !paused && !document.hidden) t = (t + (now - last)) % CYCLE;
			last = now;
		}, 60);
		return () => {
			clearInterval(id);
			io.disconnect();
		};
	});
</script>

<figure
	bind:this={root}
	class="bg-card border-bh-edge bh-shadow-lg w-full max-w-xl border-2 text-left text-sm dark:border-foreground/30"
	aria-label="Animasi: prompt dikirim ke Claude, jeda video dibuang, caption per kata dan SFX ditambahkan, lalu video dirender 60 fps."
>
	<!-- Window bar -->
	<div class="border-bh-edge bg-bh-ink text-bh-paper flex items-center gap-2 border-b-2 px-3 py-2 dark:border-foreground/30">
		<span class="bg-bh-blue size-2.5" aria-hidden="true"></span>
		<span class="bg-bh-red size-2.5 rounded-full" aria-hidden="true"></span>
		<span class="bg-bh-yellow size-2.5 [clip-path:polygon(0_100%,100%_0,100%_100%)]" aria-hidden="true"></span>
		<span class="ml-2 truncate font-mono text-xs opacity-80" aria-hidden="true">video-mentah.mp4</span>
		<span
			aria-hidden="true"
			class="ml-auto px-1.5 font-mono text-[10px] font-bold transition-colors {done ? 'bg-bh-yellow text-bh-ink' : 'bg-white/10'}"
		>
			{done ? 'SIAP UPLOAD' : cut ? 'MENGEDIT…' : 'MENTAH'}
		</span>
		<button
			type="button"
			onclick={() => (paused = !paused)}
			aria-label={paused ? 'Putar animasi' : 'Jeda animasi'}
			title={paused ? 'Putar' : 'Jeda'}
			class="hover:bg-bh-paper hover:text-bh-ink focus-visible:ring-bh-yellow grid size-5 place-items-center outline-none focus-visible:ring-2"
		>
			{#if paused}<PlayIcon class="size-3" />{:else}<PauseIcon class="size-3" />{/if}
		</button>
	</div>

	<div class="grid grid-cols-[1fr_auto] gap-3 p-3 sm:gap-4 sm:p-4" class:frozen={paused} aria-hidden="true">
		<!-- Chat -->
		<div class="flex min-w-0 flex-col gap-2.5">
			<div class="flex items-center gap-1.5 text-xs font-bold">
				<SparklesIcon class="text-bh-red size-3.5" /> Claude
			</div>
			<div class="bg-bh-blue ml-4 self-end px-3 py-2 text-xs leading-relaxed text-white sm:text-[13px]">
				{typed}{#if typing}<span class="caret ml-px inline-block h-3.5 w-0.5 translate-y-0.5 bg-white"></span>{/if}
			</div>
			{#if thinking}
				<div class="bg-muted flex w-fit gap-1 px-3 py-2.5" aria-hidden="true">
					{#each [0, 1, 2] as i (i)}<span class="dot bg-foreground/60 size-1.5 rounded-full" style="animation-delay:{i * 120}ms"></span>{/each}
				</div>
			{:else if replied}
				<div class="bg-muted mr-2 flex flex-col gap-1.5 px-3 py-2 text-xs sm:text-[13px]">
					<span>Siap, aku kerjain ya:</span>
					<ul class="flex flex-col gap-1">
						{#each STEPS as step, i (step)}
							<li class="flex items-center gap-1.5 transition-opacity duration-300 {i < stepsDone ? 'opacity-100' : 'opacity-30'}">
								<span
									class="grid size-3.5 shrink-0 place-items-center transition-colors {i < stepsDone
										? 'bg-bh-ink text-bh-yellow dark:bg-bh-yellow dark:text-bh-ink'
										: 'border-foreground/40 border'}"
								>
									{#if i < stepsDone}<CheckIcon class="size-2.5" strokeWidth={4} />{/if}
								</span>
								{step}
							</li>
						{/each}
					</ul>
				</div>
			{/if}
		</div>

		<!-- Phone preview (9:16) -->
		<div class="border-bh-ink bg-bh-blue relative aspect-[9/16] w-28 overflow-hidden border-[3px] sm:w-36">
			<!-- Talking head made of Bauhaus shapes -->
			<div class="bg-bh-yellow absolute top-[8%] -right-6 size-16 rounded-full opacity-90"></div>
			<div class="absolute inset-x-0 bottom-0 flex flex-col items-center">
				<div class="head bg-bh-paper size-12 rounded-full sm:size-16" class:talk={cut && !done}></div>
				<div class="bg-bh-red -mt-1 h-16 w-24 rounded-t-full sm:h-20 sm:w-32"></div>
			</div>
			{#if sfx}
				<span class="pop bg-bh-yellow absolute top-[18%] left-[12%] size-4 [clip-path:polygon(50%_0,100%_100%,0_100%)]"></span>
				<span class="pop bg-bh-paper absolute top-[30%] right-[14%] size-3 rounded-full" style="animation-delay:150ms"></span>
			{/if}
			{#if captions}
				<div class="absolute inset-x-0 bottom-[30%] flex justify-center">
					{#key word}
						<span class="pop bg-bh-yellow text-bh-ink border-bh-ink font-display border-2 px-1.5 text-sm font-extrabold uppercase sm:text-base">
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
	<div class="border-bh-edge flex flex-col gap-1.5 border-t-2 px-3 py-3 dark:border-foreground/30 sm:px-4" class:frozen={paused} aria-hidden="true">
		<div class="relative h-3">
			{#if sfx}
				{#each SFX_AT as x, i (x)}
					<span
						class="pop bg-bh-yellow absolute top-0 size-3 [clip-path:polygon(0_0,100%_0,50%_100%)]"
						style="left:{x}%; animation-delay:{i * 90}ms"
						title="SFX"
					></span>
				{/each}
			{/if}
		</div>
		<div class="relative flex h-9 gap-px overflow-hidden">
			{#each CLIPS as clip, i (i)}
				<div
					class="clip h-full {clip.gap ? 'gap-hatch' : 'bg-bh-blue'}"
					style="flex-grow:{cut && clip.gap ? 0 : clip.w}; opacity:{cut && clip.gap ? 0 : 1}"
				>
					{#if !clip.gap}
						<div class="wave h-full w-full opacity-60"></div>
					{/if}
				</div>
			{/each}
			<span class="playhead pointer-events-none absolute inset-0" class:run={cut}><span class="bg-bh-red absolute inset-y-0 left-0 w-0.5"></span></span>
		</div>
		<div class="bg-muted h-1.5 overflow-hidden">
			<div class="bg-bh-red h-full transition-[width] duration-100" style="width:{render}%"></div>
		</div>
		<div class="text-muted-foreground flex justify-between font-mono text-[10px]">
			<span>{cut ? '00:41' : '00:58'}</span>
			<span>{done ? 'render selesai' : render > 0 ? `render ${Math.round(render)}%` : cut ? 'jeda dibuang' : 'durasi mentah'}</span>
		</div>
	</div>
</figure>

<style>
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
		background: repeating-linear-gradient(
			90deg,
			transparent 0 2px,
			rgb(255 255 255 / 0.55) 2px 3px,
			transparent 3px 5px
		);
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
		animation: pop 320ms cubic-bezier(0.34, 1.56, 0.64, 1) both;
	}
	.head.talk {
		animation: nod 0.5s ease-in-out infinite;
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
			transform: scale(0.4);
			opacity: 0;
		}
	}
	@keyframes nod {
		50% {
			transform: translateY(2px) rotate(-3deg);
		}
	}
	/* Pause also stops the CSS loops (playhead, talking head, caret) */
	.frozen :global(*) {
		animation-play-state: paused !important;
	}
	/* Reduced motion: keep the story playing, but swap scale pops and nodding for plain fades */
	@media (prefers-reduced-motion: reduce) {
		.pop {
			animation-name: fade;
		}
		.head.talk {
			animation: none;
		}
	}
	@keyframes fade {
		from {
			opacity: 0;
		}
	}
</style>
