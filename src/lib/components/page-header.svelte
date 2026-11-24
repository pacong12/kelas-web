<script lang="ts">
	import type { Snippet } from 'svelte';

	let {
		title,
		description,
		actions,
		documentTitle = title
	}: { title: string; description?: string; actions?: Snippet; documentTitle?: string } = $props();
</script>

<svelte:head><title>{documentTitle} · framix</title></svelte:head>

<div class="flex flex-wrap items-end justify-between gap-4">
	<div>
		<h1 class="text-2xl font-semibold tracking-tight">{title}</h1>
		{#if description}<p class="text-muted-foreground">{description}</p>{/if}
	</div>
	{#if actions}<div class="flex gap-2">{@render actions()}</div>{/if}
</div>
