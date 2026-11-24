<script lang="ts">
	import StarIcon from '@lucide/svelte/icons/star';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Toggle } from '$lib/components/ui/toggle/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import CopyButton from '$lib/components/copy-button.svelte';
	import PromptText from '$lib/components/learn/prompt-text.svelte';
	import type { PromptItem } from '$lib/types.js';

	/** A ready-to-copy prompt. `lesson` links back to where it's used (left out on the lesson page itself). */
	let {
		prompt,
		lesson,
		onfavorite
	}: {
		prompt: PromptItem;
		lesson?: { href: string; title: string } | null;
		/** Shows the star when the API supports favorites */
		onfavorite?: (prompt: PromptItem) => void;
	} = $props();
</script>

<Card.Root size="sm">
	<Card.Header>
		<Card.Title class="leading-snug">{prompt.title}</Card.Title>
		{#if prompt.description}<Card.Description>{prompt.description}</Card.Description>{/if}
		<Card.Action class="flex gap-1">
			{#if onfavorite && prompt.favorite !== undefined}
				<Toggle
					size="sm"
					pressed={prompt.favorite}
					onPressedChange={() => onfavorite(prompt)}
					aria-label={prompt.favorite ? 'Hapus dari favorit' : 'Tambah ke favorit'}
				>
					<StarIcon class={prompt.favorite ? 'fill-amber-400 text-amber-500' : ''} />
				</Toggle>
			{/if}
			<CopyButton value={prompt.content} />
		</Card.Action>
	</Card.Header>
	<Card.Content class="flex flex-1 flex-col gap-3">
		<PromptText text={prompt.content} />
		{#if prompt.tags.length || lesson}
			<div class="mt-auto flex flex-wrap items-center gap-2 text-xs">
				{#each prompt.tags as tag (tag)}<Badge variant="secondary">{tag}</Badge>{/each}
				{#if lesson}
					<a class="text-muted-foreground ml-auto hover:underline" href={lesson.href}>Dipakai di: {lesson.title}</a>
				{/if}
			</div>
		{/if}
	</Card.Content>
</Card.Root>
