<script lang="ts">
	import ArrowLeftIcon from '@lucide/svelte/icons/arrow-left';
	import LockIcon from '@lucide/svelte/icons/lock';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Empty from '$lib/components/ui/empty/index.js';
	import { Progress } from '$lib/components/ui/progress/index.js';
	import { Skeleton } from '$lib/components/ui/skeleton/index.js';
	import ClassNav from '$lib/components/learn/class-nav.svelte';
	import ContinueCard from '$lib/components/learn/continue-card.svelte';
	import LearningTools from '$lib/components/learn/learning-tools.svelte';
	import CourseBoard from '$lib/components/learn/course-board.svelte';
	import ErrorAlert from '$lib/components/error-alert.svelte';
	import { ApiError } from '$lib/api.js';
	import { duration } from '$lib/format.js';
	import { flatLessons, lockedByTier, nextLesson, tierName, toolCount, TOOLS, toolHref } from '$lib/learn.js';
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
	// Info chips under the title
	const chips = $derived.by(() => {
		if (!course) return [];
		const videos = available.filter((l) => l.type === 'VIDEO').length;
		const reads = available.length - videos;
		const out = [`${videos} video`];
		if (reads) out.push(`${reads} bacaan`);
		if (totalDuration) out.push(`±${Math.max(1, Math.round(totalDuration / 60))} mnt materi`);
		for (const [key, label] of [['prompt', 'prompt'], ['unduhan', 'file unduhan'], ['checklist', 'checklist']] as const) {
			const n = toolCount(course, key);
			if (typeof n === 'number' && n > 0) out.push(`${n} ${label}`);
		}
		return out;
	});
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
	<div class="flex flex-col gap-6 md:flex-row">
		<Skeleton class="aspect-video w-full rounded-xl md:w-72" />
		<div class="flex flex-1 flex-col gap-3"><Skeleton class="h-8 w-2/3" /><Skeleton class="h-4 w-full" /><Skeleton class="h-10 w-48" /></div>
	</div>
{:else}
	<!-- Class header -->
	<section class="flex flex-col gap-5">
		<p class="text-hot head font-mono text-xs tracking-[0.2em] uppercase">
			Kelas{#if course.tier !== null}&nbsp;· Paket {tierName(course.tier)}{/if}
		</p>
		<h1 class="head display text-[clamp(2.25rem,5vw,3.75rem)]" style="--d:60ms">{course.title}</h1>
		{#if course.description}<p class="head text-muted-foreground max-w-2xl text-lg" style="--d:120ms">{course.description}</p>{/if}
		<ul class="head flex flex-wrap gap-2" style="--d:180ms">
			{#each chips as chip (chip)}
				<li class="bg-muted text-muted-foreground rounded-full px-3 py-1 font-mono text-xs">{chip}</li>
			{/each}
		</ul>
		<div class="head border-border mt-1 flex items-center gap-4 rounded-2xl border px-5 py-4" style="--d:240ms">
			<Progress value={percent} aria-label="Progres kelas" class="h-2 flex-1" />
			<span class="shrink-0 font-mono text-sm tabular-nums">
				<span class="font-medium">{completed}/{available.length}</span> selesai · {percent}%
			</span>
		</div>
		{#if percent === 100}
			<p class="head text-sm font-medium text-emerald-600 dark:text-emerald-400">Semua pelajaran selesai. Mantap!</p>
		{:else if tierLocked > 0}
			<p class="text-muted-foreground text-sm">{tierLocked} pelajaran lain tersedia di paket yang lebih tinggi.</p>
		{/if}
	</section>

	<ClassNav {course} />

	{#if next}<ContinueCard {course} lesson={next} showCover={false} />{/if}

	<section class="mt-6 flex flex-col gap-8">
		<CourseBoard {course} />
	</section>

	<section class="border-border mt-10 flex flex-col gap-5 border-t pt-12">
		<div>
			<p class="text-hot font-mono text-xs tracking-[0.18em] uppercase">Pendukung</p>
			<h2 class="mt-1.5 text-2xl font-semibold tracking-[-0.03em] md:text-3xl">Alat belajar</h2>
		</div>
		<LearningTools {course} />
	</section>
{/if}

<style>
	.head {
		animation: head-in 650ms cubic-bezier(0.22, 1, 0.36, 1) var(--d, 0ms) both;
	}
	@keyframes head-in {
		from {
			opacity: 0;
			transform: translateY(12px);
		}
	}
</style>
