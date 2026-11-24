<script lang="ts">
	import ArrowLeftIcon from '@lucide/svelte/icons/arrow-left';
	import ChevronLeftIcon from '@lucide/svelte/icons/chevron-left';
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import CircleCheckIcon from '@lucide/svelte/icons/circle-check';
	import ExternalLinkIcon from '@lucide/svelte/icons/external-link';
	import LockIcon from '@lucide/svelte/icons/lock';
	import { toast } from 'svelte-sonner';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import { Checkbox } from '$lib/components/ui/checkbox/index.js';
	import * as Empty from '$lib/components/ui/empty/index.js';
	import * as Field from '$lib/components/ui/field/index.js';
	import * as Item from '$lib/components/ui/item/index.js';
	import { Separator } from '$lib/components/ui/separator/index.js';
	import { Skeleton } from '$lib/components/ui/skeleton/index.js';
	import { Spinner } from '$lib/components/ui/spinner/index.js';
	import * as Tabs from '$lib/components/ui/tabs/index.js';
	import CourseOutline from '$lib/components/learn/course-outline.svelte';
	import LessonBlocks from '$lib/components/learn/lesson-blocks.svelte';
	import PromptCard from '$lib/components/learn/prompt-card.svelte';
	import VideoPlayer from '$lib/components/learn/video-player.svelte';
	import ErrorAlert from '$lib/components/error-alert.svelte';
	import { api, ApiError } from '$lib/api.js';
	import { duration } from '$lib/format.js';
	import { flatLessons, lessonHref } from '$lib/learn.js';
	import { learning, reloadCourse } from '$lib/learning.svelte.js';
	import type { Course, CourseLesson, Lesson } from '$lib/types.js';

	const slug = $derived(page.params.slug!);
	const lessonId = $derived(page.params.lessonId!);

	let lesson = $state<Lesson | null>(null);
	let lessonError = $state<unknown>(null);
	/**
	 * The class, loaded by the [slug] layout. null while loading; undefined when the outline isn't
	 * available (e.g. a free preview without access).
	 */
	const course = $derived<Course | null | undefined>(
		learning.slug !== slug ? null : (learning.course ?? (learning.courseError ? undefined : null))
	);

	$effect(() => {
		const id = lessonId;
		lesson = null;
		lessonError = null;
		tab = 'ringkasan';
		api<Lesson>(`/lessons/${id}`).then(
			(l) => (lesson = l),
			(err) => (lessonError = err)
		);
	});


	/** Ringkasan (content + attachments) / Prompt / Checklist, shown as tabs when the lesson has the latter. */
	let tab = $state('ringkasan');
	const checklistDone = $derived(lesson ? lesson.checklist.filter((c) => c.done).length : 0);

	const lessons = $derived(course ? flatLessons(course) : []);
	const moduleIndex = $derived(course ? course.modules.findIndex((m) => m.lessons.some((l) => l.id === lessonId)) : -1);
	const moduleTitle = $derived(moduleIndex >= 0 ? course!.modules[moduleIndex].title : null);
	const index = $derived(lessons.findIndex((l) => l.id === lessonId));
	const prev = $derived(index > 0 ? lessons[index - 1] : null);
	const next = $derived(index >= 0 && index < lessons.length - 1 ? lessons[index + 1] : null);

	// ── progress ──
	function saveProgress(seconds: number) {
		const id = lessonId;
		// Fire-and-forget: a missed position save must never interrupt watching
		api(`/lessons/${id}/progress`, { method: 'PUT', body: { lastPositionSec: seconds } }).catch(() => {});
	}

	let saving = $state(false);
	async function setCompleted(completed: boolean, auto = false) {
		if (!lesson || lesson.completed === completed) return;
		saving = true;
		try {
			const res = await api<{ completed: boolean }>(`/lessons/${lesson.id}/progress`, {
				method: 'PUT',
				body: { completed }
			});
			lesson.completed = res.completed;
			await reloadCourse(); // the next lesson may unlock
			if (res.completed) {
				const n = next;
				toast.success(auto ? 'Video selesai, pelajaran ditandai selesai.' : 'Pelajaran selesai.', {
					action: n && !n.locked ? { label: 'Berikutnya', onClick: () => goto(lessonHref(slug, n.id)) } : undefined
				});
			}
		} catch (err) {
			toast.error(err instanceof Error ? err.message : 'Gagal menyimpan progres.');
		} finally {
			saving = false;
		}
	}

	async function toggleCheck(item: Lesson['checklist'][number]) {
		const before = item.done;
		item.done = !before;
		try {
			item.done = (await api<{ done: boolean }>(`/checklist/${item.id}/toggle`, { body: {} })).done;
		} catch (err) {
			item.done = before;
			toast.error(err instanceof Error ? err.message : 'Gagal menyimpan.');
		}
	}

	const locked = $derived(lessonError instanceof ApiError && lessonError.status === 403);
</script>

<svelte:head><title>{lesson?.title ?? 'Pelajaran'} · framix</title></svelte:head>

<div>
	<Button variant="ghost" size="sm" href="/learn/{slug}" class="-ml-2">
		<ArrowLeftIcon />
		<span class="line-clamp-1">{course?.title ?? 'Kembali ke kelas'}</span>
	</Button>
</div>

<div class="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
	<div class="flex min-w-0 flex-col gap-6">
		{#if locked}
			<Empty.Root class="border border-dashed">
				<Empty.Header>
					<Empty.Media variant="icon"><LockIcon /></Empty.Media>
					<Empty.Title>Pelajaran terkunci</Empty.Title>
					<Empty.Description>{(lessonError as ApiError).message}</Empty.Description>
				</Empty.Header>
				<Empty.Content><Button href="/learn/{slug}">Lihat materi kelas</Button></Empty.Content>
			</Empty.Root>
		{:else if lessonError}
			<ErrorAlert error={lessonError} />
		{:else if !lesson}
			<Skeleton class="aspect-video w-full rounded-xl" />
			<Skeleton class="h-8 w-2/3" />
			<Skeleton class="h-24 w-full" />
		{:else}
			{#if lesson.type === 'VIDEO' && lesson.video}
				{#key lesson.id}
					<VideoPlayer
						video={lesson.video}
						startAt={lesson.lastPositionSec}
						onprogress={saveProgress}
						onended={() => setCompleted(true, true)}
					/>
				{/key}
			{/if}

			<div class="flex flex-wrap items-start justify-between gap-4">
				<div class="flex min-w-0 flex-col gap-1">
					{#if moduleTitle}
						<p class="text-muted-foreground text-xs font-medium tracking-wide uppercase">
							Modul {moduleIndex + 1} · {moduleTitle}
						</p>
					{/if}
					<h1 class="text-2xl font-semibold tracking-tight">{lesson.title}</h1>
					<div class="text-muted-foreground flex flex-wrap items-center gap-2 text-sm">
						<span>{lesson.type === 'VIDEO' ? 'Video' : 'Bacaan'}</span>
						{#if lesson.durationSec}<span>· {duration(lesson.durationSec)}</span>{/if}
						{#if lesson.isPreview}<Badge variant="outline">Preview gratis</Badge>{/if}
					</div>
					{#if lesson.summary}<p class="text-muted-foreground">{lesson.summary}</p>{/if}
				</div>
				{#if lesson.completed}
					<Button variant="secondary" onclick={() => setCompleted(false)} disabled={saving} title="Klik untuk membatalkan">
						{#if saving}<Spinner />{:else}<CircleCheckIcon class="text-emerald-600 dark:text-emerald-400" />{/if}
						Selesai
					</Button>
				{:else}
					<Button onclick={() => setCompleted(true)} disabled={saving}>
						{#if saving}<Spinner />{:else}<CircleCheckIcon />{/if} Tandai selesai
					</Button>
				{/if}
			</div>

			{#snippet overview(l: Lesson)}
				{#if l.blocks.length}<LessonBlocks blocks={l.blocks} />{/if}
				{#if l.resources.length}
					<section class="flex flex-col gap-3">
						<h2 class="text-lg font-semibold">Lampiran</h2>
						<Item.Group class="gap-3">
							{#each l.resources as res (res.id)}
								<Item.Root variant="outline">
									<Item.Media variant="icon"><ExternalLinkIcon /></Item.Media>
									<Item.Content><Item.Title>{res.title}</Item.Title></Item.Content>
									<Item.Actions>
										<Button variant="outline" size="sm" href={res.url} target="_blank" rel="noopener noreferrer">Buka</Button>
									</Item.Actions>
								</Item.Root>
							{/each}
						</Item.Group>
					</section>
				{/if}
				{#if !l.blocks.length && !l.resources.length}
					<p class="text-muted-foreground text-sm">Tidak ada catatan tambahan untuk pelajaran ini.</p>
				{/if}
			{/snippet}

			{#if lesson.prompts.length || lesson.checklist.length}
				<Tabs.Root bind:value={tab}>
					<Tabs.List>
						<Tabs.Trigger value="ringkasan">Ringkasan</Tabs.Trigger>
						{#if lesson.prompts.length}
							<Tabs.Trigger value="prompt">Prompt <Badge variant="secondary">{lesson.prompts.length}</Badge></Tabs.Trigger>
						{/if}
						{#if lesson.checklist.length}
							<Tabs.Trigger value="checklist">
								Checklist <Badge variant="secondary">{checklistDone}/{lesson.checklist.length}</Badge>
							</Tabs.Trigger>
						{/if}
					</Tabs.List>
					<Tabs.Content value="ringkasan" class="flex flex-col gap-6 pt-4">{@render overview(lesson)}</Tabs.Content>
					<Tabs.Content value="prompt" class="grid gap-4 pt-4 xl:grid-cols-2">
						{#each lesson.prompts as prompt (prompt.id)}<PromptCard {prompt} />{/each}
					</Tabs.Content>
					<Tabs.Content value="checklist" class="pt-4">
						<Field.Group class="gap-3">
							{#each lesson.checklist as item (item.id)}
								<Field.Field orientation="horizontal">
									<Checkbox id="lc-{item.id}" checked={item.done} onCheckedChange={() => toggleCheck(item)} />
									<Field.Label for="lc-{item.id}" class={item.done ? 'text-muted-foreground line-through' : ''}>
										{item.label}
									</Field.Label>
								</Field.Field>
							{/each}
						</Field.Group>
					</Tabs.Content>
				</Tabs.Root>
			{:else}
				{@render overview(lesson)}
			{/if}
		{/if}

		{#if course}
			<Separator />
			<nav class="grid gap-3 sm:grid-cols-2" aria-label="Navigasi pelajaran">
				{#snippet step(l: CourseLesson, label: string, align: 'start' | 'end')}
					<Item.Root variant="outline" class={align === 'end' ? 'sm:col-start-2' : ''}>
						{#snippet child({ props })}
							{#if l.locked}
								<div {...props} aria-disabled="true" title="Selesaikan pelajaran ini dulu" class="{props.class} opacity-60">
									<Item.Content class={align === 'end' ? 'sm:text-right' : ''}>
										<Item.Description class="flex items-center gap-1 text-xs {align === 'end' ? 'sm:justify-end' : ''}">
											<LockIcon class="size-3" />
											{label}
										</Item.Description>
										<Item.Title class="line-clamp-2">{l.title}</Item.Title>
									</Item.Content>
								</div>
							{:else}
								<a {...props} href={lessonHref(slug, l.id)}>
									{#if align === 'start'}<Item.Media><ChevronLeftIcon class="size-4" /></Item.Media>{/if}
									<Item.Content class={align === 'end' ? 'sm:text-right' : ''}>
										<Item.Description class="text-xs {align === 'end' ? 'sm:text-right' : ''}">{label}</Item.Description>
										<Item.Title class="line-clamp-2 {align === 'end' ? 'sm:ml-auto' : ''}">{l.title}</Item.Title>
									</Item.Content>
									{#if align === 'end'}<Item.Media><ChevronRightIcon class="size-4" /></Item.Media>{/if}
								</a>
							{/if}
						{/snippet}
					</Item.Root>
				{/snippet}
				{#if prev}{@render step(prev, 'Sebelumnya', 'start')}{/if}
				{#if next}{@render step(next, 'Berikutnya', 'end')}{/if}
			</nav>
		{/if}
	</div>

	<aside class="lg:sticky lg:top-20 lg:self-start">
		{#if course === null}
			<Skeleton class="h-80 w-full rounded-xl" />
		{:else if course}
			<Card.Root class="gap-2 py-4">
				<Card.Header class="px-4">
					<Card.Title class="text-base">Materi kelas</Card.Title>
				</Card.Header>
				<Card.Content class="max-h-[70vh] overflow-y-auto px-2">
					{#key lessonId}<CourseOutline {course} activeLessonId={lessonId} compact />{/key}
				</Card.Content>
			</Card.Root>
		{/if}
	</aside>
</div>
