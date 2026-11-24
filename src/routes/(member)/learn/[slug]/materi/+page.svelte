<script lang="ts">
	import CourseOutline from '$lib/components/learn/course-outline.svelte';
	import CoursePage from '$lib/components/learn/course-page.svelte';
</script>

<CoursePage title="Materi" description="Semua modul dan pelajaran kelas ini.">
	{#snippet children(course)}<CourseOutline {course} />{/snippet}
</CoursePage>
