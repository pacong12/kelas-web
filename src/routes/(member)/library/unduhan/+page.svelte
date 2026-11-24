<script lang="ts">
	import DownloadList from '$lib/components/learn/download-list.svelte';
	import LibraryPage from '$lib/components/learn/library-page.svelte';
</script>

<LibraryPage tool="unduhan" title="Unduhan" description="Semua file pendukung dari kelasmu. Simpan di folder kerja.">
	{#snippet children(course)}<DownloadList slug={course.slug} />{/snippet}
</LibraryPage>
