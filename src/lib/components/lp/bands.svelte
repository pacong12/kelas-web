<script lang="ts">
	import { inview } from '$lib/inview.js';
	import { drift } from '$lib/lp-motion.js';

	/** Two crossed ticker bands between sections: they run on their own and slide with the scroll. */
	const WORDS = ['Jeda dibuang', 'Caption per kata', 'B-roll', 'Sound effect', 'Tanpa coding', 'Tinggal ngobrol'];
</script>

<div use:inview use:drift class="bands" aria-hidden="true">
	{#each ['a', 'b'] as b (b)}
		<div class="band {b}">
			<div class="push">
				<div class="track">
					{#each [0, 1] as copy (copy)}
						<div class="set">{#each WORDS as w, i (w)}<span>{w}</span><i class={['sq', 'qt', 'tr'][i % 3]}></i>{/each}</div>
					{/each}
				</div>
			</div>
		</div>
	{/each}
</div>

<style>
	.bands {
		position: relative;
		z-index: 2;
		height: 7.5rem;
		margin-block: -3.75rem;
		pointer-events: none;
	}
	.band {
		position: absolute;
		left: -5vw;
		width: 110vw;
		top: 50%;
		translate: 0 -50%;
		overflow: hidden;
		padding-block: 0.7rem;
		font-size: clamp(1.4rem, 6.4vw, 2.6rem);
		font-weight: 700;
		letter-spacing: -0.04em;
		line-height: 1.1;
	}
	.a {
		rotate: 3.2deg;
		background: #141414;
		color: #f2e9dc;
	}
	.b {
		rotate: -2.6deg;
		background: #d72b1f;
		color: #fff;
	}
	.push {
		transform: translateX(calc(var(--s, 0) * -14vw));
	}
	.b .push {
		transform: translateX(calc(var(--s, 0) * 14vw));
	}
	.track {
		display: flex;
		width: max-content;
		margin-left: -20vw;
		animation: run 26s linear infinite paused;
	}
	.b .track {
		animation-direction: reverse;
	}
	.bands:global([data-inview]) .track {
		animation-play-state: running;
	}
	.set {
		display: flex;
		flex-shrink: 0;
		align-items: center;
	}
	.set span {
		padding-inline: 0.5em;
		white-space: nowrap;
	}
	.set i {
		width: 0.6em;
		height: 0.6em;
		background: #f2b705;
		animation: turn 4s linear infinite paused;
	}
	.bands:global([data-inview]) .set i {
		animation-play-state: running;
	}
	.qt {
		border-radius: 0 100% 0 0;
	}
	.tr {
		clip-path: polygon(50% 0, 100% 100%, 0 100%);
	}
	@keyframes run {
		to {
			transform: translateX(-50%);
		}
	}
	@keyframes turn {
		to {
			transform: rotate(360deg);
		}
	}
</style>
