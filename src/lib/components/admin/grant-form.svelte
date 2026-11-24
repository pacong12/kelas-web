<script lang="ts">
	import * as Field from '$lib/components/ui/field/index.js';
	import { Input } from '$lib/components/ui/input/index.js';
	import * as Select from '$lib/components/ui/select/index.js';
	import ErrorAlert from '$lib/components/error-alert.svelte';
	import { api } from '$lib/api.js';
	import { rupiah } from '$lib/format.js';
	import type { AdminEnrollment, AdminProduct } from '$lib/admin/types.js';

	/** Give a user access to a class plan without a purchase (gift, partner, support case). */
	let {
		userId,
		products,
		formId,
		onsaved,
		saving = $bindable(false)
	}: {
		userId: string;
		products: AdminProduct[];
		formId: string;
		onsaved: (e: AdminEnrollment) => void;
		saving?: boolean;
	} = $props();

	let productId = $state('');
	let planCode = $state('');
	let expiresAt = $state('');
	const product = $derived(products.find((p) => p.id === productId));
	const plans = $derived([...(product?.plans ?? [])].sort((a, b) => a.tier - b.tier));
	$effect(() => {
		// A new class: preselect its first plan
		if (product && !plans.some((p) => p.code === planCode)) planCode = plans[0]?.code ?? '';
	});

	let submitted = $state(false);
	const productInvalid = $derived(submitted && !productId ? 'Pilih kelas.' : null);
	const planInvalid = $derived(submitted && productId && !planCode ? 'Kelas ini belum punya paket.' : null);
	const expiresInvalid = $derived(submitted && expiresAt && new Date(expiresAt) <= new Date() ? 'Harus di masa depan.' : null);

	let error = $state<unknown>(null);
	async function submit(e: SubmitEvent) {
		e.preventDefault();
		submitted = true;
		if (productInvalid || planInvalid || expiresInvalid) return;
		saving = true;
		error = null;
		try {
			const saved = await api<AdminEnrollment>('/admin/enrollments', {
				body: { userId, productId, planCode, ...(expiresAt ? { expiresAt: new Date(expiresAt).toISOString() } : {}) }
			});
			onsaved({ ...saved, product: saved.product ?? { slug: product!.slug, title: product!.title } });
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
		<Field.Field data-invalid={!!productInvalid || undefined}>
			<Field.Label for="{formId}-product">Kelas</Field.Label>
			<Select.Root type="single" bind:value={productId}>
				<Select.Trigger id="{formId}-product" class="w-full" aria-invalid={!!productInvalid || undefined}>
					<span class="truncate">{product?.title ?? 'Pilih kelas'}</span>
				</Select.Trigger>
				<Select.Content>
					{#each products as p (p.id)}<Select.Item value={p.id} label={p.title} />{/each}
				</Select.Content>
			</Select.Root>
			{#if productInvalid}<Field.Error>{productInvalid}</Field.Error>{/if}
		</Field.Field>
		<Field.Field data-invalid={!!planInvalid || undefined}>
			<Field.Label for="{formId}-plan">Paket</Field.Label>
			<Select.Root type="single" bind:value={planCode} disabled={!plans.length}>
				<Select.Trigger id="{formId}-plan" class="w-full">
					{plans.find((p) => p.code === planCode)?.name ?? 'Pilih paket'}
				</Select.Trigger>
				<Select.Content>
					{#each plans as p (p.id)}<Select.Item value={p.code} label="{p.name} · tier {p.tier} · {rupiah(p.price)}" />{/each}
				</Select.Content>
			</Select.Root>
			{#if planInvalid}<Field.Error>{planInvalid}</Field.Error>{:else}<Field.Description>Kalau user sudah punya kelas ini, aksesnya diganti ke paket ini.</Field.Description>{/if}
		</Field.Field>
		<Field.Field data-invalid={!!expiresInvalid || undefined}>
			<Field.Label for="{formId}-exp">Berlaku sampai</Field.Label>
			<Input id="{formId}-exp" type="datetime-local" bind:value={expiresAt} aria-invalid={!!expiresInvalid || undefined} />
			{#if expiresInvalid}<Field.Error>{expiresInvalid}</Field.Error>{:else}<Field.Description>Kosongkan untuk akses selamanya.</Field.Description>{/if}
		</Field.Field>
	</Field.Group>
</form>
