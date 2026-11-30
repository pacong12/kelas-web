<script lang="ts">
	import OtherProductCard from './other-product-card.svelte';
	import { reveal } from '$lib/motion.js';
	import type { OtherProduct } from '$lib/other-products.js';

	/** "Produk lain" as cards in the logo colors. */
	let { items }: { items: OtherProduct[] } = $props();
</script>

<ul class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
	{#each items as p, i (p.id)}
		<li use:reveal style="--d:{i * 80}ms" class="flex min-w-0"><OtherProductCard product={p} index={i} /></li>
	{/each}
</ul>
