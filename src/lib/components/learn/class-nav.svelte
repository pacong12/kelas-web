<script lang="ts">
	import { page } from '$app/state';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import { courseTools, toolHref } from '$lib/learn.js';
	import { cn } from '$lib/utils.js';
	import type { Course } from '$lib/types.js';

	/** The class's own menu (Beranda kelas, Materi, Prompt, …), shown on the class pages. */
	let { course }: { course: Course } = $props();

	const links = $derived([
		{ href: `/learn/${course.slug}`, title: 'Beranda kelas', count: null as number | null },
		...courseTools(course).map((t) => ({
			href: toolHref(course.slug, t.key),
			title: t.title,
			count: t.key === 'materi' ? null : t.count
		}))
	]);
</script>

<nav aria-label="Menu kelas" class="-mx-4 overflow-x-auto px-4 md:mx-0 md:px-0">
	<div class="bg-muted inline-flex gap-1 rounded-lg p-1">
		{#each links as l (l.href)}
			{@const active = page.url.pathname === l.href}
			<Button
				href={l.href}
				size="sm"
				variant="ghost"
				aria-current={active ? 'page' : undefined}
				class={cn('shrink-0', active && 'bg-background hover:bg-background shadow-sm')}
			>
				{l.title}
				{#if l.count}<Badge variant="secondary" class="px-1.5">{l.count}</Badge>{/if}
			</Button>
		{/each}
	</div>
</nav>
