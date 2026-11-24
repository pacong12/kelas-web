<script lang="ts">
	import ArrowDownIcon from '@lucide/svelte/icons/arrow-down';
	import ArrowUpIcon from '@lucide/svelte/icons/arrow-up';
	import { Button } from '$lib/components/ui/button/index.js';

	/** Up / down arrows for reordering a list item. */
	let {
		index,
		count,
		label,
		onmove
	}: { index: number; count: number; label: string; onmove: (by: -1 | 1) => void } = $props();
</script>

<div class="flex">
	<Button variant="ghost" size="icon-sm" disabled={index === 0} onclick={() => onmove(-1)} aria-label="Naikkan {label}">
		<ArrowUpIcon />
	</Button>
	<Button variant="ghost" size="icon-sm" disabled={index === count - 1} onclick={() => onmove(1)} aria-label="Turunkan {label}">
		<ArrowDownIcon />
	</Button>
</div>
