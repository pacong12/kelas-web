<script lang="ts">
	import GraduationCapIcon from '@lucide/svelte/icons/graduation-cap';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import * as Empty from '$lib/components/ui/empty/index.js';
	import { Progress } from '$lib/components/ui/progress/index.js';
	import { Skeleton } from '$lib/components/ui/skeleton/index.js';
	import ContinueCard from '$lib/components/learn/continue-card.svelte';
	import LockedCourses from '$lib/components/learn/locked-courses.svelte';
	import CourseCover from '$lib/components/learn/course-cover.svelte';
	import ErrorAlert from '$lib/components/error-alert.svelte';
	import PageHeader from '$lib/components/page-header.svelte';
	import { api } from '$lib/api.js';
	import { auth } from '$lib/auth.svelte.js';
	import { nextLesson } from '$lib/learn.js';
	import type { Course, CourseLesson, MyCourse } from '$lib/types.js';

	const courses = api<MyCourse[]>('/courses');

	/** The class to pick up: one in progress, else one not finished yet. */
	const pick = (list: MyCourse[]) =>
		list.find((c) => c.completedCount > 0 && c.completedCount < c.lessonCount) ??
		list.find((c) => c.completedCount < c.lessonCount);

	let resume = $state<{ course: Course; lesson: CourseLesson } | null>(null);
	courses
		.then(async (list) => {
			const c = pick(list);
			if (!c) return;
			const course = await api<Course>(`/courses/${c.slug}`);
			const lesson = nextLesson(course);
			if (lesson) resume = { course, lesson };
		})
		.catch(() => {}); // the list below shows the error; the shortcut is optional

	const firstName = $derived(auth.user?.name.trim().split(/\s+/)[0] ?? '');
</script>

<PageHeader
	title={firstName ? `Halo, ${firstName}` : 'Kelas saya'}
	description="Lanjutkan dari pelajaran terakhir yang kamu buka."
	documentTitle="Kelas saya"
/>

{#if resume}
	<ContinueCard course={resume.course} lesson={resume.lesson} showCourse />
{/if}

{#await courses}
	<div class="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
		{#each [1, 2, 3] as i (i)}<Skeleton class="h-80 rounded-xl" />{/each}
	</div>
{:then list}
	{#if list.length === 0}
		<Empty.Root class="border border-dashed">
			<Empty.Header>
				<Empty.Media variant="icon"><GraduationCapIcon /></Empty.Media>
				<Empty.Title>Belum ada kelas</Empty.Title>
				<Empty.Description>Kelas yang kamu beli akan muncul di sini.</Empty.Description>
			</Empty.Header>
			<Empty.Content><Button href="/courses">Lihat katalog</Button></Empty.Content>
		</Empty.Root>
	{:else}
		<h2 class="text-xl font-semibold tracking-[-0.03em]">Kelas saya</h2>
		<div class="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
			{#each list as course (course.id)}
				{@const started = course.completedCount > 0}
				{@const finished = course.lessonCount > 0 && course.completedCount === course.lessonCount}
				<Card.Root class="group/course overflow-hidden pt-0 hover:-translate-y-1">
					<a href="/learn/{course.slug}" tabindex="-1" aria-hidden="true">
						<CourseCover
							title={course.title}
							coverUrl={course.coverUrl}
							class="*:transition-transform *:duration-700 *:ease-[cubic-bezier(.22,1,.36,1)] group-hover/course:*:scale-[1.04]"
						/>
					</a>
					<Card.Header>
						<Card.Title class="line-clamp-2 leading-snug">
							<a href="/learn/{course.slug}" class="hover:underline">{course.title}</a>
						</Card.Title>
						{#if course.description}
							<Card.Description class="line-clamp-2">{course.description}</Card.Description>
						{/if}
					</Card.Header>
					<Card.Content class="mt-auto flex flex-col gap-2">
						<div class="flex items-center justify-between text-sm">
							<span class="text-muted-foreground">{course.completedCount}/{course.lessonCount} pelajaran</span>
							{#if finished}<Badge>Selesai</Badge>{:else}<span class="font-medium">{course.progressPercent}%</span>{/if}
						</div>
						<Progress value={course.progressPercent} aria-label="Progres {course.title}" />
					</Card.Content>
					<Card.Footer>
						<Button href="/learn/{course.slug}" class="w-full" variant={started ? 'default' : 'outline'}>
							{finished ? 'Lihat materi' : started ? 'Lanjutkan' : 'Mulai belajar'}
						</Button>
					</Card.Footer>
				</Card.Root>
			{/each}
		</div>
	{/if}
	{#if auth.user?.role !== 'SUPERADMIN'}<LockedCourses ownedSlugs={list.map((c) => c.slug)} />{/if}
{:catch err}
	<ErrorAlert error={err} />
{/await}
