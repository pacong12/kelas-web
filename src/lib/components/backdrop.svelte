<script lang="ts">
	/**
	 * Site-wide background, so no page sits on a flat color:
	 *  1. soft glows in the logo colors, drifting slowly;
	 *  2. a hairline grid that fades out toward the edges;
	 *  3. outlined Bauhaus shapes floating, with a little parallax while scrolling;
	 *  4. a fine grain, so the colors read like printed paper.
	 * Fixed behind everything, never interactive. Only transform/opacity animate (no blur filters);
	 * the grain is a static tile rendered once.
	 */
</script>

<div class="backdrop" aria-hidden="true">
	<div class="glows">
		<span class="glow g1"></span>
		<span class="glow g2"></span>
		<span class="glow g3"></span>
	</div>
	<div class="grid-lines"></div>
	<div class="shapes">
		<svg class="shape s1" viewBox="0 0 100 100"><circle cx="50" cy="50" r="48" /></svg>
		<svg class="shape s2" viewBox="0 0 100 100"><path d="M2 2H98A96 96 0 0 1 2 98Z" /></svg>
		<svg class="shape s3" viewBox="0 0 100 100"><path d="M2 98L98 2V98Z" /></svg>
		<svg class="shape s4" viewBox="0 0 100 100"><rect x="2" y="2" width="96" height="96" /></svg>
		<svg class="shape s5" viewBox="0 0 100 100"><path d="M2 98A48 48 0 0 1 98 98Z" /></svg>
	</div>
	<div class="grain"></div>
</div>

<style>
	.backdrop {
		position: fixed;
		inset: 0;
		z-index: -1;
		overflow: hidden;
		pointer-events: none;
		--glow-a: 0.5;
		--line: color-mix(in oklab, var(--foreground) 6%, transparent);
		--shape-a: 0.16;
	}
	:global(.dark) .backdrop {
		--glow-a: 0.55;
		--line: color-mix(in oklab, var(--foreground) 5%, transparent);
		--shape-a: 0.13;
	}

	/* 1. Glows */
	.glow {
		position: absolute;
		border-radius: 50%;
		opacity: var(--glow-a);
		will-change: transform;
	}
	.g1 {
		top: -25vmax;
		left: -15vmax;
		width: 70vmax;
		height: 70vmax;
		background: radial-gradient(circle, rgb(30 63 143 / 0.55) 0%, rgb(30 63 143 / 0) 62%);
		animation: drift1 26s ease-in-out infinite alternate;
	}
	.g2 {
		top: 10vh;
		right: -25vmax;
		width: 60vmax;
		height: 60vmax;
		background: radial-gradient(circle, rgb(215 43 31 / 0.32) 0%, rgb(215 43 31 / 0) 62%);
		animation: drift2 32s ease-in-out infinite alternate;
	}
	.g3 {
		bottom: -30vmax;
		left: 20vw;
		width: 65vmax;
		height: 65vmax;
		background: radial-gradient(circle, rgb(242 183 5 / 0.3) 0%, rgb(242 183 5 / 0) 62%);
		animation: drift3 28s ease-in-out infinite alternate;
	}
	@keyframes drift1 {
		to {
			transform: translate(12vw, 10vh) scale(1.1);
		}
	}
	@keyframes drift2 {
		to {
			transform: translate(-14vw, 16vh) scale(0.9);
		}
	}
	@keyframes drift3 {
		to {
			transform: translate(10vw, -14vh) scale(1.15);
		}
	}

	/* 2. Hairline grid, strongest at the top center */
	.grid-lines {
		position: absolute;
		inset: 0;
		background-image:
			linear-gradient(to right, var(--line) 1px, transparent 1px),
			linear-gradient(to bottom, var(--line) 1px, transparent 1px);
		background-size: 72px 72px;
		background-position: center top;
		mask-image: radial-gradient(ellipse 80% 70% at 50% 20%, #000 20%, transparent 75%);
	}

	/* 3. Floating outlined shapes */
	.shapes {
		position: absolute;
		inset: 0;
	}
	.shape {
		position: absolute;
		fill: none;
		stroke-width: 1.2;
		vector-effect: non-scaling-stroke;
		opacity: var(--shape-a);
	}
	.shape :global(*) {
		vector-effect: non-scaling-stroke;
	}
	.s1 {
		top: 14vh;
		right: 7vw;
		width: 22vmax;
		stroke: var(--bh-blue);
		animation: float 18s ease-in-out infinite alternate;
	}
	.s2 {
		top: 58vh;
		left: -4vw;
		width: 18vmax;
		stroke: var(--bh-red);
		animation: spin 90s linear infinite;
	}
	.s3 {
		bottom: 6vh;
		right: 22vw;
		width: 12vmax;
		stroke: var(--bh-yellow);
		animation: float 22s ease-in-out -6s infinite alternate;
	}
	.s4 {
		top: 6vh;
		left: 30vw;
		width: 7vmax;
		stroke: var(--foreground);
		animation: spin 120s linear infinite reverse;
	}
	.s5 {
		top: 40vh;
		left: 48vw;
		width: 9vmax;
		stroke: var(--bh-blue);
		animation: float 20s ease-in-out -10s infinite alternate;
	}
	:global(.dark) .s1,
	:global(.dark) .s5 {
		stroke: #7392e3;
	}
	@keyframes float {
		to {
			transform: translate(2vw, -4vh) rotate(12deg);
		}
	}
	@keyframes spin {
		to {
			transform: rotate(360deg);
		}
	}
	/* Parallax: shapes drift up a little as the page scrolls (where scroll timelines exist) */
	@supports (animation-timeline: scroll()) {
		.shapes {
			animation: parallax linear both;
			animation-timeline: scroll(root);
		}
		@keyframes parallax {
			to {
				transform: translateY(-18vh);
			}
		}
	}

	/* 4. Grain */
	.grain {
		position: absolute;
		inset: 0;
		opacity: 0.07;
		background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0.5 0 0 0 0 0.5 0 0 0 0 0.5 0 0 0 1 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
		mix-blend-mode: overlay;
	}
	:global(.dark) .grain {
		opacity: 0.1;
	}
</style>
