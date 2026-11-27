<script lang="ts">
	import { inview } from '$lib/inview.js';
	import { cn } from '$lib/utils.js';

	/**
	 * Soft glow in the brand colors that drifts behind its parent (which should be `relative isolate`).
	 * Made of radial gradients that only move (transform), no blur filter, so it costs next to nothing;
	 * it stops while off screen.
	 */
	let { class: className, strength = 1 }: { class?: string; strength?: number } = $props();
</script>

<div
	use:inview
	class={cn('aura pointer-events-none absolute -inset-10 -z-10 sm:-inset-16', className)}
	style="--a:{strength}"
	aria-hidden="true"
>
	<span class="blob b1"></span>
	<span class="blob b2"></span>
	<span class="blob b3"></span>
</div>

<style>
	.blob {
		position: absolute;
		width: 70%;
		aspect-ratio: 1;
		border-radius: 50%;
		opacity: calc(0.55 * var(--a));
		animation-play-state: paused;
	}
	.aura:global([data-inview]) .blob {
		animation-play-state: running;
	}
	.b1 {
		top: -10%;
		left: -10%;
		background: radial-gradient(circle, rgb(30 63 143 / 0.75) 0%, rgb(30 63 143 / 0) 65%);
		animation: drift1 11s ease-in-out infinite;
	}
	.b2 {
		bottom: -15%;
		right: -10%;
		background: radial-gradient(circle, rgb(215 43 31 / 0.6) 0%, rgb(215 43 31 / 0) 65%);
		animation: drift2 13s ease-in-out infinite;
	}
	.b3 {
		top: 20%;
		right: 5%;
		width: 55%;
		background: radial-gradient(circle, rgb(242 183 5 / 0.7) 0%, rgb(242 183 5 / 0) 65%);
		animation: drift3 9s ease-in-out infinite;
	}
	:global(.dark) .blob {
		opacity: calc(0.42 * var(--a));
	}
	@keyframes drift1 {
		50% {
			transform: translate(18%, 12%) scale(1.15);
		}
	}
	@keyframes drift2 {
		50% {
			transform: translate(-16%, -14%) scale(1.1);
		}
	}
	@keyframes drift3 {
		50% {
			transform: translate(-22%, 18%) scale(0.85);
		}
	}
</style>
