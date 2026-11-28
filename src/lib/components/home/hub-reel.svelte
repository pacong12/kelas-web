<script lang="ts">
	import { inview } from '$lib/inview.js';

	/**
	 * A tiny "edited video" that loops inside the hero hub (12 s, pure CSS, synced keyframes):
	 * talking head with word captions → whip-zoom/blur into a B-roll (laptop chat + timeline) →
	 * flash back to a punch-in on the speaker with an SFX sticker → B-roll on a phone with floating
	 * hearts and a light leak → end card with the framix mark. Everything is drawn with shapes; it
	 * pauses while off screen. Sizes use container units, so it scales with the hub.
	 */

	// Caption words: start time (s) and text; each shows for ~0.55 s
	const CAPTIONS: [number, string][] = [
		[0.3, 'INI'],
		[0.85, 'CARA'],
		[1.4, 'NGEDIT'],
		[2.0, 'CEPET'],
		[3.3, 'CUKUP'],
		[3.9, 'NGOBROL'],
		[4.55, 'SAMA AI'],
		[5.8, 'TANPA'],
		[6.45, 'CAPCUT'],
		[8.3, 'LANGSUNG'],
		[9.0, 'UPLOAD!']
	];
</script>

<div use:inview class="reel absolute inset-0 overflow-hidden rounded-full" aria-hidden="true">
	<!-- Scene A: talking head (also the punch-in later) -->
	<div class="scene sA bg-bh-blue">
		<span class="sun"></span>
		<div class="person">
			<span class="head"><span class="eye l"></span><span class="eye r"></span><span class="mouth"></span></span>
			<span class="body"></span>
		</div>
		<span class="sticker"></span>
	</div>

	<!-- Scene B: B-roll, laptop with an AI chat and a timeline -->
	<div class="scene sB bg-bh-paper">
		<div class="laptop">
			<span class="bubble me"></span>
			<span class="bubble ai"></span>
			<span class="bubble me two"></span>
			<div class="track"><span></span><span></span><span></span><span class="head-line"></span></div>
		</div>
	</div>

	<!-- Scene C: B-roll, phone with a reel and floating hearts -->
	<div class="scene sC bg-bh-yellow">
		<div class="phone">
			<span class="mini-head"></span>
			<span class="mini-body"></span>
			<span class="heart h1"></span>
			<span class="heart h2"></span>
			<span class="heart h3"></span>
		</div>
		<span class="leak"></span>
	</div>

	<!-- Scene D: end card -->
	<div class="scene sD bg-bh-ink">
		<svg viewBox="0 0 100 100" class="mark">
			<rect width="100" height="100" rx="10" fill="#1E3F8F" />
			<circle cx="28.5" cy="28.5" r="20.5" fill="#D72B1F" />
			<path d="M100 51.5V100H51.5Z" fill="#F2B705" />
			<path d="M48.2 0h3.6v100h-3.6zM0 48.2h100v3.6H0z" fill="#141414" />
		</svg>
		<span class="brand">framix</span>
	</div>

	<!-- Transition flashes -->
	<span class="flash"></span>

	<!-- Captions -->
	{#each CAPTIONS as [at, text], i (i)}
		<span class="cap {i % 3 === 1 ? 'alt' : ''}" style="animation-delay:{at}s">{text}</span>
	{/each}
</div>

<style>
	.reel {
		container-type: inline-size;
		--dur: 12s;
		font-family: var(--font-display);
	}
	/* Everything loops on the same 12 s clock, paused while off screen */
	.reel :global(*) {
		animation-play-state: paused !important;
	}
	.reel:global([data-inview]) :global(*) {
		animation-play-state: running !important;
	}
	.scene {
		position: absolute;
		inset: 0;
		opacity: 0;
		animation-duration: var(--dur);
		animation-iteration-count: infinite;
		animation-timing-function: linear;
	}

	/* ── Scene A: talking head, 0–3 s, then a punch-in 5.5–8 s ── */
	.sA {
		animation-name: sceneA;
	}
	@keyframes sceneA {
		0% {
			opacity: 1;
			transform: scale(1);
			filter: blur(0);
		}
		23% {
			opacity: 1;
			transform: scale(1.06);
			filter: blur(0);
		}
		25.5% {
			opacity: 0;
			transform: scale(1.3);
			filter: blur(8px);
		}
		45% {
			opacity: 0;
			transform: scale(1.45) rotate(-3deg);
			filter: blur(8px);
		}
		46.5% {
			opacity: 1;
			transform: scale(1.38) rotate(-2deg);
			filter: blur(0);
		}
		65% {
			opacity: 1;
			transform: scale(1.32) rotate(0);
			filter: blur(0);
		}
		67.5% {
			opacity: 0;
			transform: scale(1.32) translateX(-20%);
			filter: blur(6px);
		}
		100% {
			opacity: 0;
		}
	}
	.sun {
		position: absolute;
		top: 8%;
		right: 6%;
		width: 26%;
		aspect-ratio: 1;
		border-radius: 50%;
		background: var(--bh-yellow);
		opacity: 0.9;
	}
	.person {
		position: absolute;
		inset: auto 0 0 0;
		height: 78%;
		display: flex;
		flex-direction: column;
		align-items: center;
		animation: bob 0.9s ease-in-out infinite alternate;
	}
	.head {
		position: relative;
		width: 34%;
		aspect-ratio: 1;
		border-radius: 50%;
		background: var(--bh-paper);
		z-index: 1;
	}
	.eye {
		position: absolute;
		top: 42%;
		width: 9%;
		aspect-ratio: 1;
		border-radius: 50%;
		background: #141414;
		animation: blink 4s steps(1) infinite;
	}
	.eye.l {
		left: 30%;
	}
	.eye.r {
		right: 30%;
	}
	.mouth {
		position: absolute;
		left: 38%;
		width: 24%;
		top: 64%;
		height: 12%;
		border-radius: 0 0 1em 1em;
		background: #141414;
		transform-origin: top;
		animation: talk 0.18s ease-in-out infinite alternate;
	}
	.body {
		margin-top: -3%;
		width: 74%;
		flex: 1;
		border-radius: 50% 50% 0 0 / 70% 70% 0 0;
		background: var(--bh-red);
	}
	.sticker {
		position: absolute;
		top: 16%;
		left: 14%;
		width: 20%;
		aspect-ratio: 1;
		background: var(--bh-yellow);
		clip-path: polygon(50% 0, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%);
		opacity: 0;
		animation: sticker var(--dur) cubic-bezier(0.34, 1.56, 0.64, 1) infinite;
	}
	@keyframes sticker {
		0%,
		53% {
			opacity: 0;
			transform: scale(0) rotate(-40deg);
		}
		55% {
			opacity: 1;
			transform: scale(1.25) rotate(10deg);
		}
		57%,
		64% {
			opacity: 1;
			transform: scale(1) rotate(0);
		}
		66%,
		100% {
			opacity: 0;
			transform: scale(0);
		}
	}
	@keyframes bob {
		to {
			transform: translateY(2%) rotate(-1.5deg);
		}
	}
	@keyframes talk {
		to {
			transform: scaleY(0.25);
		}
	}
	@keyframes blink {
		0%,
		92% {
			transform: none;
		}
		94% {
			transform: scaleY(0.1);
		}
	}

	/* ── Scene B: laptop B-roll, 3–5.5 s, whip-zoom in with blur, slow Ken Burns ── */
	.sB {
		animation-name: sceneB;
	}
	@keyframes sceneB {
		0%,
		24% {
			opacity: 0;
			transform: scale(1.35);
			filter: blur(10px);
		}
		26.5% {
			opacity: 1;
			transform: scale(1.05);
			filter: blur(0);
		}
		44% {
			opacity: 1;
			transform: scale(1.16) translate(-2%, -1%);
			filter: blur(0);
		}
		46.5% {
			opacity: 0;
			transform: scale(1.2);
			filter: blur(10px);
		}
		100% {
			opacity: 0;
		}
	}
	.laptop {
		position: absolute;
		left: 18%;
		right: 18%;
		top: 22%;
		bottom: 26%;
		border-radius: 4cqw;
		background: #141414;
		padding: 6% 7%;
		display: flex;
		flex-direction: column;
		gap: 5%;
	}
	.bubble {
		height: 12%;
		border-radius: 999px;
		opacity: 0;
		animation: bubble var(--dur) cubic-bezier(0.22, 1, 0.36, 1) infinite;
	}
	.bubble.me {
		align-self: flex-end;
		width: 62%;
		background: var(--bh-blue);
		animation-delay: 0s;
	}
	.bubble.ai {
		width: 72%;
		background: #3a3833;
		animation-delay: 0.45s;
	}
	.bubble.me.two {
		width: 44%;
		background: var(--bh-red);
		animation-delay: 0.9s;
	}
	@keyframes bubble {
		0%,
		27% {
			opacity: 0;
			transform: translateY(40%) scale(0.9);
		}
		29%,
		44% {
			opacity: 1;
			transform: none;
		}
		46%,
		100% {
			opacity: 0;
		}
	}
	.track {
		margin-top: auto;
		position: relative;
		display: flex;
		gap: 3%;
		height: 16%;
	}
	.track span:not(.head-line) {
		flex: 1;
		border-radius: 1cqw;
		background: var(--bh-blue);
	}
	.track span:nth-child(2) {
		background: var(--bh-yellow);
		flex: 0.6;
	}
	.track .head-line {
		position: absolute;
		top: -20%;
		bottom: -20%;
		left: 0;
		width: 1.5%;
		background: var(--bh-red);
		animation: sweep var(--dur) linear infinite;
	}
	@keyframes sweep {
		0%,
		26% {
			transform: translateX(0);
		}
		45%,
		100% {
			transform: translateX(6000%);
		}
	}

	/* ── Scene C: phone B-roll, 8–10.5 s, slide in, hearts float, light leak ── */
	.sC {
		animation-name: sceneC;
	}
	@keyframes sceneC {
		0%,
		66% {
			opacity: 0;
			transform: translateX(30%) scale(1.1);
			filter: blur(8px);
		}
		68.5% {
			opacity: 1;
			transform: none;
			filter: blur(0);
		}
		85% {
			opacity: 1;
			transform: scale(1.08);
			filter: blur(0);
		}
		87.5% {
			opacity: 0;
			transform: scale(1.25);
			filter: blur(10px);
		}
		100% {
			opacity: 0;
		}
	}
	.phone {
		position: absolute;
		left: 34%;
		right: 34%;
		top: 14%;
		bottom: 14%;
		border-radius: 5cqw;
		background: var(--bh-blue);
		border: 1.4cqw solid #141414;
		overflow: hidden;
	}
	.mini-head {
		position: absolute;
		left: 30%;
		top: 30%;
		width: 40%;
		aspect-ratio: 1;
		border-radius: 50%;
		background: var(--bh-paper);
	}
	.mini-body {
		position: absolute;
		left: 12%;
		right: 12%;
		bottom: -10%;
		height: 42%;
		border-radius: 50% 50% 0 0;
		background: var(--bh-red);
	}
	.heart {
		position: absolute;
		right: 14%;
		bottom: 18%;
		width: 16%;
		aspect-ratio: 1;
		background: var(--bh-red);
		clip-path: polygon(50% 100%, 0 40%, 10% 10%, 30% 0, 50% 15%, 70% 0, 90% 10%, 100% 40%);
		opacity: 0;
		animation: heart var(--dur) ease-out infinite;
	}
	.heart.h2 {
		right: 30%;
		animation-delay: 0.35s;
		background: var(--bh-yellow);
	}
	.heart.h3 {
		right: 8%;
		animation-delay: 0.7s;
		background: #fff;
	}
	@keyframes heart {
		0%,
		68% {
			opacity: 0;
			transform: translateY(0) scale(0.5);
		}
		70% {
			opacity: 1;
		}
		80% {
			opacity: 0;
			transform: translateY(-260%) scale(1.1) rotate(15deg);
		}
		100% {
			opacity: 0;
		}
	}
	.leak {
		position: absolute;
		inset: -20%;
		background: linear-gradient(110deg, transparent 30%, rgb(255 255 255 / 0.55) 45%, rgb(255 150 90 / 0.35) 52%, transparent 65%);
		animation: leak var(--dur) ease-in-out infinite;
	}
	@keyframes leak {
		0%,
		70% {
			transform: translateX(-60%);
		}
		84%,
		100% {
			transform: translateX(60%);
		}
	}

	/* ── Scene D: end card, 10.5–12 s ── */
	.sD {
		display: grid;
		place-items: center;
		align-content: center;
		gap: 4%;
		animation-name: sceneD;
	}
	@keyframes sceneD {
		0%,
		87% {
			opacity: 0;
		}
		89%,
		98% {
			opacity: 1;
		}
		100% {
			opacity: 0;
		}
	}
	.mark {
		width: 34%;
		animation: mark var(--dur) cubic-bezier(0.34, 1.56, 0.64, 1) infinite;
	}
	@keyframes mark {
		0%,
		87% {
			transform: scale(0.3) rotate(-120deg);
			filter: blur(6px);
		}
		91%,
		100% {
			transform: none;
			filter: blur(0);
		}
	}
	.brand {
		color: var(--bh-paper);
		font-size: 9cqw;
		font-weight: 600;
		letter-spacing: -0.04em;
		animation: brand var(--dur) ease-out infinite;
	}
	@keyframes brand {
		0%,
		89% {
			opacity: 0;
			transform: translateY(30%);
		}
		92%,
		100% {
			opacity: 1;
			transform: none;
		}
	}

	/* ── Cuts: a quick white flash on each transition ── */
	.flash {
		position: absolute;
		inset: 0;
		background: #fff;
		opacity: 0;
		pointer-events: none;
		animation: flash var(--dur) linear infinite;
	}
	@keyframes flash {
		0%,
		24.5%,
		27%,
		45.5%,
		47.5%,
		66.5%,
		68.5%,
		86.5%,
		88.5%,
		100% {
			opacity: 0;
		}
		25.5%,
		46.5%,
		67.5%,
		87.5% {
			opacity: 0.55;
		}
	}

	/* ── Captions: one word at a time, popping in ── */
	.cap {
		position: absolute;
		left: 50%;
		bottom: 17%;
		translate: -50% 0;
		padding: 0.6cqw 2.4cqw;
		border-radius: 1.6cqw;
		background: var(--bh-yellow);
		color: #141414;
		font-size: 8.5cqw;
		font-weight: 800;
		letter-spacing: -0.02em;
		white-space: nowrap;
		opacity: 0;
		animation: cap var(--dur) cubic-bezier(0.34, 1.56, 0.64, 1) infinite;
		box-shadow: 0 1cqw 0 #141414;
	}
	.cap.alt {
		background: #fff;
	}
	@keyframes cap {
		0% {
			opacity: 0;
			transform: scale(0.4) rotate(-6deg);
		}
		0.9% {
			opacity: 1;
			transform: scale(1.12) rotate(2deg);
		}
		1.6% {
			transform: scale(1) rotate(0);
		}
		4.2% {
			opacity: 1;
			transform: scale(1);
		}
		4.6%,
		100% {
			opacity: 0;
			transform: scale(0.9);
		}
	}
</style>
