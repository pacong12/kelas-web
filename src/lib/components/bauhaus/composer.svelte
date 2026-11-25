<script lang="ts">
	import { onMount } from 'svelte';
	import DicesIcon from '@lucide/svelte/icons/dices';
	import DownloadIcon from '@lucide/svelte/icons/download';
	import PaletteIcon from '@lucide/svelte/icons/palette';
	import RotateCwIcon from '@lucide/svelte/icons/rotate-cw';
	import ShapesIcon from '@lucide/svelte/icons/shapes';
	import { Button } from '$lib/components/ui/button/index.js';
	import BhTile from '$lib/components/bauhaus/tile.svelte';
	import {
		BH_COLORS,
		COLORS,
		COLOR_LABEL,
		SHAPES,
		SHAPE_LABEL,
		SHAPE_PATH,
		randomComposition,
		type Tile
	} from '$lib/bauhaus.js';
	import { cn } from '$lib/utils.js';

	/**
	 * Home page toy: a 3×3 Bauhaus board. Pick a tool, click tiles to rotate them, swap the shape or
	 * recolor; shuffle, or download the result as SVG. While nobody touches it, a tile turns on its
	 * own every few seconds (not with reduced motion).
	 */

	type Tool = 'rotate' | 'shape' | 'color';
	const TOOLS: { id: Tool; label: string; icon: typeof RotateCwIcon }[] = [
		{ id: 'rotate', label: 'Putar', icon: RotateCwIcon },
		{ id: 'shape', label: 'Bentuk', icon: ShapesIcon },
		{ id: 'color', label: 'Warna', icon: PaletteIcon }
	];

	// Opening composition: a nod to the logo (red sun top left, yellow triangle bottom right)
	let tiles = $state<Tile[]>([
		{ shape: 'circle', turns: 0, bg: 'blue', fg: 'red' },
		{ shape: 'half', turns: 2, bg: 'paper', fg: 'ink' },
		{ shape: 'quarter', turns: 1, bg: 'yellow', fg: 'blue' },
		{ shape: 'square', turns: 0, bg: 'ink', fg: 'paper' },
		{ shape: 'quarter', turns: 2, bg: 'red', fg: 'paper' },
		{ shape: 'circle', turns: 0, bg: 'paper', fg: 'blue' },
		{ shape: 'half', turns: 1, bg: 'blue', fg: 'yellow' },
		{ shape: 'none', turns: 0, bg: 'paper', fg: 'ink' },
		{ shape: 'triangle', turns: 0, bg: 'blue', fg: 'yellow' }
	]);
	let tool = $state<Tool>('rotate');
	let moves = $state(0);
	let touched = false;
	let tilt = $state({ x: 0, y: 0 });
	let reduceMotion = false;

	const next = <T,>(list: readonly T[], current: T) => list[(list.indexOf(current) + 1) % list.length];

	function apply(i: number) {
		touched = true;
		moves++;
		const t = tiles[i];
		if (tool === 'rotate') t.turns++;
		else if (tool === 'shape') t.shape = next(SHAPES, t.shape);
		else {
			// Cycle the field color; keep the shape visible by stepping it too when they would match
			t.bg = next(COLORS, t.bg);
			if (t.fg === t.bg) t.fg = next(COLORS, t.fg);
		}
	}

	function shuffle() {
		touched = true;
		moves++;
		tiles = randomComposition(tiles.length, Math.random, tiles);
	}

	function download() {
		const cell = 100;
		const gap = 6;
		const size = cell * 3 + gap * 4;
		const body = tiles
			.map((t, i) => {
				const x = gap + (i % 3) * (cell + gap);
				const y = gap + Math.floor(i / 3) * (cell + gap);
				const shape =
					t.shape === 'none'
						? ''
						: `<path d="${SHAPE_PATH[t.shape]}" fill="${BH_COLORS[t.fg]}" transform="rotate(${(t.turns % 4) * 90} .5 .5)"/>`;
				return `<g transform="translate(${x} ${y}) scale(${cell})"><rect width="1" height="1" fill="${BH_COLORS[t.bg]}"/>${shape}</g>`;
			})
			.join('');
		const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size * 2}" height="${size * 2}"><rect width="${size}" height="${size}" fill="${BH_COLORS.ink}"/>${body}</svg>`;
		const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
		const a = Object.assign(document.createElement('a'), { href: url, download: 'komposisi-framix.svg' });
		a.click();
		setTimeout(() => URL.revokeObjectURL(url), 1000);
	}

	function onPointerMove(e: PointerEvent) {
		if (reduceMotion || e.pointerType !== 'mouse') return;
		const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
		tilt = { x: ((e.clientX - r.left) / r.width - 0.5) * 10, y: ((e.clientY - r.top) / r.height - 0.5) * -10 };
	}

	onMount(() => {
		reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
		if (reduceMotion) return;
		// Idle animation until the visitor plays with it
		const id = setInterval(() => {
			if (touched || document.hidden) return;
			tiles[Math.floor(Math.random() * tiles.length)].turns++;
		}, 2200);
		return () => clearInterval(id);
	});

	const describe = (t: Tile, i: number) =>
		`Petak ${i + 1}: ${t.shape === 'none' ? 'kosong' : `${SHAPE_LABEL[t.shape]} ${COLOR_LABEL[t.fg]}`} di atas ${COLOR_LABEL[t.bg]}`;
</script>

<div class="flex w-full max-w-md flex-col gap-4 xl:max-w-lg">
	<!-- Board -->
	<div
		class="[perspective:900px]"
		role="presentation"
		onpointermove={onPointerMove}
		onpointerleave={() => (tilt = { x: 0, y: 0 })}
	>
		<div
			class="bg-bh-ink border-bh-ink bh-shadow-lg bh-motion grid aspect-square grid-cols-3 gap-1.5 border-[6px] transition-transform duration-200 ease-out"
			style="transform: rotateY({tilt.x}deg) rotateX({tilt.y}deg)"
		>
			{#each tiles as tile, i (i)}
				<button
					type="button"
					class="group focus-visible:ring-bh-yellow relative cursor-pointer overflow-hidden outline-none focus-visible:z-10 focus-visible:ring-4"
					aria-label="{describe(tile, i)}. Klik untuk {TOOLS.find((t) => t.id === tool)?.label.toLowerCase()}."
					onclick={() => apply(i)}
				>
					<BhTile
						{tile}
						class="bh-motion transition-transform duration-200 group-hover:scale-[1.04] group-active:scale-95"
					/>
				</button>
			{/each}
		</div>
	</div>

	<!-- Toolbar -->
	<div class="flex flex-wrap items-center gap-2">
		<div role="radiogroup" aria-label="Alat" class="border-bh-edge dark:border-foreground/40 flex border-2">
			{#each TOOLS as t (t.id)}
				<button
					type="button"
					role="radio"
					aria-checked={tool === t.id}
					onclick={() => (tool = t.id)}
					class={cn(
						'focus-visible:ring-ring flex items-center gap-1.5 px-3 py-1.5 text-sm font-semibold outline-none focus-visible:ring-3 [&_svg]:size-4',
						tool === t.id ? 'bg-bh-ink text-bh-paper dark:bg-bh-paper dark:text-bh-ink' : 'hover:bg-accent'
					)}
				>
					<t.icon aria-hidden="true" />
					{t.label}
				</button>
			{/each}
		</div>
		<Button variant="secondary" size="sm" onclick={shuffle}><DicesIcon /> Acak</Button>
		<Button variant="outline" size="icon-sm" onclick={download} aria-label="Unduh komposisi sebagai SVG" title="Unduh SVG">
			<DownloadIcon />
		</Button>
	</div>
	<p class="text-muted-foreground text-xs" aria-live="polite">
		{#if moves === 0}
			Klik petak untuk bermain. Pilih alat di atas: putar, ganti bentuk, atau warnai.
		{:else}
			{moves} gerakan. Komposisimu, karyamu.
		{/if}
	</p>
</div>
