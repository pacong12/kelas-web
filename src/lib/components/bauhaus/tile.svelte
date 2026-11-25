<script lang="ts">
	import { BH_COLORS, SHAPE_PATH, type Tile } from '$lib/bauhaus.js';
	import { cn } from '$lib/utils.js';

	/** One square of a Bauhaus composition: a colored field with a shape that spins between states. */
	let { tile, class: className }: { tile: Tile; class?: string } = $props();
</script>

<svg viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden="true" class={cn('block size-full', className)}>
	<rect width="1" height="1" fill={BH_COLORS[tile.bg]} class="bh-motion transition-[fill] duration-300" />
	{#if tile.shape !== 'none'}
		<path
			d={SHAPE_PATH[tile.shape]}
			fill={BH_COLORS[tile.fg]}
			class="bh-motion transition-[transform,fill] duration-500 ease-[cubic-bezier(.34,1.56,.64,1)]"
			style="transform-box: view-box; transform-origin: center; transform: rotate({tile.turns * 90}deg)"
		/>
	{/if}
</svg>
