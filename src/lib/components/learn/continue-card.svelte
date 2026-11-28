<script lang="ts">
	import PlayIcon from '@lucide/svelte/icons/play';
	import RotateCcwIcon from '@lucide/svelte/icons/rotate-ccw';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import Aura from '$lib/components/aura.svelte';
	import CourseCover from '$lib/components/learn/course-cover.svelte';
	import { clock, duration } from '$lib/format.js';
	import { lessonHref } from '$lib/learn.js';
	import type { Course, CourseLesson } from '$lib/types.js';

	/** The lesson to pick up next, with where it sits in the class. `showCourse` adds the class title (Kelas saya). */
	let {
		course,
		lesson,
		showCourse = false,
		showCover = true
	}: { course: Course; lesson: CourseLesson; showCourse?: boolean; showCover?: boolean } = $props();

	const moduleIndex = $derived(course.modules.findIndex((m) => m.lessons.some((l) => l.id === lesson.id)));
	const mod = $derived(course.modules[moduleIndex]);
	const allDone = $derived(course.modules.every((m) => m.lessons.every((l) => l.locked || l.completed)));
	const resumeAt = $derived(!lesson.completed && lesson.lastPositionSec > 0 ? lesson.lastPositionSec : 0);
</script>

<Card.Root class="group/cont relative isolate overflow-hidden py-0 md:flex-row md:gap-0">
	<Aura strength={0.35} />
	<!-- The lesson's own thumbnail when it has one, else the class cover (where wanted) -->
	{#if lesson.thumbnailUrl || showCover}
		<a
			href={lessonHref(course.slug, lesson.id)}
			class="relative aspect-video shrink-0 overflow-hidden md:aspect-auto md:w-80"
			aria-label={lesson.title}
		>
			<CourseCover
				title={course.title}
				coverUrl={lesson.thumbnailUrl ?? course.coverUrl}
				fill
				class="*:transition-transform *:duration-700 *:ease-[cubic-bezier(.22,1,.36,1)] group-hover/cont:*:scale-[1.05]"
			/>
			<!-- Play button fades in over the thumbnail on hover -->
			<span
				class="bg-background/80 text-foreground absolute top-1/2 left-1/2 grid size-14 -translate-1/2 scale-75 place-items-center rounded-full opacity-0 backdrop-blur transition-[opacity,scale] duration-300 group-hover/cont:scale-100 group-hover/cont:opacity-100"
				aria-hidden="true"
			>
				<PlayIcon class="ml-0.5 size-5" />
			</span>
		</a>
	{/if}
	<div class="flex flex-1 flex-col gap-4 py-6">
		<Card.Header>
			<Card.Description class="flex flex-wrap items-center gap-x-2 text-xs font-medium tracking-wide uppercase">
				{allDone ? 'Tonton ulang' : resumeAt ? 'Lanjutkan belajar' : 'Pelajaran berikutnya'}
				{#if mod}<span aria-hidden="true">·</span> Modul {moduleIndex + 1}: {mod.title}{/if}
			</Card.Description>
			<Card.Title class="text-xl leading-snug">{lesson.title}</Card.Title>
			{#if showCourse}<p class="text-muted-foreground text-sm">{course.title}</p>{/if}
		</Card.Header>
		<Card.Content class="flex flex-col gap-3">
			{#if lesson.summary}<p class="text-muted-foreground line-clamp-3 text-sm">{lesson.summary}</p>{/if}
			<div class="flex flex-wrap gap-2">
				<Badge variant="secondary">{lesson.type === 'VIDEO' ? 'Video' : 'Bacaan'}</Badge>
				{#if lesson.durationSec}<Badge variant="secondary">{duration(lesson.durationSec)}</Badge>{/if}
				{#if resumeAt}<Badge variant="outline">Terakhir di {clock(resumeAt)}</Badge>{/if}
			</div>
		</Card.Content>
		<Card.Footer class="mt-auto">
			<Button href={lessonHref(course.slug, lesson.id)}>
				{#if allDone}<RotateCcwIcon /> Buka lagi{:else}<PlayIcon /> {resumeAt ? 'Lanjutkan' : 'Mulai'}{/if}
			</Button>
		</Card.Footer>
	</div>
</Card.Root>
