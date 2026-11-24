<script lang="ts">
	import LibraryPage from '$lib/components/learn/library-page.svelte';
	import StyleSheets from '$lib/components/learn/style-sheets.svelte';
</script>

<LibraryPage tool="gaya" title="Gaya edit" description="Unduh file gaya ke folder proyek, lalu salin prompt revisinya. Tidak perlu membuka kelas.">
	{#snippet children(course)}<StyleSheets slug={course.slug} />{/snippet}
</LibraryPage>
