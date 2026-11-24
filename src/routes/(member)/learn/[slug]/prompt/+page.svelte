<script lang="ts">
	import CoursePage from '$lib/components/learn/course-page.svelte';
	import PromptLibrary from '$lib/components/learn/prompt-library.svelte';
	import { lessonTitles } from '$lib/learn.js';
</script>

<CoursePage title="Prompt" description="Ganti bagian yang ditandai biru, lalu tempel ke AI." tool="prompt">
	{#snippet children(course)}<PromptLibrary slug={course.slug} lessonTitles={lessonTitles(course)} />{/snippet}
</CoursePage>
