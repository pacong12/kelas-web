<script lang="ts">
	import { AspectRatio } from '$lib/components/ui/aspect-ratio/index.js';
	import { cn } from '$lib/utils.js';

	/**
	 * Course cover image, or a neutral tile with the course initials when there is none. 16:9 by default;
	 * `fill` drops the ratio so the cover fills a box sized by its parent instead.
	 */
	let {
		title,
		coverUrl,
		fill = false,
		class: className
	}: { title: string; coverUrl: string | null; fill?: boolean; class?: string } = $props();

	const initials = $derived(
		title
			.split(/[\s:]+/)
			.filter(Boolean)
			.slice(0, 2)
			.map((w) => w[0]?.toUpperCase())
			.join('')
	);
</script>

{#snippet cover()}
	{#if coverUrl}
		<img src={coverUrl} alt="" class="size-full object-cover" loading="lazy" />
	{:else}
		<div
			class="from-muted to-accent text-muted-foreground grid size-full place-items-center bg-gradient-to-br text-3xl font-semibold tracking-tight"
			aria-hidden="true"
		>
			{initials}
		</div>
	{/if}
{/snippet}

{#if fill}
	<div class={cn('bg-muted size-full overflow-hidden', className)}>{@render cover()}</div>
{:else}
	<AspectRatio ratio={16 / 9} class={cn('bg-muted overflow-hidden', className)}>{@render cover()}</AspectRatio>
{/if}
