<script lang="ts">
	import { untrack } from 'svelte';
	import { Checkbox } from '$lib/components/ui/checkbox/index.js';
	import TierSelect from '$lib/components/admin/tier-select.svelte';
	import * as Field from '$lib/components/ui/field/index.js';
	import { Input } from '$lib/components/ui/input/index.js';
	import { Switch } from '$lib/components/ui/switch/index.js';
	import { Textarea } from '$lib/components/ui/textarea/index.js';
	import ErrorAlert from '$lib/components/error-alert.svelte';
	import { api } from '$lib/api.js';
	import type { AdminGlossaryTerm } from '$lib/admin/types.js';

	/** Create or edit a glossary term. Submitting the form (id `formId`) saves it. */
	let {
		productId,
		term = null,
		categories,
		lessons,
		formId,
		onsaved,
		saving = $bindable(false)
	}: {
		productId: string;
		term?: AdminGlossaryTerm | null;
		/** Existing categories, offered as suggestions */
		categories: string[];
		lessons: { id: string; title: string; module: string }[];
		formId: string;
		onsaved: (t: AdminGlossaryTerm) => void;
		saving?: boolean;
	} = $props();

	const t = untrack(() => term);
	let name = $state(t?.term ?? '');
	let category = $state(t?.category ?? '');
	let definition = $state(t?.definition ?? '');
	let example = $state(t?.example ?? '');
	let lessonIds = $state<string[]>(t?.lessonIds ?? []);
	let minTier = $state(String(t?.minTier ?? 1));
	let isPublished = $state(t?.isPublished ?? true);

	let submitted = $state(false);
	const nameInvalid = $derived(submitted && !name.trim() ? 'Wajib diisi.' : null);
	const categoryInvalid = $derived(submitted && !category.trim() ? 'Wajib diisi.' : null);
	const definitionInvalid = $derived(submitted && !definition.trim() ? 'Wajib diisi.' : null);
	const tierInvalid = $derived(submitted && !(Number.isInteger(Number(minTier)) && Number(minTier) >= 1) ? 'Angka bulat mulai 1.' : null);

	function toggleLesson(id: string, on: boolean) {
		lessonIds = on ? [...lessonIds, id].slice(0, 10) : lessonIds.filter((x) => x !== id);
	}

	let error = $state<unknown>(null);
	async function submit(e: SubmitEvent) {
		e.preventDefault();
		submitted = true;
		if (nameInvalid || categoryInvalid || definitionInvalid || tierInvalid) return;
		saving = true;
		error = null;
		const body = {
			term: name.trim(),
			category: category.trim(),
			definition: definition.trim(),
			example: example.trim() || undefined,
			lessonIds,
			minTier: Number(minTier),
			isPublished
		};
		try {
			onsaved(
				t
					? await api<AdminGlossaryTerm>(`/admin/glossary/${t.id}`, { method: 'PATCH', body })
					: await api<AdminGlossaryTerm>(`/admin/products/${productId}/glossary`, { body })
			);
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
		<div class="grid gap-4 sm:grid-cols-2">
			<Field.Field data-invalid={!!nameInvalid || undefined}>
				<Field.Label for="{formId}-term">Istilah</Field.Label>
				<Input id="{formId}-term" bind:value={name} maxlength={80} aria-invalid={!!nameInvalid || undefined} />
				{#if nameInvalid}<Field.Error>{nameInvalid}</Field.Error>{/if}
			</Field.Field>
			<Field.Field data-invalid={!!categoryInvalid || undefined}>
				<Field.Label for="{formId}-cat">Kategori</Field.Label>
				<Input id="{formId}-cat" bind:value={category} maxlength={40} list="{formId}-cats" aria-invalid={!!categoryInvalid || undefined} />
				<datalist id="{formId}-cats">{#each categories as c (c)}<option value={c}></option>{/each}</datalist>
				{#if categoryInvalid}<Field.Error>{categoryInvalid}</Field.Error>{:else}<Field.Description>Mis. Dasar, Transisi, Suara.</Field.Description>{/if}
			</Field.Field>
		</div>
		<Field.Field data-invalid={!!definitionInvalid || undefined}>
			<Field.Label for="{formId}-def">Arti</Field.Label>
			<Textarea id="{formId}-def" bind:value={definition} rows={3} maxlength={2000} aria-invalid={!!definitionInvalid || undefined} />
			{#if definitionInvalid}<Field.Error>{definitionInvalid}</Field.Error>{/if}
		</Field.Field>
		<Field.Field>
			<Field.Label for="{formId}-ex">Contoh "Bilang ke AI"</Field.Label>
			<Textarea id="{formId}-ex" bind:value={example} rows={2} maxlength={500} placeholder="Buang jeda pakai jump cut…" />
		</Field.Field>
		{#if lessons.length}
			<Field.Set>
				<Field.Legend variant="label">Dibahas di pelajaran</Field.Legend>
				<div class="grid max-h-48 gap-2 overflow-y-auto rounded-md border p-3 sm:grid-cols-2">
					{#each lessons as l (l.id)}
						<Field.Field orientation="horizontal">
							<Checkbox
								id="{formId}-l-{l.id}"
								checked={lessonIds.includes(l.id)}
								onCheckedChange={(v) => toggleLesson(l.id, v === true)}
							/>
							<Field.Label for="{formId}-l-{l.id}" class="font-normal">{l.title}</Field.Label>
						</Field.Field>
					{/each}
				</div>
			</Field.Set>
		{/if}
		<div class="grid gap-4 sm:grid-cols-2">
			<Field.Field data-invalid={!!tierInvalid || undefined}>
				<Field.Label for="{formId}-tier">Bisa dibuka oleh</Field.Label>
				<TierSelect id="{formId}-tier" bind:value={minTier} />
				{#if tierInvalid}<Field.Error>{tierInvalid}</Field.Error>{/if}
			</Field.Field>
			<Field.Field orientation="horizontal" class="self-end">
				<Field.Content><Field.Label for="{formId}-pub">Terbit</Field.Label></Field.Content>
				<Switch id="{formId}-pub" bind:checked={isPublished} />
			</Field.Field>
		</div>
	</Field.Group>
</form>
