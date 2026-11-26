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

<div class="relative isolate flex min-h-[calc(100svh-8rem)] items-center justify-center overflow-hidden px-4 py-10">
	<!-- Bauhaus backdrop: the logo's shapes, scattered -->
	<div aria-hidden="true" class="pointer-events-none absolute inset-0 -z-10">
		<div class="bg-bh-red absolute top-[12%] left-[8%] size-28 rounded-full opacity-80 md:size-40"></div>
		<div class="bg-bh-blue absolute right-[6%] bottom-[10%] size-36 rotate-6 md:size-52"></div>
		<div
			class="bg-bh-yellow absolute right-[18%] bottom-[30%] size-24 [clip-path:polygon(0_100%,100%_0,100%_100%)] md:size-32"
		></div>
		<div class="bg-bh-ink absolute top-0 bottom-0 left-[22%] hidden w-1.5 md:block"></div>
	</div>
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
