<script lang="ts">
	import BookAIcon from '@lucide/svelte/icons/book-a';
	import SearchIcon from '@lucide/svelte/icons/search';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import * as Empty from '$lib/components/ui/empty/index.js';
	import * as InputGroup from '$lib/components/ui/input-group/index.js';
	import { Skeleton } from '$lib/components/ui/skeleton/index.js';
	import CopyButton from '$lib/components/copy-button.svelte';
	import ErrorAlert from '$lib/components/error-alert.svelte';
	import FilterChips from '$lib/components/filter-chips.svelte';
	import { api } from '$lib/api.js';
	import { lessonHref } from '$lib/learn.js';
	import type { GlossaryTerm } from '$lib/types.js';

	/** Editing terms ("Kamus editing"): what each means and how to ask the AI for it. */
	let { slug }: { slug: string } = $props();

	const data = $derived(api<GlossaryTerm[]>(`/courses/${slug}/glossary`));
	let query = $state('');
	let category = $state('');

	const categories = (terms: GlossaryTerm[]) => [...new Set(terms.map((t) => t.category))];
	function filter(terms: GlossaryTerm[]) {
		const q = query.trim().toLowerCase();
		return terms.filter(
			(t) =>
				(!category || t.category === category) &&
				(!q || [t.term, t.definition, t.example ?? ''].some((s) => s.toLowerCase().includes(q)))
		);
	}
</script>

{#await data}
	<Skeleton class="h-48 w-full" />
{:then terms}
	{@const shown = filter(terms)}
	<div class="flex flex-col gap-6">
		<div class="flex flex-col gap-3">
			<p class="text-muted-foreground text-sm">
				{terms.length} istilah editing. Pakai istilahnya saat menulis prompt supaya AI langsung paham maksudmu.
			</p>
			<InputGroup.Root class="max-w-sm">
				<InputGroup.Input placeholder="Cari istilah, mis. jump cut" bind:value={query} aria-label="Cari istilah" />
				<InputGroup.Addon><SearchIcon /></InputGroup.Addon>
			</InputGroup.Root>
			{#if categories(terms).length > 1}
				<FilterChips
					label="Kategori istilah"
					options={categories(terms).map((c) => ({ value: c, label: c }))}
					bind:value={category}
				/>
			{/if}
		</div>

		{#if shown.length === 0}
			<Empty.Root class="border border-dashed">
				<Empty.Header>
					<Empty.Media variant="icon"><BookAIcon /></Empty.Media>
					<Empty.Title>{terms.length ? 'Tidak ada istilah yang cocok' : 'Belum ada istilah'}</Empty.Title>
					{#if terms.length}<Empty.Description>Coba kata kunci atau kategori lain.</Empty.Description>{/if}
				</Empty.Header>
			</Empty.Root>
		{:else}
			<div class="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
				{#each shown as t (t.id)}
					<Card.Root size="sm">
						<Card.Header>
							<Card.Title>{t.term}</Card.Title>
							<Card.Action><Badge variant="secondary">{t.category}</Badge></Card.Action>
						</Card.Header>
						<Card.Content class="flex flex-1 flex-col gap-3">
							<p class="text-sm">{t.definition}</p>
							{#if t.example}
								<div class="bg-muted/60 flex flex-col gap-2 rounded-lg p-3">
									<div class="flex items-center justify-between gap-2">
										<span class="text-muted-foreground text-xs font-medium tracking-wide uppercase">Bilang ke AI</span>
										<CopyButton value={t.example} variant="ghost" size="xs" />
									</div>
									<p class="text-sm">{t.example}</p>
								</div>
							{/if}
							{#if t.lessons.length}
								<p class="text-muted-foreground mt-auto text-xs">
									Dibahas di
									{#each t.lessons as l, i (l.id)}{i ? ', ' : ' '}<a
											class="text-foreground hover:underline"
											href={lessonHref(slug, l.id)}>{l.title}</a
										>{/each}
								</p>
							{/if}
						</Card.Content>
					</Card.Root>
				{/each}
			</div>
		{/if}
	</div>
{:catch err}
	<ErrorAlert error={err} />
{/await}
