<script lang="ts">
	import { untrack } from 'svelte';
	import * as Field from '$lib/components/ui/field/index.js';
	import { Input } from '$lib/components/ui/input/index.js';
	import * as InputGroup from '$lib/components/ui/input-group/index.js';
	import * as RadioGroup from '$lib/components/ui/radio-group/index.js';
	import * as Select from '$lib/components/ui/select/index.js';
	import { Switch } from '$lib/components/ui/switch/index.js';
	import ErrorAlert from '$lib/components/error-alert.svelte';
	import { api } from '$lib/api.js';
	import type { AdminCoupon, AdminProduct } from '$lib/admin/types.js';

	/** Create or edit a coupon. Submitting the form (id `formId`) saves it. */
	let {
		coupon = null,
		products,
		formId,
		onsaved,
		saving = $bindable(false)
	}: {
		coupon?: AdminCoupon | null;
		products: AdminProduct[];
		formId: string;
		onsaved: (c: AdminCoupon) => void;
		saving?: boolean;
	} = $props();

	const ALL = 'all';
	/** ISO ↔ the value of <input type="datetime-local"> (local time) */
	const toLocal = (iso: string | null) => {
		if (!iso) return '';
		const d = new Date(iso);
		return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
	};
	const fromLocal = (v: string) => (v ? new Date(v).toISOString() : null);

	const c = untrack(() => coupon);
	let code = $state(c?.code ?? '');
	let affiliateName = $state(c?.affiliateName ?? '');
	let affiliateUserId = $state(c?.affiliateUserId ?? '');
	let commissionPercent = $state(String(c?.commissionPercent ?? 10));
	let type = $state<'PERCENT' | 'FIXED'>(c?.type ?? 'PERCENT');
	let value = $state(c ? String(c.value) : '');
	let productId = $state(c?.productId ?? ALL);
	let maxUses = $state(c?.maxUses ? String(c.maxUses) : '');
	let validFrom = $state(toLocal(c?.validFrom ?? null));
	let validUntil = $state(toLocal(c?.validUntil ?? null));
	let isActive = $state(c?.isActive ?? true);
	let upgradeOnly = $state(c?.appliesTo === 'UPGRADE');
	const NO_BUNDLE = 'none';
	let bundleId = $state(c?.requiresBundleId ?? NO_BUNDLE);

	// Bundles for the "khusus pembeli bundel" condition of an upgrade coupon
	let bundles = $state<{ id: string; title: string }[]>([]);
	api<{ id: string; title: string }[]>('/admin/bundles').then(
		(b) => (bundles = b),
		() => (bundles = [])
	);

	let submitted = $state(false);
	const codeInvalid = $derived(
		submitted && !/^[A-Z0-9_-]{3,50}$/.test(code.trim().toUpperCase()) ? '3–50 huruf, angka, - atau _.' : null
	);
	const valueNumber = $derived(Number(value.replace(/\D/g, '')));
	const valueInvalid = $derived(
		!submitted
			? null
			: !valueNumber
				? 'Wajib diisi.'
				: type === 'PERCENT' && valueNumber > 100
					? 'Persen maksimal 100.'
					: null
	);
	const maxInvalid = $derived(submitted && maxUses.trim() && !(Number.isInteger(Number(maxUses)) && Number(maxUses) >= 1) ? 'Minimal 1, atau kosongkan.' : null);
	const rangeInvalid = $derived(
		submitted && validFrom && validUntil && new Date(validUntil) <= new Date(validFrom) ? 'Harus setelah tanggal mulai.' : null
	);

	let error = $state<unknown>(null);
	async function submit(e: SubmitEvent) {
		e.preventDefault();
		submitted = true;
		if (codeInvalid || valueInvalid || maxInvalid || rangeInvalid) return;
		saving = true;
		error = null;
		const body = {
			code: code.trim().toUpperCase(),
			affiliateName: affiliateName.trim() || null,
			affiliateUserId: affiliateUserId.trim() || null,
			commissionPercent: Number(commissionPercent),
			type,
			value: valueNumber,
			productId: productId === ALL ? null : productId,
			maxUses: maxUses.trim() ? Number(maxUses) : null,
			validFrom: fromLocal(validFrom),
			validUntil: fromLocal(validUntil),
			isActive,
			appliesTo: upgradeOnly ? 'UPGRADE' : 'ANY',
			requiresBundleId: upgradeOnly && bundleId !== NO_BUNDLE ? bundleId : null
		};
		try {
			const saved = c
				? await api<AdminCoupon>(`/admin/coupons/${c.id}`, { method: 'PATCH', body })
				: await api<AdminCoupon>('/admin/coupons', { body });
			const p = products.find((x) => x.id === saved.productId);
			const b = bundles.find((x) => x.id === saved.requiresBundleId);
			onsaved({
				...saved,
				product: p ? { slug: p.slug, title: p.title } : null,
				requiresBundle: b ? { slug: '', title: b.title } : null,
				usedCount: c?.usedCount ?? 0,
				paidRevenue: c?.paidRevenue ?? 0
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
		<Field.Field data-invalid={!!codeInvalid || undefined}>
			<Field.Label for="{formId}-code">Kode</Field.Label>
			<Input id="{formId}-code" bind:value={code} maxlength={50} class="uppercase" placeholder="HEMAT20" aria-invalid={!!codeInvalid || undefined} />
			{#if codeInvalid}<Field.Error>{codeInvalid}</Field.Error>{/if}
		</Field.Field>
		<Field.Field>
			<Field.Label for="{formId}-affiliate">Influencer / affiliate (opsional)</Field.Label>
			<Input id="{formId}-affiliate" bind:value={affiliateName} maxlength={100} placeholder="Nama atau @username" />
		</Field.Field>
		<div class="grid gap-4 sm:grid-cols-2">
			<Field.Field>
				<Field.Label for="{formId}-affiliate-user">ID akun kreator</Field.Label>
				<Input id="{formId}-affiliate-user" bind:value={affiliateUserId} placeholder="UUID dari detail pengguna" />
				<Field.Description>Buat akun dengan peran Affiliate di menu Pengguna, lalu salin ID-nya.</Field.Description>
			</Field.Field>
			<Field.Field>
				<Field.Label for="{formId}-commission">Komisi kreator (%)</Field.Label>
				<Input id="{formId}-commission" bind:value={commissionPercent} inputmode="numeric" />
			</Field.Field>
		</div>
		<div class="grid gap-4 sm:grid-cols-2">
			<Field.Set>
				<Field.Legend variant="label">Jenis potongan</Field.Legend>
				<RadioGroup.Root bind:value={type} class="flex gap-4">
					<Field.Field orientation="horizontal">
						<RadioGroup.Item value="PERCENT" id="{formId}-pct" aria-label="Persen" />
						<Field.Label for="{formId}-pct" class="font-normal">Persen</Field.Label>
					</Field.Field>
					<Field.Field orientation="horizontal">
						<RadioGroup.Item value="FIXED" id="{formId}-fix" aria-label="Nominal" />
						<Field.Label for="{formId}-fix" class="font-normal">Nominal</Field.Label>
					</Field.Field>
				</RadioGroup.Root>
			</Field.Set>
			<Field.Field data-invalid={!!valueInvalid || undefined}>
				<Field.Label for="{formId}-value">Besar potongan</Field.Label>
				<InputGroup.Root>
					{#if type === 'FIXED'}<InputGroup.Addon><InputGroup.Text>Rp</InputGroup.Text></InputGroup.Addon>{/if}
					<InputGroup.Input id="{formId}-value" inputmode="numeric" bind:value aria-invalid={!!valueInvalid || undefined} />
					{#if type === 'PERCENT'}<InputGroup.Addon align="inline-end"><InputGroup.Text>%</InputGroup.Text></InputGroup.Addon>{/if}
				</InputGroup.Root>
				{#if valueInvalid}<Field.Error>{valueInvalid}</Field.Error>{/if}
			</Field.Field>
		</div>
		<Field.Field>
			<Field.Label for="{formId}-product">Berlaku untuk</Field.Label>
			<Select.Root type="single" bind:value={productId}>
				<Select.Trigger id="{formId}-product" class="w-full">
					<span class="truncate">{products.find((p) => p.id === productId)?.title ?? 'Semua kelas'}</span>
				</Select.Trigger>
				<Select.Content>
					<Select.Item value={ALL} label="Semua kelas" />
					{#each products as p (p.id)}<Select.Item value={p.id} label={p.title} />{/each}
				</Select.Content>
			</Select.Root>
		</Field.Field>
		<Field.Field orientation="horizontal">
			<Field.Content>
				<Field.Label for="{formId}-upgrade">Khusus upgrade paket</Field.Label>
				<Field.Description>Hanya memotong harga upgrade (mis. Dasar → Pro), tidak berlaku untuk pembelian baru atau bundel.</Field.Description>
			</Field.Content>
			<Switch id="{formId}-upgrade" bind:checked={upgradeOnly} />
		</Field.Field>
		{#if upgradeOnly}
			<Field.Field>
				<Field.Label for="{formId}-bundle">Khusus pembeli bundel</Field.Label>
				<Select.Root type="single" bind:value={bundleId}>
					<Select.Trigger id="{formId}-bundle" class="w-full">
						<span class="truncate">{bundles.find((b) => b.id === bundleId)?.title ?? 'Semua member yang upgrade'}</span>
					</Select.Trigger>
					<Select.Content>
						<Select.Item value={NO_BUNDLE} label="Semua member yang upgrade" />
						{#each bundles as b (b.id)}<Select.Item value={b.id} label={b.title} />{/each}
					</Select.Content>
				</Select.Root>
				<Field.Description>Member yang memenuhi syarat melihat kupon ini otomatis saat upgrade.</Field.Description>
			</Field.Field>
		{/if}
		<Field.Field data-invalid={!!maxInvalid || undefined}>
			<Field.Label for="{formId}-max">Batas pemakaian</Field.Label>
			<Input id="{formId}-max" inputmode="numeric" class="w-36" bind:value={maxUses} placeholder="Tanpa batas" aria-invalid={!!maxInvalid || undefined} />
			{#if maxInvalid}<Field.Error>{maxInvalid}</Field.Error>{:else}<Field.Description>Dihitung dari order yang lunas.</Field.Description>{/if}
		</Field.Field>
		<div class="grid gap-4 sm:grid-cols-2">
			<Field.Field>
				<Field.Label for="{formId}-from">Mulai</Field.Label>
				<Input id="{formId}-from" type="datetime-local" bind:value={validFrom} />
			</Field.Field>
			<Field.Field data-invalid={!!rangeInvalid || undefined}>
				<Field.Label for="{formId}-until">Berakhir</Field.Label>
				<Input id="{formId}-until" type="datetime-local" bind:value={validUntil} aria-invalid={!!rangeInvalid || undefined} />
				{#if rangeInvalid}<Field.Error>{rangeInvalid}</Field.Error>{/if}
			</Field.Field>
		</div>
		<Field.Field orientation="horizontal">
			<Field.Content><Field.Label for="{formId}-active">Aktif</Field.Label></Field.Content>
			<Switch id="{formId}-active" bind:checked={isActive} />
		</Field.Field>
	</Field.Group>
</form>
