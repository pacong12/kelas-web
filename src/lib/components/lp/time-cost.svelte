<script lang="ts">
	import { Tween } from 'svelte/motion';
	import { cubicOut } from 'svelte/easing';
	import { inview } from '$lib/inview.js';

	/** The visitor's own numbers: how many hours a month they spend editing by hand. */
	let videos = $state(4);
	let hours = $state(2);

	const nf = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1 });
	const month = $derived(Math.round((videos * hours * 52) / 12));
	const shown = Tween.of(() => month, { duration: 450, easing: cubicOut });
	/** Seconds per turn of the clock hand */
	const speed = $derived(Math.max(0.5, 60 / Math.max(6, month)).toFixed(2));
	const days = $derived(Math.round((videos * hours * 52) / 24));
</script>

<div class="grid gap-10 md:grid-cols-2 md:items-end md:gap-16">
	<div class="flex flex-col gap-9">
		<label class="flex flex-col gap-3">
			<span class="flex items-baseline justify-between gap-4 text-lg font-semibold">Video per minggu <b class="val">{videos}</b></span>
			<input type="range" min="1" max="14" bind:value={videos} style="--p:{((videos - 1) / 13) * 100}%" />
		</label>
		<label class="flex flex-col gap-3">
			<span class="flex items-baseline justify-between gap-4 text-lg font-semibold">Jam ngedit per video <b class="val">{nf.format(hours)}</b></span>
			<input type="range" min="0.5" max="8" step="0.5" bind:value={hours} style="--p:{((hours - 0.5) / 7.5) * 100}%" />
		</label>
	</div>
	<div use:inview class="out" aria-live="off">
		<p class="num"><span>{nf.format(Math.round(shown.current))}</span><small>jam</small><span class="clock" aria-hidden="true"><i class="long" style="animation-duration:{speed}s"></i><i class="short" style="animation-duration:{Number(speed) * 6}s"></i></span></p>
		<p class="mt-3 max-w-md text-xl leading-snug font-semibold">tiap bulan kamu habiskan buat ngedit. Setahun jadi {nf.format(days)} hari penuh, siang malam.</p>
	</div>
</div>

<style>
	.val {
		font-size: 2.25rem;
		line-height: 1;
		letter-spacing: -0.04em;
		font-variant-numeric: tabular-nums;
	}
	.num {
		display: flex;
		align-items: baseline;
		gap: 0.15em;
		font-size: clamp(7rem, 36vw, 15rem);
		font-weight: 700;
		line-height: 0.8;
		letter-spacing: -0.07em;
		font-variant-numeric: tabular-nums;
	}
	@media (min-width: 768px) {
		.num {
			font-size: clamp(7rem, 16vw, 15rem);
		}
	}
	.num small {
		font-size: 0.22em;
		letter-spacing: -0.03em;
	}
	.clock {
		position: relative;
		align-self: center;
		flex-shrink: 0;
		width: 0.5em;
		height: 0.5em;
		border-radius: 50%;
		background: #141414;
	}
	.clock i {
		position: absolute;
		left: 50%;
		bottom: 50%;
		width: 8%;
		margin-left: -4%;
		border-radius: 1em;
		transform-origin: 50% 100%;
		animation: spin linear infinite paused;
	}
	.out:global([data-inview]) .clock i {
		animation-play-state: running;
	}
	.long {
		height: 40%;
		background: #f2b705;
	}
	.short {
		height: 26%;
		background: #fff;
	}
	@keyframes spin {
		to {
			transform: rotate(360deg);
		}
	}
	input {
		appearance: none;
		width: 100%;
		height: 3rem;
		margin: 0;
		background: transparent;
		cursor: pointer;
		touch-action: pan-y;
	}
	input::-webkit-slider-runnable-track {
		height: 0.75rem;
		border-radius: 999px;
		background: linear-gradient(90deg, #141414 var(--p), rgb(20 20 20 / 0.2) 0);
	}
	input::-moz-range-track {
		height: 0.75rem;
		border-radius: 999px;
		background: linear-gradient(90deg, #141414 var(--p), rgb(20 20 20 / 0.2) 0);
	}
	input::-webkit-slider-thumb {
		appearance: none;
		width: 2.5rem;
		height: 2.5rem;
		margin-top: -0.875rem;
		border-radius: 0.8rem;
		background: #d72b1f;
		box-shadow: 0 8px 18px -8px rgb(0 0 0 / 0.6);
	}
	input::-moz-range-thumb {
		width: 2.5rem;
		height: 2.5rem;
		border: 0;
		border-radius: 0.8rem;
		background: #d72b1f;
	}
	input:focus-visible {
		outline: 3px solid #141414;
		outline-offset: 2px;
		border-radius: 0.8rem;
	}
</style>
