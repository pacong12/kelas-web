<script lang="ts">
	import { untrack } from 'svelte';
	import * as Field from '$lib/components/ui/field/index.js';
	import { Input } from '$lib/components/ui/input/index.js';
	import * as InputGroup from '$lib/components/ui/input-group/index.js';
	import { Switch } from '$lib/components/ui/switch/index.js';
	import { Textarea } from '$lib/components/ui/textarea/index.js';
	import ErrorAlert from '$lib/components/error-alert.svelte';
	import { api } from '$lib/api.js';
	import { slugError, slugify } from '$lib/admin/slug.js';
	import type { AdminProduct } from '$lib/admin/types.js';

	/**
	 * Create or edit a class. Submitting the form (id `formId`) saves it; the parent places the buttons.
	 * The slug follows the title until it's edited by hand (new classes only: changing it later breaks links).
	 */
	let {
		product = null,
		formId,
		onsaved,
		saving = $bindable(false)
	}: { product?: AdminProduct | null; formId: string; onsaved: (p: AdminProduct) => void; saving?: boolean } = $props();

	// Initial values only: the parent remounts the form (e.g. {#key}) to load another class
	const p = untrack(() => product);
	let title = $state(p?.title ?? '');
	let slug = $state(p?.slug ?? '');
	let slugTouched = $state(!!p);
	let description = $state(p?.description ?? '');
	let coverUrl = $state(p?.coverUrl ?? '');
	let compareAt = $state(p?.compareAtPrice ? String(p.compareAtPrice) : '');
	let isPublished = $state(p?.isPublished ?? false);
	let brandProfileEnabled = $state(p?.brandProfileEnabled ?? false);

	$effect(() => {
		if (!slugTouched) slug = slugify(title);
	});

	let submitted = $state(false);
	const titleInvalid = $derived(submitted && !title.trim() ? 'Wajib diisi.' : null);
	const slugInvalid = $derived(submitted ? slugError(slug) : null);
	const coverInvalid = $derived(submitted && coverUrl.trim() && !/^https?:\/\/\S+$/.test(coverUrl.trim()) ? 'Harus URL http(s).' : null);
	const compareNumber = $derived(compareAt.trim() ? Number(compareAt.replace(/\D/g, '')) : null);

	let error = $state<unknown>(null);
	async function submit(e: SubmitEvent) {
		e.preventDefault();
		submitted = true;
		if (titleInvalid || slugInvalid || coverInvalid) return;
		saving = true;
		error = null;
		const body = {
			title: title.trim(),
			slug,
			description: description.trim() || undefined,
			coverUrl: coverUrl.trim() || undefined,
			compareAtPrice: compareNumber ?? undefined,
			isPublished,
			brandProfileEnabled
		};
		try {
			const saved = p
				? await api<AdminProduct>(`/admin/products/${p.id}`, { method: 'PATCH', body })
				: await api<AdminProduct>('/admin/products', { body });
			onsaved({ ...saved, plans: saved.plans ?? p?.plans ?? [] });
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
			<Input id="{formId}-title" bind:value={title} maxlength={200} aria-invalid={!!titleInvalid || undefined} />
			{#if titleInvalid}<Field.Error>{titleInvalid}</Field.Error>{/if}
		</Field.Field>
		<Field.Field data-invalid={!!slugInvalid || undefined}>
			<Field.Label for="{formId}-slug">Slug</Field.Label>
			<InputGroup.Root>
				<InputGroup.Addon><InputGroup.Text>/courses/</InputGroup.Text></InputGroup.Addon>
				<InputGroup.Input
					id="{formId}-slug"
					bind:value={slug}
					oninput={() => (slugTouched = true)}
					maxlength={80}
					aria-invalid={!!slugInvalid || undefined}
				/>
			</InputGroup.Root>
			{#if slugInvalid}
				<Field.Error>{slugInvalid}</Field.Error>
			{:else if p}
				<Field.Description>Mengubah slug membuat tautan lama ke kelas ini tidak berlaku.</Field.Description>
			{/if}
		</Field.Field>
		<Field.Field>
			<Field.Label for="{formId}-desc">Deskripsi</Field.Label>
			<Textarea id="{formId}-desc" bind:value={description} rows={3} />
		</Field.Field>
		<div class="grid gap-4 md:grid-cols-2">
			<Field.Field data-invalid={!!coverInvalid || undefined}>
				<Field.Label for="{formId}-cover">URL gambar sampul</Field.Label>
				<Input id="{formId}-cover" bind:value={coverUrl} placeholder="https://…" aria-invalid={!!coverInvalid || undefined} />
				{#if coverInvalid}<Field.Error>{coverInvalid}</Field.Error>{/if}
			</Field.Field>
			<Field.Field>
				<Field.Label for="{formId}-compare">Harga coret</Field.Label>
				<InputGroup.Root>
					<InputGroup.Addon><InputGroup.Text>Rp</InputGroup.Text></InputGroup.Addon>
					<InputGroup.Input id="{formId}-compare" inputmode="numeric" bind:value={compareAt} placeholder="Opsional" />
				</InputGroup.Root>
				<Field.Description>Ditampilkan dicoret di samping harga paket.</Field.Description>
			</Field.Field>
		</div>
		<Field.Field orientation="horizontal">
			<Field.Content>
				<Field.Label for="{formId}-pub">Terbit</Field.Label>
				<Field.Description>Tampil di katalog dan bisa dibeli.</Field.Description>
			</Field.Content>
			<Switch id="{formId}-pub" bind:checked={isPublished} />
		</Field.Field>
		<Field.Field orientation="horizontal">
			<Field.Content>
				<Field.Label for="{formId}-brand">Form "Brand kamu"</Field.Label>
				<Field.Description>Member kelas ini bisa membuat gaya.md dari brand mereka.</Field.Description>
			</Field.Content>
			<Switch id="{formId}-brand" bind:checked={brandProfileEnabled} />
		</Field.Field>
	</Field.Group>
</form>
