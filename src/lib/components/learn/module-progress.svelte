<script lang="ts">
	import LockIcon from '@lucide/svelte/icons/lock';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import { Progress } from '$lib/components/ui/progress/index.js';
	import { duration } from '$lib/format.js';
	import { lessonHref, lockedByTier, tierName } from '$lib/learn.js';
	import type { Course } from '$lib/types.js';

	/** One card per module: lessons done, length, and a link to where to continue inside it. */
	let { course }: { course: Course } = $props();

	const modules = $derived(
		course.modules.map((m, i) => {
			const open = m.lessons.filter((l) => !lockedByTier(course, l));
			const done = open.filter((l) => l.completed).length;
			const target = open.find((l) => !l.locked && !l.completed) ?? open.find((l) => !l.locked);
			return {
				...m,
				number: i + 1,
				total: open.length,
				done,
				seconds: open.reduce((t, l) => t + (l.durationSec ?? 0), 0),
				percent: open.length ? Math.round((done / open.length) * 100) : 0,
				href: target ? lessonHref(course.slug, target.id) : null,
				// Whole module above the member's plan
				planLocked: open.length === 0 && m.lessons.length > 0
			};
		})
	);
</script>

<div class="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
	{#each modules as m (m.id)}
		{#snippet body()}
			<Card.Header>
				<span class="text-muted-foreground text-3xl font-semibold tabular-nums">{m.number}</span>
				<Card.Title class="line-clamp-2 leading-snug">{m.title}</Card.Title>
				{#if m.planLocked}
					<Card.Action><LockIcon class="text-muted-foreground size-4" /></Card.Action>
				{/if}
			</Card.Header>
			<Card.Content class="mt-auto flex flex-col gap-2">
				{#if m.planLocked}
					<Badge variant="outline">Paket {tierName(Math.max(m.minTier, ...m.lessons.map((l) => l.minTier)))}</Badge>
				{:else}
					<p class="text-muted-foreground text-xs tabular-nums">
						{m.done}/{m.total} selesai{#if m.seconds}&nbsp;· {duration(m.seconds)}{/if}
					</p>
					<Progress value={m.percent} aria-label="Progres modul {m.title}" />
				{/if}
			</Card.Content>
		{/snippet}
		{#if m.href}
			<a href={m.href} class="group rounded-xl focus-visible:outline-none">
				<Card.Root
					size="sm"
					class="group-hover:bg-muted/50 group-focus-visible:ring-ring/50 h-full transition-colors group-focus-visible:ring-3"
				>
					{@render body()}
				</Card.Root>
			</a>
		{:else}
			<Card.Root size="sm" class="h-full opacity-70">{@render body()}</Card.Root>
		{/if}
	{/each}
</div>
