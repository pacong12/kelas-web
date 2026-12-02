<script lang="ts">
	import { untrack } from 'svelte';
	import * as Field from '$lib/components/ui/field/index.js';
	import { Input } from '$lib/components/ui/input/index.js';
	import * as InputGroup from '$lib/components/ui/input-group/index.js';
	import * as Select from '$lib/components/ui/select/index.js';
	import { Switch } from '$lib/components/ui/switch/index.js';
	import ErrorAlert from '$lib/components/error-alert.svelte';
	import { api } from '$lib/api.js';
	import { slugError, slugify } from '$lib/admin/slug.js';
	import type { AdminPlan } from '$lib/admin/types.js';

	/**
	 * Create or edit one plan of a class (e.g. Dasar = tier 1, Pro = tier 2). A higher tier opens
	 * everything a lower one does plus the modules/lessons set to it. The code is fixed once created:
	 * checkout links and orders refer to it.
	 */
	let {
		productId,
		plan = null,
		plans,
		formId,
		onsaved,
		saving = $bindable(false)
	}: {
		productId: string;
		plan?: AdminPlan | null;
		/** The class's other plans, to suggest the next tier and warn about duplicates */
		plans: AdminPlan[];
		formId: string;
		onsaved: (p: AdminPlan) => void;
		saving?: boolean;
	} = $props();

	const p = untrack(() => plan);
	const others = untrack(() => plans.filter((x) => x.id !== p?.id));
	const nextTier = others.reduce((t, x) => Math.max(t, x.tier), 0) + 1;

	let name = $state(p?.name ?? '');
	let code = $state(p?.code ?? '');
	let codeTouched = $state(!!p);
	let tier = $state(String(p?.tier ?? nextTier));
	let price = $state(p ? String(p.price) : '');
	let isActive = $state(p?.isActive ?? true);

	$effect(() => {
		if (!codeTouched) code = slugify(name);
	});

	const TIERS = Array.from({ length: Math.max(nextTier, p?.tier ?? 1, 3) }, (_, i) => String(i + 1));
	const tierHint = (t: string) => {
		const same = others.filter((x) => String(x.tier) === t).map((x) => x.name);
		return same.length ? `sama dengan ${same.join(', ')}` : t === '1' ? 'paket dasar' : 'membuka lebih banyak';
	};

	let submitted = $state(false);
	const nameInvalid = $derived(submitted && !name.trim() ? 'Wajib diisi.' : null);
	const codeInvalid = $derived(
		!submitted || p ? null : slugError(code) ?? (others.some((x) => x.code === code) ? 'Kode ini sudah dipakai paket lain.' : null)
	);
	const priceNumber = $derived(price.replace(/\D/g, '') ? Number(price.replace(/\D/g, '')) : null);
	const priceInvalid = $derived(
		!submitted ? null : priceNumber === null ? 'Wajib diisi (0 untuk gratis).' : priceNumber > 2_000_000_000 ? 'Harga terlalu besar.' : null
	);

	let error = $state<unknown>(null);
	async function submit(e: SubmitEvent) {
		e.preventDefault();
		submitted = true;
		if (nameInvalid || codeInvalid || priceInvalid) return;
		saving = true;
		error = null;
		const body = { name: name.trim(), tier: Number(tier), price: priceNumber!, isActive };
		try {
			onsaved(
				p
					? await api<AdminPlan>(`/admin/plans/${p.id}`, { method: 'PATCH', body })
					: await api<AdminPlan>(`/admin/products/${productId}/plans`, { body: { ...body, code } })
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
				disabled={!!p}
				maxlength={80}
				class="font-mono"
				aria-invalid={!!codeInvalid || undefined}
			/>
			{#if codeInvalid}<Field.Error>{codeInvalid}</Field.Error>{:else}<Field.Description>Dipakai di tautan checkout; tidak bisa diubah setelah dibuat.</Field.Description>{/if}
		</Field.Field>
		<div class="grid gap-4 sm:grid-cols-2">
			<Field.Field>
				<Field.Label for="{formId}-tier">Tingkat</Field.Label>
				<Select.Root type="single" bind:value={tier}>
					<Select.Trigger id="{formId}-tier" class="w-full">Tingkat {tier}</Select.Trigger>
					<Select.Content>
						{#each TIERS as t (t)}<Select.Item value={t} label="Tingkat {t} · {tierHint(t)}" />{/each}
					</Select.Content>
				</Select.Root>
				<Field.Description>Makin tinggi, makin banyak materi yang terbuka.</Field.Description>
			</Field.Field>
			<Field.Field data-invalid={!!priceInvalid || undefined}>
				<Field.Label for="{formId}-price">Harga</Field.Label>
				<InputGroup.Root>
					<InputGroup.Addon><InputGroup.Text>Rp</InputGroup.Text></InputGroup.Addon>
					<InputGroup.Input id="{formId}-price" inputmode="numeric" bind:value={price} placeholder="699000" aria-invalid={!!priceInvalid || undefined} />
				</InputGroup.Root>
				{#if priceInvalid}<Field.Error>{priceInvalid}</Field.Error>{/if}
			</Field.Field>
		</div>
		<Field.Field orientation="horizontal">
			<Field.Content>
				<Field.Label for="{formId}-active">Dijual</Field.Label>
				<Field.Description>Paket nonaktif tidak bisa dibeli; pemiliknya tetap punya akses.</Field.Description>
			</Field.Content>
			<Switch id="{formId}-active" bind:checked={isActive} />
		</Field.Field>
	</Field.Group>
</form>
