<script lang="ts">
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import * as Item from '$lib/components/ui/item/index.js';
	import { courseTools, toolHref } from '$lib/learn.js';
	import { TOOL_ICONS } from '$lib/member-nav.svelte.js';
	import type { Course } from '$lib/types.js';

	/** Shortcuts to the class's tool pages; only the tools this class has. */
	let { course }: { course: Course } = $props();

	const tools = $derived(courseTools(course).filter((t) => t.key !== 'materi'));
</script>

<div class="grid gap-3 sm:grid-cols-2">
	{#each tools as t (t.key)}
		{@const Icon = TOOL_ICONS[t.key]}
		<Item.Root variant="outline">
			{#snippet child({ props })}
				<a href={toolHref(course.slug, t.key)} {...props}>
					<Item.Media variant="icon"><Icon /></Item.Media>
					<Item.Content>
						<Item.Title>{t.title} {#if t.count}<Badge variant="secondary">{t.count}</Badge>{/if}</Item.Title>
						<Item.Description>{t.text}</Item.Description>
					</Item.Content>
					<Item.Actions><ChevronRightIcon class="text-muted-foreground size-4" /></Item.Actions>
				</a>
			{/snippet}
		</Item.Root>
	{/each}
</div>
