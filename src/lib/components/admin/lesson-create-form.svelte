<script lang="ts">
	import * as Field from '$lib/components/ui/field/index.js';
	import { Input } from '$lib/components/ui/input/index.js';
	import * as RadioGroup from '$lib/components/ui/radio-group/index.js';
	import ErrorAlert from '$lib/components/error-alert.svelte';
	import { api } from '$lib/api.js';
	import { slugError, slugify } from '$lib/admin/slug.js';
	import type { AdminLesson } from '$lib/admin/types.js';

	/** New lesson in a module: title, slug and type; the rest is filled in on the lesson page. Starts as draft. */
	let {
		moduleId,
		formId,
		onsaved,
		saving = $bindable(false)
	}: { moduleId: string; formId: string; onsaved: (l: AdminLesson) => void; saving?: boolean } = $props();

	let title = $state('');
	let slug = $state('');
	let slugTouched = $state(false);
	let type = $state<'VIDEO' | 'TEXT'>('VIDEO');
	$effect(() => {
		if (!slugTouched) slug = slugify(title);
	});

	let submitted = $state(false);
	const titleInvalid = $derived(submitted && !title.trim() ? 'Wajib diisi.' : null);
	const slugInvalid = $derived(submitted ? slugError(slug) : null);

	let error = $state<unknown>(null);
	async function submit(e: SubmitEvent) {
		e.preventDefault();
		submitted = true;
		if (titleInvalid || slugInvalid) return;
		saving = true;
		error = null;
		try {
			onsaved(await api<AdminLesson>(`/admin/modules/${moduleId}/lessons`, { body: { title: title.trim(), slug, type, isPublished: false } }));
		} catch (err) {
			error = err;
		} finally {
			saving = false;
		}
	}
</script>

<form id={formId} novalidate onsubmit={submit}>
	<Field.Group>
		<ErrorAlert {error} />
		<Field.Field data-invalid={!!titleInvalid || undefined}>
			<Field.Label for="{formId}-title">Judul pelajaran</Field.Label>
			<Input id="{formId}-title" bind:value={title} maxlength={200} aria-invalid={!!titleInvalid || undefined} />
			{#if titleInvalid}<Field.Error>{titleInvalid}</Field.Error>{/if}
		</Field.Field>
		<Field.Field data-invalid={!!slugInvalid || undefined}>
			<Field.Label for="{formId}-slug">Slug</Field.Label>
			<Input id="{formId}-slug" bind:value={slug} oninput={() => (slugTouched = true)} maxlength={80} aria-invalid={!!slugInvalid || undefined} />
			{#if slugInvalid}<Field.Error>{slugInvalid}</Field.Error>{/if}
		</Field.Field>
		<Field.Set>
			<Field.Legend variant="label">Jenis</Field.Legend>
			<RadioGroup.Root bind:value={type} class="grid grid-cols-2 gap-2">
				{#each [['VIDEO', 'Video'], ['TEXT', 'Bacaan']] as [v, label] (v)}
					<Field.Label for="{formId}-type-{v}">
						<Field.Field orientation="horizontal">
							<RadioGroup.Item value={v} id="{formId}-type-{v}" aria-label={label} />
							<Field.Content><Field.Title>{label}</Field.Title></Field.Content>
						</Field.Field>
					</Field.Label>
				{/each}
			</RadioGroup.Root>
		</Field.Set>
	</Field.Group>
</form>
