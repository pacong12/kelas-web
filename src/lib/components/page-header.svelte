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

<div class="page-head flex flex-wrap items-end justify-between gap-4 pb-2">
	<div class="flex flex-col gap-1.5">
		<h1 class="text-3xl font-semibold tracking-[-0.035em] md:text-4xl">{title}</h1>
		{#if description}<p class="text-muted-foreground">{description}</p>{/if}
	</div>
	{#if actions}<div class="flex gap-2">{@render actions()}</div>{/if}
</div>

<style>
	.page-head > * {
		animation: head-in 600ms cubic-bezier(0.22, 1, 0.36, 1) both;
	}
	.page-head > :nth-child(2) {
		animation-delay: 80ms;
	}
	@keyframes head-in {
		from {
			opacity: 0;
			transform: translateY(10px);
		}
	}
</style>
