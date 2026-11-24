<script lang="ts">
	import CourseChecklist from '$lib/components/learn/course-checklist.svelte';
	import CoursePage from '$lib/components/learn/course-page.svelte';
	import { lessonTitles } from '$lib/learn.js';
</script>

<CoursePage title="Checklist" description="Langkah praktik yang sudah kamu kerjakan." tool="checklist">
	{#snippet children(course)}<CourseChecklist slug={course.slug} lessonTitles={lessonTitles(course)} />{/snippet}
</CoursePage>
