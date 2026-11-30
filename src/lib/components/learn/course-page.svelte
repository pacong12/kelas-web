<script lang="ts">
	import { page } from '$app/state';
	import LockIcon from '@lucide/svelte/icons/lock';
	import SearchXIcon from '@lucide/svelte/icons/search-x';
	import type { Snippet } from 'svelte';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Empty from '$lib/components/ui/empty/index.js';
	import { Skeleton } from '$lib/components/ui/skeleton/index.js';
	import ClassNav from '$lib/components/learn/class-nav.svelte';
	import ErrorAlert from '$lib/components/error-alert.svelte';
	import { ApiError } from '$lib/api.js';
	import { learning } from '$lib/learning.svelte.js';
	import { toolCount, type ToolKey } from '$lib/learn.js';
	import type { Course } from '$lib/types.js';

	/**
	 * Frame for a class tool page (/learn/[slug]/gaya, …): the class title above the page title, and the
	 * loading / no access / not in this class states, so each page only renders its content.
	 */
	let {
		title,
		description,
		tool,
		children
	}: { title: string; description?: string; tool?: ToolKey; children: Snippet<[Course]> } = $props();

	const course = $derived(learning.course);
	const error = $derived(learning.courseError);
	const noAccess = $derived(error instanceof ApiError && (error.status === 403 || error.status === 404));
</script>

<svelte:head><title>{title}{course ? ` · ${course.title}` : ''} · framix</title></svelte:head>

{#if noAccess}
	<Empty.Root class="border border-dashed">
		<Empty.Header>
			<Empty.Media variant="icon"><LockIcon /></Empty.Media>
			<Empty.Title>{(error as ApiError).status === 404 ? 'Kelas tidak ditemukan' : 'Kamu belum punya akses ke kelas ini'}</Empty.Title>
			<Empty.Description>{(error as ApiError).message}</Empty.Description>
		</Empty.Header>
		<Empty.Content>
			{#if (error as ApiError).status === 403}
				<Button href="/courses/{page.params.slug}">Buka kelas ini</Button>
				<Button variant="outline" href="/courses#bundel">Lihat promo bundel</Button>
			{:else}
				<Button href="/courses">Lihat katalog</Button>
			{/if}
		</Empty.Content>
	</Empty.Root>
{:else if error}
	<ErrorAlert {error} />
{:else if !course}
	<div class="flex flex-col gap-2"><Skeleton class="h-4 w-48" /><Skeleton class="h-8 w-64" /></div>
	<Skeleton class="h-64 w-full" />
{:else}
	<ClassNav {course} />
	<div>
		<a href="/learn/{course.slug}" class="text-muted-foreground text-sm hover:underline">{course.title}</a>
		<h1 class="text-2xl font-semibold tracking-tight">{title}</h1>
		{#if description}<p class="text-muted-foreground">{description}</p>{/if}
	</div>
	{#if tool && toolCount(course, tool) === false}
		<Empty.Root class="border border-dashed">
			<Empty.Header>
				<Empty.Media variant="icon"><SearchXIcon /></Empty.Media>
				<Empty.Title>Tidak ada {title.toLowerCase()} di kelas ini</Empty.Title>
			</Empty.Header>
			<Empty.Content><Button href="/learn/{course.slug}">Beranda kelas</Button></Empty.Content>
		</Empty.Root>
	{:else}
		{@render children(course)}
	{/if}
{/if}
