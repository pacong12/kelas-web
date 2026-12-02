<script lang="ts">
	import { untrack } from 'svelte';
	import * as Field from '$lib/components/ui/field/index.js';
	import TierSelect from '$lib/components/admin/tier-select.svelte';
	import { Input } from '$lib/components/ui/input/index.js';
	import { Switch } from '$lib/components/ui/switch/index.js';
	import { Textarea } from '$lib/components/ui/textarea/index.js';
	import ErrorAlert from '$lib/components/error-alert.svelte';
	import MediaPicker from '$lib/components/admin/media-picker.svelte';
	import { api } from '$lib/api.js';
	import type { AdminDownload, AdminMedia } from '$lib/admin/types.js';

	/** Create or edit a download (a file on R2 that members fetch through a signed link). */
	let {
		groupId,
		download = null,
		formId,
		onsaved,
		saving = $bindable(false)
	}: {
		groupId: string;
		download?: AdminDownload | null;
		formId: string;
		onsaved: (d: AdminDownload) => void;
		saving?: boolean;
	} = $props();

	const d = untrack(() => download);
	let title = $state(d?.title ?? '');
	let description = $state(d?.description ?? '');
	let minTier = $state(String(d?.minTier ?? 1));
	let isPublished = $state(d?.isPublished ?? true);
	let asset = $state<AdminMedia | null>(
		d
			? {
					id: d.asset.id,
					kind: 'FILE',
					provider: 'R2',
					ref: '',
					filename: d.asset.filename,
					mimeType: d.asset.mimeType,
					sizeBytes: d.asset.sizeBytes,
					durationSec: null,
					createdAt: ''
				}
			: null
	);

	let submitted = $state(false);
	const titleInvalid = $derived(submitted && !title.trim() ? 'Wajib diisi.' : null);
	const assetInvalid = $derived(submitted && !asset ? 'Pilih atau unggah file.' : null);
	const tierInvalid = $derived(submitted && !(Number.isInteger(Number(minTier)) && Number(minTier) >= 1) ? 'Angka bulat mulai 1.' : null);

	let error = $state<unknown>(null);
	async function submit(e: SubmitEvent) {
		e.preventDefault();
		submitted = true;
		if (titleInvalid || assetInvalid || tierInvalid) return;
		saving = true;
		error = null;
		const body = {
			title: title.trim(),
			description: description.trim() || undefined,
			assetId: asset!.id,
			minTier: Number(minTier),
			isPublished
		};
		try {
			const saved = d
				? await api<AdminDownload>(`/admin/downloads/${d.id}`, { method: 'PATCH', body })
				: await api<AdminDownload>(`/admin/download-groups/${groupId}/downloads`, { body });
			onsaved({
				...saved,
				asset: saved.asset ?? { id: asset!.id, filename: asset!.filename, mimeType: asset!.mimeType, sizeBytes: asset!.sizeBytes }
			});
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
			<Textarea id="{formId}-desc" bind:value={description} rows={2} />
		</Field.Field>
		<Field.Field data-invalid={!!assetInvalid || undefined}>
			<Field.Label>File</Field.Label>
			<MediaPicker value={asset} kinds={['FILE', 'IMAGE', 'VIDEO']} label="File" onchange={(a) => void (asset = a)} />
			{#if assetInvalid}<Field.Error>{assetInvalid}</Field.Error>{/if}
		</Field.Field>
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
