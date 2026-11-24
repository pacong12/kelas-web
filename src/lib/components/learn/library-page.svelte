<script lang="ts">
	import LibraryIcon from '@lucide/svelte/icons/library';
	import type { Snippet } from 'svelte';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Empty from '$lib/components/ui/empty/index.js';
	import { Skeleton } from '$lib/components/ui/skeleton/index.js';
	import FilterChips from '$lib/components/filter-chips.svelte';
	import PageHeader from '$lib/components/page-header.svelte';
	import { toolCount } from '$lib/learn.js';
	import { learning, loadOwnedCourses } from '$lib/learning.svelte.js';
	import type { LibraryKey } from '$lib/member-nav.svelte.js';
	import type { Course } from '$lib/types.js';

	/**
	 * Perpustakaan page: one tool gathered over all the member's classes, without opening a class.
	 * `single` shows one class at a time (Brand kamu is saved per class); otherwise every class with the
	 * tool gets a section, filterable by class.
	 */
	let {
		tool,
		title,
		description,
		single = false,
		children
	}: { tool: LibraryKey; title: string; description: string; single?: boolean; children: Snippet<[Course]> } =
		$props();

	$effect(() => {
		loadOwnedCourses();
	});

	const courses = $derived((learning.owned ?? []).filter((c) => toolCount(c, tool) !== false));
	let picked = $state('');
	const shown = $derived(
		single ? courses.filter((c) => c.slug === (picked || courses[0]?.slug)) : courses.filter((c) => !picked || c.slug === picked)
	);
</script>

<PageHeader {title} {description} />

{#if learning.owned === null}
	<Skeleton class="h-64 w-full" />
{:else if courses.length === 0}
	<Empty.Root class="border border-dashed">
		<Empty.Header>
			<Empty.Media variant="icon"><LibraryIcon /></Empty.Media>
			<Empty.Title>Belum ada {title.toLowerCase()} di kelasmu</Empty.Title>
		</Empty.Header>
		<Empty.Content><Button href="/learn">Kelas saya</Button></Empty.Content>
	</Empty.Root>
{:else}
	{#if courses.length > 1}
		{#if single}
			<!-- Brand kamu belongs to one class at a time: no "Semua" -->
			<FilterChips
				label="Pilih kelas"
				options={courses.slice(1).map((c) => ({ value: c.slug, label: c.title }))}
				bind:value={picked}
				allLabel={courses[0].title}
			/>
		{:else}
			<FilterChips label="Filter kelas" options={courses.map((c) => ({ value: c.slug, label: c.title }))} bind:value={picked} />
		{/if}
	{/if}
	{#each shown as course (course.slug)}
		<section class="flex flex-col gap-4">
			{#if courses.length > 1}
				<h2 class="text-lg font-semibold tracking-tight">
					<a href="/learn/{course.slug}" class="hover:underline">{course.title}</a>
				</h2>
			{/if}
			{@render children(course)}
		</section>
	{/each}
{/if}
