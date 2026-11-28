<script lang="ts">
	import * as Card from '$lib/components/ui/card/index.js';
	import Aura from '$lib/components/aura.svelte';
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

<div class="relative isolate flex min-h-[calc(100svh-8rem)] items-center justify-center overflow-hidden px-4 py-10">
	<div class="absolute top-1/2 left-1/2 -z-10 size-[28rem] -translate-1/2"><Aura strength={0.7} /></div>
	<div class="w-full max-w-sm">
		<Card.Root>
			<Card.Header>
				<Card.Title class="text-2xl font-semibold">{title}</Card.Title>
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
