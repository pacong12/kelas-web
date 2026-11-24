<script lang="ts">
	import { Badge } from '$lib/components/ui/badge/index.js';
	import CircleAlertIcon from '@lucide/svelte/icons/circle-alert';
	import CircleCheckIcon from '@lucide/svelte/icons/circle-check';
	import ExternalLinkIcon from '@lucide/svelte/icons/external-link';
	import InfoIcon from '@lucide/svelte/icons/info';
	import LightbulbIcon from '@lucide/svelte/icons/lightbulb';
	import TriangleAlertIcon from '@lucide/svelte/icons/triangle-alert';
	import * as Alert from '$lib/components/ui/alert/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as CodeBlock from '$lib/components/ui/code-block/index.js';
	import * as Item from '$lib/components/ui/item/index.js';
	import { inlineMarkdown, markdown } from '$lib/markdown.js';
	import type { Block } from '$lib/types.js';

	/**
	 * Lesson body blocks. kelas-api stores `content` as free-form JSON; the keys read here follow the demo
	 * seed (MARKDOWN/CALLOUT use `text`, CALLOUT `tone`) plus common fallbacks for the other types.
	 */
	let { blocks }: { blocks: Block[] } = $props();

	const str = (v: unknown) => (typeof v === 'string' ? v : '');

	const CALLOUT = {
		info: InfoIcon,
		tip: LightbulbIcon,
		success: CircleCheckIcon,
		warning: TriangleAlertIcon,
		danger: CircleAlertIcon
	} as const;
	/** Inline `code` as a small chip, without the backticks typography adds around it */
	const INLINE_CODE =
		'prose-code:before:content-none prose-code:after:content-none prose-code:rounded prose-code:bg-muted prose-code:px-1 prose-code:py-0.5 prose-code:font-normal [&_code]:rounded [&_code]:bg-muted [&_code]:px-1 [&_code]:text-[0.9em]';
	const calloutIcon = (tone: string) => CALLOUT[tone as keyof typeof CALLOUT] ?? InfoIcon;
</script>

<div class="flex flex-col gap-6">
	{#each blocks as block (block.position)}
		{@const c = block.content}
		{#if block.type === 'MARKDOWN'}
			<!-- Wide markdown tables scroll sideways instead of widening the page -->
			<div class="prose prose-neutral dark:prose-invert {INLINE_CODE} max-w-none [&_table]:block [&_table]:overflow-x-auto">
				{@html markdown(str(c.text))}
			</div>
		{:else if block.type === 'CALLOUT'}
			{@const Icon = calloutIcon(str(c.tone))}
			<Alert.Root variant={c.tone === 'danger' ? 'destructive' : 'default'}>
				<Icon />
				{#if c.title}<Alert.Title>{str(c.title)}</Alert.Title>{/if}
				<Alert.Description class={INLINE_CODE}>{@html inlineMarkdown(str(c.text))}</Alert.Description>
			</Alert.Root>
		{:else if block.type === 'CODE'}
			{@const code = str(c.code) || str(c.text)}
			<CodeBlock.Root>
				<CodeBlock.Header>
					<!-- A file name ("src/Root.tsx") when given, else the language -->
					<CodeBlock.Title class="flex items-center gap-2">
						<span class="truncate font-mono">{str(c.title) || str(c.language) || 'Kode'}</span>
						{#if c.title && c.language}<Badge variant="secondary">{str(c.language)}</Badge>{/if}
					</CodeBlock.Title>
					<CodeBlock.Actions><CodeBlock.CopyButton value={code} /></CodeBlock.Actions>
				</CodeBlock.Header>
				<CodeBlock.Content {code} />
			</CodeBlock.Root>
		{:else if block.type === 'IMAGE'}
			{@const src = str(c.url) || str(c.src)}
			{#if src}
				<figure class="flex flex-col gap-2">
					<img {src} alt={str(c.alt) || str(c.caption)} class="rounded-lg border" loading="lazy" />
					{#if c.caption}<figcaption class="text-muted-foreground text-center text-sm">{str(c.caption)}</figcaption>{/if}
				</figure>
			{/if}
		{:else if block.type === 'LINK'}
			{@const href = str(c.url) || str(c.href)}
			{#if href}
				<Item.Root variant="outline">
					<Item.Media variant="icon"><ExternalLinkIcon /></Item.Media>
					<Item.Content>
						<Item.Title>{str(c.title) || str(c.label) || href}</Item.Title>
						{#if c.description}<Item.Description>{str(c.description)}</Item.Description>{/if}
					</Item.Content>
					<Item.Actions>
						<Button variant="outline" size="sm" {href} target="_blank" rel="noopener noreferrer">Buka</Button>
					</Item.Actions>
				</Item.Root>
			{/if}
		{/if}
	{/each}
</div>
