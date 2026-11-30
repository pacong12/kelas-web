<script lang="ts">
	import { inview } from '$lib/inview.js';
	import { reveal } from '$lib/motion.js';

	/** Who the class is for: four solid tiles in the logo colors, each with its own moving Bauhaus shape. */
	const TILES = [
		{ id: 'creator', title: 'Kreator konten', body: 'Upload rutin tanpa begadang di depan timeline.', wide: true },
		{ id: 'shop', title: 'Yang jualan online', body: 'Bikin video produk sendiri untuk Reels, TikTok, dan Shorts.', wide: false },
		{ id: 'brand', title: 'Personal branding', body: 'Fokus ngomong di depan kamera, urusan rapinya lewat chat.', wide: false },
		{ id: 'new', title: 'Pemula total', body: 'Belum pernah ngedit dan tidak bisa coding? Mulai dari nol di sini.', wide: true }
	] as const;
</script>

<ul use:inview class="who grid gap-4 md:grid-cols-5">
	{#each TILES as t, i (t.id)}
		<li
			use:reveal
			style="--d:{i * 90}ms"
			class="tile {t.id} relative isolate flex min-h-[21rem] flex-col justify-end overflow-hidden rounded-3xl p-7 md:p-8 {t.wide ? 'md:col-span-3' : 'md:col-span-2'}"
		>
			<span class="art" aria-hidden="true">
				{#if t.id === 'creator'}<i class="a"></i><i class="b"></i><i class="c"></i>
				{:else if t.id === 'shop'}<i class="a"></i><i class="b"></i>
				{:else if t.id === 'brand'}<i class="a"></i><i class="b"></i>
				{:else}<i class="a"></i><i class="b"></i><i class="c"></i><i class="d"></i>{/if}
			</span>
			<h3 class="display text-3xl md:text-4xl">{t.title}</h3>
			<p class="mt-3 max-w-sm leading-relaxed opacity-90">{t.body}</p>
		</li>
	{/each}
</ul>

<style>
	.tile.creator {
		background: #1e3f8f;
		color: #fff;
	}
	.tile.shop {
		background: #f2b705;
		color: #141414;
	}
	.tile.brand {
		background: #c9261b;
		color: #fff;
	}
	.tile.new {
		background: #f2e9dc;
		color: #141414;
		box-shadow: inset 0 0 0 1px rgb(20 20 20 / 0.12);
	}
	.art {
		position: absolute;
		z-index: -1;
		inset: 0;
		transition: transform 700ms cubic-bezier(0.22, 1, 0.36, 1);
	}
	.tile:hover .art {
		transform: scale(1.08) rotate(-2deg);
	}
	.art i {
		position: absolute;
		display: block;
		animation-play-state: paused !important;
	}
	.who:global([data-inview]) .art i {
		animation-play-state: running !important;
	}

	/* Creator: stacked frames that shuffle */
	.creator i {
		top: 1.75rem;
		width: 5.5rem;
		height: 7.5rem;
		border-radius: 0.9rem;
		animation: frame 5s cubic-bezier(0.65, 0, 0.35, 1) infinite;
	}
	.creator .a {
		right: 9.5rem;
		background: #f2b705;
	}
	.creator .b {
		right: 5.5rem;
		background: #d72b1f;
		animation-delay: -1.2s;
	}
	.creator .c {
		right: 1.5rem;
		background: #f2e9dc;
		animation-delay: -2.4s;
	}
	@keyframes frame {
		50% {
			transform: translateY(1.5rem) rotate(6deg);
		}
	}
	/* Shop: a price tag swinging from a circle */
	.shop .a {
		top: -2rem;
		right: -2rem;
		width: 10rem;
		height: 10rem;
		border-radius: 50%;
		background: #141414;
	}
	.shop .b {
		top: 3rem;
		right: 3rem;
		width: 4rem;
		height: 5.5rem;
		clip-path: polygon(50% 0, 100% 28%, 100% 100%, 0 100%, 0 28%);
		background: #d72b1f;
		transform-origin: 50% 0;
		animation: swing 2.8s ease-in-out infinite alternate;
	}
	@keyframes swing {
		from {
			transform: rotate(-14deg);
		}
		to {
			transform: rotate(14deg);
		}
	}
	/* Personal branding: head and shoulders that nod */
	.brand .a {
		top: 1.75rem;
		right: 3.25rem;
		width: 4.5rem;
		height: 4.5rem;
		border-radius: 50%;
		background: #f2b705;
		animation: nod 2.4s ease-in-out infinite alternate;
	}
	.brand .b {
		top: 6.5rem;
		right: 1rem;
		width: 9rem;
		height: 4.5rem;
		border-radius: 9rem 9rem 0 0;
		background: #141414;
	}
	@keyframes nod {
		to {
			transform: translateY(0.6rem) translateX(-0.4rem);
		}
	}
	/* Beginner: steps that rise one after another */
	.new i {
		top: 1.75rem;
		width: 3.25rem;
		height: 8rem;
		transform-origin: 50% 100%;
		border-radius: 0.4rem;
		animation: grow 4s cubic-bezier(0.65, 0, 0.35, 1) infinite;
	}
	.new .a {
		right: 13.5rem;
		scale: 1 0.3;
		background: #1e3f8f;
	}
	.new .b {
		right: 9.75rem;
		scale: 1 0.5;
		background: #d72b1f;
		animation-delay: 0.2s;
	}
	.new .c {
		right: 6rem;
		scale: 1 0.75;
		background: #f2b705;
		animation-delay: 0.4s;
	}
	.new .d {
		right: 2.25rem;
		background: #141414;
		animation-delay: 0.6s;
	}
	@keyframes grow {
		0%,
		100% {
			transform: scaleY(1);
		}
		50% {
			transform: scaleY(0.55);
		}
	}
</style>
