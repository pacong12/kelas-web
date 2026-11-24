<script lang="ts">
	import CircleCheckIcon from '@lucide/svelte/icons/circle-check';
	import CircleIcon from '@lucide/svelte/icons/circle';
	import CirclePlayIcon from '@lucide/svelte/icons/circle-play';
	import FileTextIcon from '@lucide/svelte/icons/file-text';
	import LockIcon from '@lucide/svelte/icons/lock';
	import { untrack } from 'svelte';
	import * as Accordion from '$lib/components/ui/accordion/index.js';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import * as Item from '$lib/components/ui/item/index.js';
	import LessonThumb from '$lib/components/learn/lesson-thumb.svelte';
	import { duration } from '$lib/format.js';
	import { lessonHref, lockedByTier, tierName } from '$lib/learn.js';
	import { cn } from '$lib/utils.js';
	import type { Course, CourseLesson } from '$lib/types.js';

	/** Modules & lessons with completion / lock state. `activeLessonId` highlights the open lesson. */
	let { course, activeLessonId, compact = false }: { course: Course; activeLessonId?: string; compact?: boolean } =
		$props();

	// All modules open by default; in the lesson sidebar only the one containing the open lesson
	// (initial value only: the user may open/close modules afterwards)
	let open = $state<string[]>(
		untrack(() =>
			compact && activeLessonId
				? course.modules.filter((m) => m.lessons.some((l) => l.id === activeLessonId)).map((m) => m.id)
				: course.modules.map((m) => m.id)
		)
	);

	const lockReason = (l: CourseLesson) =>
		lockedByTier(course, l) ? `Tersedia di paket ${tierName(l.minTier)}` : 'Selesaikan pelajaran sebelumnya dulu';
</script>

{#snippet row(lesson: CourseLesson, index: number)}
	{@const active = lesson.id === activeLessonId}
	{@const inProgress = !lesson.completed && lesson.lastPositionSec > 0}
	{#snippet content()}
		{#if !compact}
			<LessonThumb
				url={lesson.thumbnailUrl}
				media={lesson.thumbnail}
				type={lesson.type}
				durationSec={lesson.durationSec}
				locked={lesson.locked}
				completed={lesson.completed}
				progress={inProgress && lesson.durationSec ? lesson.lastPositionSec / lesson.durationSec : 0}
			/>
		{:else}
		<Item.Media class="text-muted-foreground">
			{#if lesson.locked}
				<LockIcon class="size-4" />
			{:else if lesson.completed}
				<CircleCheckIcon class="size-4 text-emerald-600 dark:text-emerald-400" />
			{:else if inProgress}
				<CirclePlayIcon class="text-foreground size-4" />
			{:else}
				<CircleIcon class="size-4" />
			{/if}
		</Item.Media>
		{/if}
		<Item.Content class="min-w-0">
			<Item.Title class={cn('line-clamp-2', lesson.locked && 'text-muted-foreground')}>
				<span class="text-muted-foreground tabular-nums">{index}.</span>
				{lesson.title}
			</Item.Title>
			<Item.Description class="flex flex-wrap items-center gap-x-2 text-xs">
				<span class="inline-flex items-center gap-1">
					{#if lesson.type === 'VIDEO'}<CirclePlayIcon class="size-3" /> Video{:else}<FileTextIcon class="size-3" /> Bacaan{/if}
				</span>
				{#if lesson.durationSec}<span>· {duration(lesson.durationSec)}</span>{/if}
				{#if lesson.locked}<span>· {lockReason(lesson)}</span>{/if}
			</Item.Description>
		</Item.Content>
		{#if !compact && lesson.locked && lockedByTier(course, lesson)}
			<Item.Actions><Badge variant="outline">{tierName(lesson.minTier)}</Badge></Item.Actions>
		{/if}
	{/snippet}

	{#if lesson.locked}
		<Item.Root size="sm" aria-disabled="true" class="cursor-not-allowed flex-nowrap opacity-80">{@render content()}</Item.Root>
	{:else}
		<Item.Root size="sm" class={cn('flex-nowrap hover:bg-muted/40', active && 'bg-muted/50')}>
			{#snippet child({ props })}
				<a href={lessonHref(course.slug, lesson.id)} aria-current={active ? 'page' : undefined} {...props}>
					{@render content()}
				</a>
			{/snippet}
		</Item.Root>
	{/if}
{/snippet}

<Accordion.Root type="multiple" bind:value={open}>
	{#each course.modules as mod, mi (mod.id)}
		{@const done = mod.lessons.filter((l) => l.completed).length}
		{@const offset = course.modules.slice(0, mi).reduce((n, m) => n + m.lessons.length, 0)}
		<Accordion.Item value={mod.id}>
			<Accordion.Trigger class="gap-3 hover:no-underline">
				<div class="flex min-w-0 flex-1 flex-col gap-0.5 text-left">
					<span class="flex flex-wrap items-center gap-2">
						<span class="font-medium">{mod.title}</span>
						{#if course.tier !== null && course.tier < mod.minTier}
							<Badge variant="outline">{tierName(mod.minTier)}</Badge>
						{/if}
					</span>
					<span class="text-muted-foreground text-xs font-normal">
						{done}/{mod.lessons.length} selesai{#if mod.summary && !compact}&nbsp;· {mod.summary}{/if}
					</span>
				</div>
			</Accordion.Trigger>
			<!-- Accordion.Content underlines every link by default; lesson rows are whole-row links -->
			<Accordion.Content class="[&_a]:no-underline">
				<Item.Group class="gap-1">
					{#each mod.lessons as lesson, li (lesson.id)}
						{@render row(lesson, offset + li + 1)}
					{/each}
				</Item.Group>
			</Accordion.Content>
		</Accordion.Item>
	{/each}
</Accordion.Root>
