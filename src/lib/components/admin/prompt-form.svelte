<script lang="ts">
	import { untrack } from 'svelte';
	import * as Field from '$lib/components/ui/field/index.js';
	import TierSelect from '$lib/components/admin/tier-select.svelte';
	import { Input } from '$lib/components/ui/input/index.js';
	import * as Select from '$lib/components/ui/select/index.js';
	import { Switch } from '$lib/components/ui/switch/index.js';
	import { Textarea } from '$lib/components/ui/textarea/index.js';
	import ErrorAlert from '$lib/components/error-alert.svelte';
	import { api } from '$lib/api.js';
	import type { AdminPrompt } from '$lib/admin/types.js';

	/** Create or edit a prompt in a category. Submitting the form (id `formId`) saves it. */
	let {
		categoryId,
		prompt = null,
		lessons,
		formId,
		onsaved,
		saving = $bindable(false)
	}: {
		categoryId: string;
		prompt?: AdminPrompt | null;
		lessons: { id: string; title: string }[];
		formId: string;
		onsaved: (p: AdminPrompt) => void;
		saving?: boolean;
	} = $props();

	const NONE = 'none';
	const p = untrack(() => prompt);
	let title = $state(p?.title ?? '');
	let description = $state(p?.description ?? '');
	let content = $state(p?.content ?? '');
	let tags = $state(p?.tags.join(', ') ?? '');
	let lessonId = $state(p?.lessonId ?? NONE);
	let minTier = $state(String(p?.minTier ?? 1));
	let isPublished = $state(p?.isPublished ?? true);

	let submitted = $state(false);
	const titleInvalid = $derived(submitted && !title.trim() ? 'Wajib diisi.' : null);
	const contentInvalid = $derived(submitted && !content.trim() ? 'Wajib diisi.' : null);
	const tierInvalid = $derived(submitted && !(Number.isInteger(Number(minTier)) && Number(minTier) >= 1) ? 'Angka bulat mulai 1.' : null);

	let error = $state<unknown>(null);
	async function submit(e: SubmitEvent) {
		e.preventDefault();
		submitted = true;
		if (titleInvalid || contentInvalid || tierInvalid) return;
		saving = true;
		error = null;
		const body = {
			title: title.trim(),
			description: description.trim() || undefined,
			content: content.trim(),
			tags: [...new Set(tags.split(',').map((t) => t.trim().toLowerCase()).filter(Boolean))],
			...(lessonId !== NONE ? { lessonId } : p?.lessonId ? { lessonId: null } : {}),
			minTier: Number(minTier),
			isPublished
		};
		try {
			onsaved(
				p
					? await api<AdminPrompt>(`/admin/prompts/${p.id}`, { method: 'PATCH', body })
					: await api<AdminPrompt>(`/admin/prompt-categories/${categoryId}/prompts`, { body })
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
		<Field.Field data-invalid={!!titleInvalid || undefined}>
			<Field.Label for="{formId}-title">Judul</Field.Label>
			<Input id="{formId}-title" bind:value={title} aria-invalid={!!titleInvalid || undefined} />
			{#if titleInvalid}<Field.Error>{titleInvalid}</Field.Error>{/if}
		</Field.Field>
		<Field.Field>
			<Field.Label for="{formId}-desc">Keterangan</Field.Label>
			<Input id="{formId}-desc" bind:value={description} placeholder="Opsional, mis. Pakai di Claude" />
		</Field.Field>
		<Field.Field data-invalid={!!contentInvalid || undefined}>
			<Field.Label for="{formId}-content">Isi prompt</Field.Label>
			<Textarea id="{formId}-content" bind:value={content} rows={6} aria-invalid={!!contentInvalid || undefined} />
			{#if contentInvalid}<Field.Error>{contentInvalid}</Field.Error>{:else}<Field.Description>Bagian yang diisi member tulis dalam [kurung siku] atau &#123;kurung kurawal&#125;; ditandai biru.</Field.Description>{/if}
		</Field.Field>
		<div class="grid gap-4 sm:grid-cols-2">
			<Field.Field>
				<Field.Label for="{formId}-tags">Tag</Field.Label>
				<Input id="{formId}-tags" bind:value={tags} placeholder="hook, naskah" />
				<Field.Description>Pisahkan dengan koma.</Field.Description>
			</Field.Field>
			<Field.Field>
				<Field.Label for="{formId}-lesson">Dipakai di pelajaran</Field.Label>
				<Select.Root type="single" bind:value={lessonId}>
					<Select.Trigger id="{formId}-lesson" class="w-full">
						<span class="truncate">{lessons.find((l) => l.id === lessonId)?.title ?? 'Tidak ada'}</span>
					</Select.Trigger>
					<Select.Content>
						<Select.Item value={NONE} label="Tidak ada" />
						{#each lessons as l (l.id)}<Select.Item value={l.id} label={l.title} />{/each}
					</Select.Content>
				</Select.Root>
			</Field.Field>
		</div>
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
