<script lang="ts">
	import MoveHorizontalIcon from '@lucide/svelte/icons/move-horizontal';
	import { inview } from '$lib/inview.js';

	/**
	 * "Manual vs ngobrol": drag (or use the arrow keys) to wipe between a crowded manual timeline and
	 * the same edit done in a chat. A native range input does the dragging, so touch, mouse and keyboard
	 * all work; the wipe is one clip-path. It sweeps once by itself when first seen.
	 */
	let x = $state(78);
	let touched = false;

	// Crowded timeline: [start %, width %, color] per track
	const TRACKS: [number, number, string][][] = [
		[[0, 9, 'b'], [10, 4, 'b'], [15, 12, 'b'], [28, 3, 'b'], [32, 8, 'b'], [41, 5, 'b'], [47, 14, 'b'], [62, 4, 'b'], [67, 10, 'b'], [78, 6, 'b'], [85, 13, 'b']],
		[[2, 5, 'y'], [9, 3, 'y'], [13, 6, 'y'], [21, 4, 'y'], [27, 7, 'y'], [36, 3, 'y'], [41, 5, 'y'], [49, 6, 'y'], [58, 4, 'y'], [64, 7, 'y'], [74, 4, 'y'], [81, 6, 'y'], [90, 5, 'y']],
		[[6, 11, 'r'], [24, 7, 'r'], [39, 13, 'r'], [60, 8, 'r'], [76, 12, 'r']],
		[[0, 3, 'i'], [5, 2, 'i'], [12, 3, 'i'], [18, 2, 'i'], [25, 3, 'i'], [33, 2, 'i'], [40, 3, 'i'], [48, 2, 'i'], [55, 3, 'i'], [63, 2, 'i'], [71, 3, 'i'], [80, 2, 'i'], [88, 3, 'i'], [95, 3, 'i']],
		[[3, 18, 'b'], [23, 9, 'b'], [35, 22, 'b'], [60, 13, 'b'], [76, 20, 'b']],
		[[8, 4, 'y'], [17, 5, 'y'], [30, 3, 'y'], [38, 6, 'y'], [52, 4, 'y'], [66, 5, 'y'], [79, 3, 'y'], [91, 6, 'y']]
	];

	/** One sweep the first time it's seen, unless the visitor is already dragging */
	function sweep(node: HTMLElement) {
		let raf = 0;
		const io = new IntersectionObserver(
			([e]) => {
				if (!e.isIntersecting) return;
				io.disconnect();
				// Phones need more of the chat side for the bubbles to fit
				const end = node.clientWidth < 500 ? 28 : 40;
				const t0 = performance.now() + 400;
				const step = (now: number) => {
					if (touched) return;
					const k = Math.min(1, Math.max(0, (now - t0) / 1800));
					const eased = k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2;
					x = 78 - (78 - end) * eased;
					if (k < 1) raf = requestAnimationFrame(step);
				};
				raf = requestAnimationFrame(step);
			},
			{ threshold: 0.4 }
		);
		io.observe(node);
		return {
			destroy() {
				io.disconnect();
				cancelAnimationFrame(raf);
			}
		};
	}
</script>

<div use:sweep use:inview class="ba border-border relative isolate h-[27rem] overflow-hidden rounded-3xl border select-none md:h-[30rem]" style="--x:{x}%">
	<!-- Manual: the crowded timeline -->
	<div class="manual absolute inset-0 flex flex-col justify-end gap-2 p-5 pt-20 md:p-8 md:pt-24" aria-hidden="true">
		<div class="text-muted-foreground mb-1 flex gap-3 font-mono text-[11px]"><span>potong</span><span>geser</span><span>ulang</span><span>undo</span></div>
		{#each TRACKS as track, ti (ti)}
			<div class="track relative h-8 rounded-md md:h-10">
				{#each track as [s, w, c], ci (ci)}
					<span class="clip {c}" style="left:{s}%; width:{w}%; --n:{(ti * 5 + ci * 3) % 11}"></span>
				{/each}
			</div>
		{/each}
		<span class="needle"></span>
	</div>

	<!-- Chat: the same edit, asked for in words -->
	<div class="chat absolute inset-0 flex flex-col justify-end p-5 pt-20 md:p-8 md:pt-24" aria-hidden="true">
		<span class="sh circle"></span>
		<span class="sh quarter"></span>
		<div class="relative ml-auto flex w-[min(24rem,58%)] flex-col gap-3">
			<p class="bubble me">Buang jedanya, kasih caption per kata, tambah whoosh tiap pindah topik.</p>
			<p class="bubble ai">Siap. Sedang dirapikan, nanti langsung bisa kamu render.</p>
			<p class="bubble me">Captionnya kuning ya.</p>
		</div>
		<div class="relative mt-6 flex h-10 gap-1 md:h-12">
			<span class="out" style="flex:5"></span><span class="out" style="flex:3"></span><span class="out hi" style="flex:2"></span><span class="out" style="flex:4"></span>
		</div>
	</div>

	<!-- Labels stay readable on their own side -->
	<p class="lbl left-5 md:left-8" class:off={x < 22} aria-hidden="true">Manual</p>
	<p class="lbl right-5 md:right-8" class:off={x > 82} aria-hidden="true">Ngobrol</p>

	<div class="handle pointer-events-none absolute inset-y-0" aria-hidden="true">
		<span class="line"></span>
		<span class="knob"><MoveHorizontalIcon class="size-5" /></span>
	</div>
	<input
		type="range"
		min="4"
		max="96"
		step="1"
		bind:value={x}
		onpointerdown={() => (touched = true)}
		onkeydown={() => (touched = true)}
		aria-label="Bandingkan ngedit manual dengan ngobrol. Geser ke kiri untuk melihat cara ngobrol."
		aria-valuetext="{Math.round(100 - x)} persen tampilan ngobrol"
		class="range absolute inset-0 h-full w-full"
	/>
</div>

<style>
	.manual {
		background: linear-gradient(160deg, color-mix(in oklab, var(--card) 92%, var(--bh-red)), var(--card) 60%);
	}
	.chat {
		clip-path: inset(0 0 0 var(--x));
		background: var(--bh-blue);
		color: #fff;
	}
	.track {
		background: color-mix(in oklab, var(--foreground) 6%, transparent);
	}
	.clip {
		position: absolute;
		inset-block: 3px;
		border-radius: 4px;
		animation: jitter 2.6s ease-in-out calc(var(--n) * -0.24s) infinite alternate paused;
	}
	.ba:global([data-inview]) .clip,
	.ba:global([data-inview]) .needle {
		animation-play-state: running;
	}
	.b {
		background: color-mix(in oklab, var(--primary) 75%, transparent);
	}
	.y {
		background: color-mix(in oklab, var(--bh-yellow) 75%, transparent);
	}
	.r {
		background: color-mix(in oklab, var(--bh-red) 70%, transparent);
	}
	.i {
		background: color-mix(in oklab, var(--foreground) 40%, transparent);
	}
	@keyframes jitter {
		to {
			transform: translateX(6px);
		}
	}
	.needle {
		position: absolute;
		top: 5.5rem;
		bottom: 1rem;
		left: 5%;
		width: 2px;
		background: var(--hot);
		animation: back 6s ease-in-out infinite alternate paused;
	}
	@keyframes back {
		30% {
			transform: translateX(7rem);
		}
		45% {
			transform: translateX(3rem);
		}
		70% {
			transform: translateX(13rem);
		}
		100% {
			transform: translateX(6rem);
		}
	}
	.sh {
		position: absolute;
	}
	.circle {
		top: -5rem;
		right: -4rem;
		width: 17rem;
		height: 17rem;
		border-radius: 50%;
		background: var(--bh-red);
	}
	.quarter {
		left: 0;
		bottom: 0;
		width: 13rem;
		height: 13rem;
		border-radius: 0 100% 0 0;
		background: rgb(255 255 255 / 0.07);
	}
	.bubble {
		border-radius: 1rem;
		padding: 0.7rem 0.95rem;
		font-size: 0.9rem;
		line-height: 1.4;
		width: fit-content;
	}
	.me {
		align-self: flex-end;
		background: #fff;
		color: #141414;
		border-bottom-right-radius: 0.25rem;
	}
	.ai {
		background: #101d44;
		border-bottom-left-radius: 0.25rem;
	}
	.out {
		border-radius: 0.5rem;
		background: rgb(255 255 255 / 0.28);
	}
	.out.hi {
		background: var(--bh-yellow);
	}
	.lbl {
		position: absolute;
		top: 1.25rem;
		padding: 0.35rem 0.8rem;
		border-radius: 0.5rem;
		background: #141414;
		color: #fff;
		font-size: 0.85rem;
		font-weight: 600;
		transition: opacity 250ms;
	}
	.lbl.off {
		opacity: 0;
	}
	.handle {
		left: var(--x);
		width: 0;
	}
	.line {
		position: absolute;
		inset-block: 0;
		left: -1.5px;
		width: 3px;
		background: var(--bh-yellow);
	}
	.knob {
		position: absolute;
		top: 50%;
		left: 0;
		display: grid;
		place-items: center;
		width: 3rem;
		height: 3rem;
		translate: -50% -50%;
		border-radius: 0.85rem;
		background: var(--bh-yellow);
		color: #141414;
		box-shadow: 0 12px 30px -10px rgb(0 0 0 / 0.6);
		transition: scale 300ms cubic-bezier(0.34, 1.56, 0.64, 1);
	}
	.ba:has(.range:active) .knob {
		scale: 0.88;
	}
	.ba:has(.range:focus-visible) .knob {
		outline: 3px solid var(--foreground);
		outline-offset: 3px;
	}
	.range {
		margin: 0;
		opacity: 0;
		cursor: ew-resize;
		touch-action: pan-y;
	}
</style>
