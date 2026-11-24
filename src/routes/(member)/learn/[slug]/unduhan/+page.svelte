<script lang="ts">
	import CoursePage from '$lib/components/learn/course-page.svelte';
	import DownloadList from '$lib/components/learn/download-list.svelte';
</script>

<CoursePage title="Unduhan" description="File pendukung kelas. Simpan di folder kerja." tool="unduhan">
	{#snippet children(course)}<DownloadList slug={course.slug} />{/snippet}
</CoursePage>
