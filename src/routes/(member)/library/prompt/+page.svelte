<script lang="ts">
	import LibraryPage from '$lib/components/learn/library-page.svelte';
	import PromptLibrary from '$lib/components/learn/prompt-library.svelte';
	import { lessonTitles } from '$lib/learn.js';
</script>

<LibraryPage tool="prompt" title="Prompt" description="Semua prompt dari kelasmu. Ganti bagian yang ditandai biru, lalu tempel ke AI.">
	{#snippet children(course)}<PromptLibrary slug={course.slug} lessonTitles={lessonTitles(course)} />{/snippet}
</LibraryPage>
