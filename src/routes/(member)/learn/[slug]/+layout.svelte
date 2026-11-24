<script lang="ts">
	import { page } from '$app/state';
	import { closeCourse, openCourse } from '$lib/learning.svelte.js';
	import type { LayoutProps } from './$types';

	/** Loads the class once for all its pages (Beranda kelas, tools, lessons) and its sidebar menu. */
	let { children }: LayoutProps = $props();

	$effect(() => {
		openCourse(page.params.slug!);
	});
	$effect(() => closeCourse);
</script>

{@render children()}
