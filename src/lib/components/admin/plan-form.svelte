<script lang="ts">
	import { untrack } from 'svelte';
	import * as Field from '$lib/components/ui/field/index.js';
	import { Input } from '$lib/components/ui/input/index.js';
	import * as InputGroup from '$lib/components/ui/input-group/index.js';
	import { Switch } from '$lib/components/ui/switch/index.js';
	import ErrorAlert from '$lib/components/error-alert.svelte';
	import { api } from '$lib/api.js';
	import { slugError, slugify } from '$lib/admin/slug.js';
	import type { AdminPlan } from '$lib/admin/types.js';

	/**
	 * Create or edit a plan (price tier) of a class. Higher tier = more content; members who own a lower
	 * tier can upgrade. Submitting the form (id `formId`) saves it.
	 */
	let {
		productId,
		plan = null,
		formId,
		onsaved,
		saving = $bindable(false)
	}: {
		productId: string;
		plan?: AdminPlan | null;
		formId: string;
		onsaved: (p: AdminPlan) => void;
		saving?: boolean;
	} = $props();

	const p = untrack(() => plan);
	let name = $state(p?.name ?? '');
	let code = $state(p?.code ?? '');
	let codeTouched = $state(!!p);
	let tier = $state(String(p?.tier ?? 1));
	let price = $state(p ? String(p.price) : '');
	let isActive = $state(p?.isActive ?? true);

	$effect(() => {
		if (!codeTouched) code = slugify(name);
	});

	let submitted = $state(false);
	const nameInvalid = $derived(submitted && !name.trim() ? 'Wajib diisi.' : null);
	const codeInvalid = $derived(submitted ? slugError(code) : null);
	const tierNumber = $derived(Number(tier));
	const tierInvalid = $derived(submitted && !(Number.isInteger(tierNumber) && tierNumber >= 1) ? 'Angka bulat mulai 1.' : null);
	const priceNumber = $derived(Number(price.replace(/\D/g, '')));
	const priceInvalid = $derived(submitted && !price.trim() ? 'Wajib diisi (0 untuk gratis).' : null);

	let error = $state<unknown>(null);
	async function submit(e: SubmitEvent) {
		e.preventDefault();
		submitted = true;
		if (nameInvalid || codeInvalid || tierInvalid || priceInvalid) return;
		saving = true;
		error = null;
		const body = { name: name.trim(), code, tier: tierNumber, price: priceNumber, isActive };
		try {
			onsaved(
				p
					? await api<AdminPlan>(`/admin/plans/${p.id}`, { method: 'PATCH', body })
					: await api<AdminPlan>(`/admin/products/${productId}/plans`, { body })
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
				<Field.Label for="{formId}-name">Nama paket</Field.Label>
				<Input id="{formId}-name" bind:value={name} maxlength={100} placeholder="Pro" aria-invalid={!!nameInvalid || undefined} />
				{#if nameInvalid}<Field.Error>{nameInvalid}</Field.Error>{/if}
			</Field.Field>
			<Field.Field data-invalid={!!codeInvalid || undefined}>
				<Field.Label for="{formId}-code">Kode</Field.Label>
				<Input
					id="{formId}-code"
					bind:value={code}
					oninput={() => (codeTouched = true)}
					maxlength={50}
					aria-invalid={!!codeInvalid || undefined}
				/>
				{#if codeInvalid}<Field.Error>{codeInvalid}</Field.Error>{:else}<Field.Description>Dipakai di tautan checkout.</Field.Description>{/if}
			</Field.Field>
		</div>
		<div class="grid gap-4 sm:grid-cols-2">
			<Field.Field data-invalid={!!tierInvalid || undefined}>
				<Field.Label for="{formId}-tier">Tier</Field.Label>
				<Input id="{formId}-tier" type="number" min={1} bind:value={tier} aria-invalid={!!tierInvalid || undefined} />
				{#if tierInvalid}<Field.Error>{tierInvalid}</Field.Error>{:else}<Field.Description>Makin tinggi, makin banyak materi.</Field.Description>{/if}
			</Field.Field>
			<Field.Field data-invalid={!!priceInvalid || undefined}>
				<Field.Label for="{formId}-price">Harga</Field.Label>
				<InputGroup.Root>
					<InputGroup.Addon><InputGroup.Text>Rp</InputGroup.Text></InputGroup.Addon>
					<InputGroup.Input id="{formId}-price" inputmode="numeric" bind:value={price} aria-invalid={!!priceInvalid || undefined} />
				</InputGroup.Root>
				{#if priceInvalid}<Field.Error>{priceInvalid}</Field.Error>{/if}
			</Field.Field>
		</div>
		<Field.Field orientation="horizontal">
			<Field.Content>
				<Field.Label for="{formId}-active">Aktif</Field.Label>
				<Field.Description>Paket nonaktif tidak bisa dibeli; pemiliknya tetap punya akses.</Field.Description>
			</Field.Content>
			<Switch id="{formId}-active" bind:checked={isActive} />
		</Field.Field>
	</Field.Group>
</form>
