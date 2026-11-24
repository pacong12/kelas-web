<script lang="ts">
	import MessageSquareTextIcon from '@lucide/svelte/icons/message-square-text';
	import SearchIcon from '@lucide/svelte/icons/search';
	import * as Empty from '$lib/components/ui/empty/index.js';
	import * as InputGroup from '$lib/components/ui/input-group/index.js';
	import { Skeleton } from '$lib/components/ui/skeleton/index.js';
	import { toast } from 'svelte-sonner';
	import ErrorAlert from '$lib/components/error-alert.svelte';
	import FilterChips from '$lib/components/filter-chips.svelte';
	import PromptCard from '$lib/components/learn/prompt-card.svelte';
	import { api } from '$lib/api.js';
	import { lessonHref } from '$lib/learn.js';
	import type { PromptCategory, PromptItem } from '$lib/types.js';

	/** Prompt library of a class (already filtered to the member's plan tier by the API). */
	let { slug, lessonTitles = {} }: { slug: string; lessonTitles?: Record<string, string> } = $props();

	const data = $derived(api<PromptCategory[]>(`/courses/${slug}/prompts`));
	/** Favorites changed on this page: the API list is fetched once, so keep the toggles here. */
	let favorites = $state<Record<string, boolean>>({});
	const FAVORITES = '__favorit';

	async function toggleFavorite(p: PromptItem) {
		const before = favorites[p.id] ?? !!p.favorite;
		favorites[p.id] = !before;
		try {
			favorites[p.id] = (await api<{ favorite: boolean }>(`/prompts/${p.id}/favorite`, { body: {} })).favorite;
		} catch (err) {
			favorites[p.id] = before;
			toast.error(err instanceof Error ? err.message : 'Gagal menyimpan favorit.');
		}
	}
	const withFavorite = (p: PromptItem): PromptItem =>
		p.favorite === undefined ? p : { ...p, favorite: favorites[p.id] ?? p.favorite };
	let query = $state('');
	let category = $state('');

	function filter(categories: PromptCategory[]) {
		const q = query.trim().toLowerCase();
		return categories
			.filter((c) => !category || category === FAVORITES || c.id === category)
			.map((c) => ({
				...c,
				prompts: (category === FAVORITES ? c.prompts.map(withFavorite).filter((p) => p.favorite) : c.prompts.map(withFavorite))
			}))
			.map((c) => ({
				...c,
				prompts: q
					? c.prompts.filter((p) =>
							[p.title, p.description ?? '', p.content, ...p.tags].some((s) => s.toLowerCase().includes(q))
						)
					: c.prompts
			}))
			.filter((c) => c.prompts.length > 0);
	}
</script>

{#await data}
	<Skeleton class="h-48 w-full" />
{:then categories}
	{@const shown = filter(categories)}
	{@const supportsFavorites = categories.some((c) => c.prompts.some((p) => p.favorite !== undefined))}
	<div class="flex flex-col gap-6">
		<div class="flex flex-col gap-3">
			<InputGroup.Root class="max-w-sm">
				<InputGroup.Input placeholder="Cari prompt, mis. hook" bind:value={query} aria-label="Cari prompt" />
				<InputGroup.Addon><SearchIcon /></InputGroup.Addon>
			</InputGroup.Root>
			{#if categories.length > 1 || supportsFavorites}
				<FilterChips
					label="Kategori prompt"
					options={[
						...(categories.length > 1 ? categories.map((c) => ({ value: c.id, label: c.name })) : []),
						...(supportsFavorites ? [{ value: FAVORITES, label: 'Favorit' }] : [])
					]}
					bind:value={category}
				/>
			{/if}
		</div>

		{#if shown.length === 0}
			<Empty.Root class="border border-dashed">
				<Empty.Header>
					<Empty.Media variant="icon"><MessageSquareTextIcon /></Empty.Media>
					<Empty.Title>{category === FAVORITES && !query
						? 'Belum ada prompt favorit'
						: query || category
							? 'Tidak ada prompt yang cocok'
							: 'Belum ada prompt'}</Empty.Title>
					{#if query || category}<Empty.Description>Coba kata kunci atau kategori lain.</Empty.Description>{/if}
				</Empty.Header>
			</Empty.Root>
		{/if}

		{#each shown as category (category.id)}
			<section class="flex flex-col gap-3">
				<h3 class="font-semibold">{category.name}</h3>
				<div class="grid gap-4 lg:grid-cols-2">
					{#each category.prompts as prompt (prompt.id)}
						<PromptCard
							{prompt}
							onfavorite={toggleFavorite}
							lesson={prompt.lessonId && lessonTitles[prompt.lessonId]
								? { href: lessonHref(slug, prompt.lessonId), title: lessonTitles[prompt.lessonId] }
								: null}
						/>
					{/each}
				</div>
			</section>
		{/each}
	</div>
{:catch err}
	<ErrorAlert error={err} />
{/await}
