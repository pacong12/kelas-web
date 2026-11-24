<script lang="ts">
	import ChevronLeftIcon from '@lucide/svelte/icons/chevron-left';
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import { Button } from '$lib/components/ui/button/index.js';

	/** Previous / next for paged admin lists. */
	let { page, totalPages, onPage }: { page: number; totalPages: number; onPage: (page: number) => void } = $props();
</script>

{#if totalPages > 1}
	<nav class="flex items-center justify-end gap-2" aria-label="Halaman">
		<span class="text-muted-foreground mr-2 text-sm tabular-nums">Halaman {page} dari {totalPages}</span>
		<Button variant="outline" size="icon-sm" disabled={page <= 1} onclick={() => onPage(page - 1)} aria-label="Sebelumnya">
			<ChevronLeftIcon />
		</Button>
		<Button variant="outline" size="icon-sm" disabled={page >= totalPages} onclick={() => onPage(page + 1)} aria-label="Berikutnya">
			<ChevronRightIcon />
		</Button>
	</nav>
{/if}
