<script lang="ts">
	import CoursePage from '$lib/components/learn/course-page.svelte';
	import Glossary from '$lib/components/learn/glossary.svelte';
</script>

<CoursePage title="Kamus editing" tool="kamus">
	{#snippet children(course)}<Glossary slug={course.slug} />{/snippet}
</CoursePage>
