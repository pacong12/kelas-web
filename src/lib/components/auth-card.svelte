<script lang="ts">
	import * as Card from '$lib/components/ui/card/index.js';
	import type { Snippet } from 'svelte';

	/** Centered card shell shared by the sign-in / sign-up / password pages. */
	let {
		title,
		description,
		children,
		footer
	}: { title: string; description?: string; children: Snippet; footer?: Snippet } = $props();
</script>

<svelte:head><title>{title} · framix</title></svelte:head>

<div class="flex min-h-[calc(100svh-8rem)] items-center justify-center px-4 py-10">
	<div class="w-full max-w-sm">
		<Card.Root>
			<Card.Header>
				<Card.Title class="text-xl">{title}</Card.Title>
				{#if description}<Card.Description>{description}</Card.Description>{/if}
			</Card.Header>
			<Card.Content class="flex flex-col gap-4">
				{@render children()}
			</Card.Content>
		</Card.Root>
		{#if footer}
			<p class="text-muted-foreground mt-6 text-center text-sm">{@render footer()}</p>
		{/if}
	</div>
</div>
