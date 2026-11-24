<script lang="ts">
	import ListChecksIcon from '@lucide/svelte/icons/list-checks';
	import { toast } from 'svelte-sonner';
	import * as Card from '$lib/components/ui/card/index.js';
	import { Checkbox } from '$lib/components/ui/checkbox/index.js';
	import * as Empty from '$lib/components/ui/empty/index.js';
	import * as Field from '$lib/components/ui/field/index.js';
	import { Progress } from '$lib/components/ui/progress/index.js';
	import { Skeleton } from '$lib/components/ui/skeleton/index.js';
	import ErrorAlert from '$lib/components/error-alert.svelte';
	import { api } from '$lib/api.js';
	import { lessonHref } from '$lib/learn.js';
	import type { ChecklistItem } from '$lib/types.js';

	/** Class checklist. Items can be ticked here or from the lesson they belong to. */
	let { slug, lessonTitles = {} }: { slug: string; lessonTitles?: Record<string, string> } = $props();

	let items = $state<ChecklistItem[] | null>(null);
	let error = $state<unknown>(null);

	$effect(() => {
		const s = slug;
		items = null;
		error = null;
		api<ChecklistItem[]>(`/courses/${s}/checklist`).then(
			(list) => (items = list),
			(err) => (error = err)
		);
	});

	async function toggle(item: ChecklistItem) {
		const before = item.done;
		item.done = !before; // optimistic
		try {
			item.done = (await api<{ done: boolean }>(`/checklist/${item.id}/toggle`, { body: {} })).done;
		} catch (err) {
			item.done = before;
			toast.error(err instanceof Error ? err.message : 'Gagal menyimpan.');
		}
	}

	const doneCount = $derived(items?.filter((i) => i.done).length ?? 0);
</script>

{#if error}
	<ErrorAlert {error} />
{:else if !items}
	<Skeleton class="h-40 w-full" />
{:else if items.length === 0}
	<Empty.Root class="border border-dashed">
		<Empty.Header>
			<Empty.Media variant="icon"><ListChecksIcon /></Empty.Media>
			<Empty.Title>Belum ada checklist</Empty.Title>
		</Empty.Header>
	</Empty.Root>
{:else}
	<Card.Root>
		<Card.Header>
			<Card.Title>{doneCount}/{items.length} selesai</Card.Title>
			<Progress value={(doneCount / items.length) * 100} aria-label="Progres checklist" />
		</Card.Header>
		<Card.Content>
			<Field.Group class="gap-4">
				{#each items as item (item.id)}
					<Field.Field orientation="horizontal">
						<Checkbox id="check-{item.id}" checked={item.done} onCheckedChange={() => toggle(item)} />
						<Field.Content>
							<Field.Label for="check-{item.id}" class={item.done ? 'text-muted-foreground line-through' : ''}>
								{item.label}
							</Field.Label>
							{#if item.lessonId && lessonTitles[item.lessonId]}
								<Field.Description>
									<a class="hover:underline" href={lessonHref(slug, item.lessonId)}>Pelajaran: {lessonTitles[item.lessonId]}</a>
								</Field.Description>
							{/if}
						</Field.Content>
					</Field.Field>
				{/each}
			</Field.Group>
		</Card.Content>
	</Card.Root>
{/if}
