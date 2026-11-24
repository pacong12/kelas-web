<script lang="ts">
	import BrandForm from '$lib/components/learn/brand-form.svelte';
	import LibraryPage from '$lib/components/learn/library-page.svelte';
</script>

<LibraryPage tool="brand" title="Brand kamu" description="Warna, font, caption, transisi, dan SFX andalanmu, jadi file gaya.md." single>
	{#snippet children(course)}
		{#key course.slug}<BrandForm slug={course.slug} />{/key}
	{/snippet}
</LibraryPage>
