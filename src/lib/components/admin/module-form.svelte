<script lang="ts">
	import { untrack } from 'svelte';
	import * as Field from '$lib/components/ui/field/index.js';
	import { Input } from '$lib/components/ui/input/index.js';
	import { Switch } from '$lib/components/ui/switch/index.js';
	import { Textarea } from '$lib/components/ui/textarea/index.js';
	import ErrorAlert from '$lib/components/error-alert.svelte';
	import { api } from '$lib/api.js';
	import type { AdminModule } from '$lib/admin/types.js';

	/** Create or edit a module. Submitting the form (id `formId`) saves it. */
	let {
		productId,
		module = null,
		formId,
		onsaved,
		saving = $bindable(false)
	}: {
		productId: string;
		module?: AdminModule | null;
		formId: string;
		onsaved: (m: AdminModule) => void;
		saving?: boolean;
	} = $props();

	const m = untrack(() => module);
	let title = $state(m?.title ?? '');
	let summary = $state(m?.summary ?? '');
	let minTier = $state(String(m?.minTier ?? 1));
	let isPublished = $state(m?.isPublished ?? true);

	let submitted = $state(false);
	const titleInvalid = $derived(submitted && !title.trim() ? 'Wajib diisi.' : null);
	const tierInvalid = $derived(submitted && !(Number.isInteger(Number(minTier)) && Number(minTier) >= 1) ? 'Angka bulat mulai 1.' : null);

	let error = $state<unknown>(null);
	async function submit(e: SubmitEvent) {
		e.preventDefault();
		submitted = true;
		if (titleInvalid || tierInvalid) return;
		saving = true;
		error = null;
		const body = { title: title.trim(), summary: summary.trim() || undefined, minTier: Number(minTier), isPublished };
		try {
			const saved = m
				? await api<AdminModule>(`/admin/modules/${m.id}`, { method: 'PATCH', body })
				: await api<AdminModule>(`/admin/products/${productId}/modules`, { body });
			onsaved({ ...saved, lessons: saved.lessons ?? m?.lessons ?? [] });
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
			<Field.Label for="{formId}-title">Judul modul</Field.Label>
			<Input id="{formId}-title" bind:value={title} maxlength={200} aria-invalid={!!titleInvalid || undefined} />
			{#if titleInvalid}<Field.Error>{titleInvalid}</Field.Error>{/if}
		</Field.Field>
		<Field.Field>
			<Field.Label for="{formId}-summary">Ringkasan</Field.Label>
			<Textarea id="{formId}-summary" bind:value={summary} rows={2} />
		</Field.Field>
		<Field.Field data-invalid={!!tierInvalid || undefined}>
			<Field.Label for="{formId}-tier">Tier minimal</Field.Label>
			<Input id="{formId}-tier" type="number" min={1} class="w-28" bind:value={minTier} aria-invalid={!!tierInvalid || undefined} />
			{#if tierInvalid}<Field.Error>{tierInvalid}</Field.Error>{:else}<Field.Description>Paket dengan tier ini ke atas yang bisa membuka modul.</Field.Description>{/if}
		</Field.Field>
		<Field.Field orientation="horizontal">
			<Field.Content>
				<Field.Label for="{formId}-pub">Terbit</Field.Label>
				<Field.Description>Modul draf tidak terlihat oleh member.</Field.Description>
			</Field.Content>
			<Switch id="{formId}-pub" bind:checked={isPublished} />
		</Field.Field>
	</Field.Group>
</form>
