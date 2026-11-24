<script lang="ts">
	import ArrowLeftIcon from '@lucide/svelte/icons/arrow-left';
	import LockIcon from '@lucide/svelte/icons/lock';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Empty from '$lib/components/ui/empty/index.js';
	import { Progress } from '$lib/components/ui/progress/index.js';
	import { Skeleton } from '$lib/components/ui/skeleton/index.js';
	import ClassNav from '$lib/components/learn/class-nav.svelte';
	import ContinueCard from '$lib/components/learn/continue-card.svelte';
	import CourseCover from '$lib/components/learn/course-cover.svelte';
	import LearningTools from '$lib/components/learn/learning-tools.svelte';
	import ModuleProgress from '$lib/components/learn/module-progress.svelte';
	import ErrorAlert from '$lib/components/error-alert.svelte';
	import { ApiError } from '$lib/api.js';
	import { duration } from '$lib/format.js';
	import { flatLessons, lockedByTier, nextLesson, tierName, TOOLS, toolHref } from '$lib/learn.js';
	import { learning } from '$lib/learning.svelte.js';

	/** Beranda kelas: where to continue, progress per module, and shortcuts to the class tools. */
	const course = $derived(learning.course);
	const error = $derived(learning.courseError);

	// Old links (?tab=prompt, …) moved to their own pages
	$effect(() => {
		const tab = page.url.searchParams.get('tab');
		const tool = TOOLS.find((t) => t.key === tab);
		if (tool) goto(tool.key === 'brand' ? '/library/brand' : toolHref(page.params.slug!, tool.key), { replace: true });
	});

	const lessons = $derived(course ? flatLessons(course) : []);
	const next = $derived(course ? nextLesson(course) : null);
	const available = $derived(course ? lessons.filter((l) => !lockedByTier(course!, l)) : []);
	const completed = $derived(available.filter((l) => l.completed).length);
	const percent = $derived(available.length ? Math.round((completed / available.length) * 100) : 0);
	const totalDuration = $derived(available.reduce((t, l) => t + (l.durationSec ?? 0), 0));
	const tierLocked = $derived(course ? lessons.length - available.length : 0);
	const notEnrolled = $derived(error instanceof ApiError && (error.status === 403 || error.status === 404));
</script>

<svelte:head><title>{course?.title ?? 'Kelas'} · framix</title></svelte:head>

<div>
	<Button variant="ghost" size="sm" href="/learn" class="-ml-2"><ArrowLeftIcon /> Kelas saya</Button>
</div>

{#if notEnrolled}
	<Empty.Root class="border border-dashed">
		<Empty.Header>
			<Empty.Media variant="icon"><LockIcon /></Empty.Media>
			<Empty.Title>{(error as ApiError).status === 404 ? 'Kelas tidak ditemukan' : 'Kamu belum punya akses ke kelas ini'}</Empty.Title>
			<Empty.Description>{(error as ApiError).message}</Empty.Description>
		</Empty.Header>
		<Empty.Content><Button href="/">Lihat katalog</Button></Empty.Content>
	</Empty.Root>
{:else if error}
	<ErrorAlert {error} />
{:else if !course}
	<div class="flex flex-col gap-6 md:flex-row">
		<Skeleton class="aspect-video w-full rounded-xl md:w-72" />
		<div class="flex flex-1 flex-col gap-3"><Skeleton class="h-8 w-2/3" /><Skeleton class="h-4 w-full" /><Skeleton class="h-10 w-48" /></div>
	</div>
{:else}
	<section class="flex flex-col gap-6 md:flex-row md:items-start">
		<div class="w-full shrink-0 overflow-hidden rounded-xl border md:w-72">
			<CourseCover title={course.title} coverUrl={course.coverUrl} />
		</div>
		<div class="flex flex-1 flex-col gap-4">
			<div class="flex flex-col gap-2">
				<div class="flex flex-wrap items-center gap-2">
					{#if course.tier !== null}<Badge variant="secondary">Paket {tierName(course.tier)}</Badge>{/if}
					<span class="text-muted-foreground text-sm">
						{available.length} pelajaran{#if totalDuration}&nbsp;· {duration(totalDuration)}{/if}
					</span>
				</div>
				<h1 class="text-2xl font-semibold tracking-tight md:text-3xl">{course.title}</h1>
				{#if course.description}<p class="text-muted-foreground">{course.description}</p>{/if}
			</div>
			<div class="flex max-w-md flex-col gap-2">
				<div class="flex justify-between text-sm">
					<span class="text-muted-foreground">{completed}/{available.length} selesai</span>
					<span class="font-medium">{percent}%</span>
				</div>
				<Progress value={percent} aria-label="Progres kelas" />
			</div>
			{#if tierLocked > 0}
				<p class="text-muted-foreground text-sm">{tierLocked} pelajaran lain tersedia di paket yang lebih tinggi.</p>
			{/if}
		</div>
	</section>

	<ClassNav {course} />

	{#if next}<ContinueCard {course} lesson={next} showCover={false} />{/if}

	<section class="flex flex-col gap-4">
		<div class="flex items-end justify-between gap-4">
			<h2 class="text-lg font-semibold tracking-tight">Progres modul</h2>
			<Button variant="link" class="h-auto p-0" href={toolHref(course.slug, 'materi')}>Lihat semua materi</Button>
		</div>
		<ModuleProgress {course} />
	</section>

	<section class="flex flex-col gap-4">
		<h2 class="text-lg font-semibold tracking-tight">Alat belajar</h2>
		<LearningTools {course} />
	</section>
{/if}
