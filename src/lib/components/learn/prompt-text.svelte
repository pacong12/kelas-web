<script lang="ts">
	import { cn } from '$lib/utils.js';

	/** Prompt text with the parts to fill in ([like this] or {like this}) highlighted. */
	let { text, class: className }: { text: string; class?: string } = $props();

	const PLACEHOLDER = /^(\[.*\]|\{.*\})$/;
	const parts = $derived(text.split(/(\[[^\]\n]+\]|\{[^}\n]+\})/g).filter(Boolean));
</script>

<p class={cn('bg-muted/60 rounded-lg p-3 text-sm leading-relaxed whitespace-pre-wrap', className)}>
	{#each parts as part, i (i)}{#if PLACEHOLDER.test(part)}<mark
				class="rounded bg-sky-500/15 px-0.5 text-sky-800 dark:text-sky-200">{part}</mark
			>{:else}{part}{/if}{/each}
</p>
