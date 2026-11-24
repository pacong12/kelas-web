<script lang="ts">
	import CoursePage from '$lib/components/learn/course-page.svelte';
	import StyleSheets from '$lib/components/learn/style-sheets.svelte';
</script>

<CoursePage title="Gaya edit" description="Unduh file gayanya ke folder proyek, lalu salin prompt revisinya." tool="gaya">
	{#snippet children(course)}<StyleSheets slug={course.slug} />{/snippet}
</CoursePage>
