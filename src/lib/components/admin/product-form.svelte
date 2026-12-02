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
	import { rupiah } from '$lib/format.js';
	import { classPlan } from '$lib/learn.js';
	import type { AdminPlan, AdminProduct } from '$lib/admin/types.js';

	/**
	 * Create or edit a class. Submitting the form (id `formId`) saves it; the parent places the buttons.
	 * A one-plan class is priced here (the API stores it as a plan); a class with several plans (Dasar /
	 * Pro) is priced per plan in the Paket card. Either way there's an optional struck-through price.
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
	// The plan on sale; if every plan is inactive, saving a price puts the best one back on sale
	const salePlan = p ? (classPlan(p.plans.filter((x) => x.isActive)) ?? classPlan(p.plans)) : undefined;
	/** Several plans: prices live in the Paket card, this form only keeps the struck-through price */
	const tiered = (p?.plans.length ?? 0) > 1;
	/** The cheapest active plan: what "Mulai …" shows, so the struck-through price must beat it */
	const fromPrice = p ? Math.min(...p.plans.filter((x) => x.isActive).map((x) => x.price)) : Infinity;
	let price = $state(!tiered && salePlan?.isActive ? String(salePlan.price) : '');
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
	const digits = (v: string) => (v.replace(/\D/g, '') ? Number(v.replace(/\D/g, '')) : null);
	const priceNumber = $derived(digits(price));
	const compareNumber = $derived(digits(compareAt));
	const MAX_PRICE = 2_000_000_000; // the API stores 32-bit integers
	const priceInvalid = $derived(
		!submitted || tiered
			? null
			: priceNumber === null
				? isPublished || salePlan?.isActive
					? 'Wajib diisi (0 untuk gratis).'
					: null
				: priceNumber > MAX_PRICE
					? 'Harga terlalu besar.'
					: null
	);
	const compareInvalid = $derived(
		!submitted || compareNumber === null
			? null
			: compareNumber > MAX_PRICE
				? 'Harga terlalu besar.'
				: tiered
					? compareNumber <= fromPrice
						? 'Harus lebih tinggi dari harga paket termurah.'
						: null
					: priceNumber === null || compareNumber <= priceNumber
					? 'Harus lebih tinggi dari harga jual.'
					: null
	);
	const savePct = $derived(
		priceNumber !== null && compareNumber !== null && compareNumber > priceNumber
			? Math.round((1 - priceNumber / compareNumber) * 100)
			: 0
	);

	let current: AdminProduct | null = p;
	function savePlan(c: AdminProduct, value: number): Promise<AdminPlan> | AdminPlan {
		const plan = classPlan(c.plans.filter((x) => x.isActive)) ?? classPlan(c.plans);
		if (!plan) return api<AdminPlan>(`/admin/products/${c.id}/plans`, { body: { code: 'kelas', name: 'Akses penuh', tier: 1, price: value, isActive: true } });
		if (plan.isActive && plan.price === value) return plan;
		return api<AdminPlan>(`/admin/plans/${plan.id}`, { method: 'PATCH', body: { price: value, isActive: true } });
	}

	let error = $state<unknown>(null);
	async function submit(e: SubmitEvent) {
		e.preventDefault();
		submitted = true;
		if (titleInvalid || slugInvalid || coverInvalid || priceInvalid || compareInvalid) return;
		saving = true;
		error = null;
		const body = {
			title: title.trim(),
			slug,
			description: description.trim() || undefined,
			coverUrl: coverUrl.trim() || undefined,
			// null clears a price that was set before
			compareAtPrice: compareNumber,
			isPublished,
			brandProfileEnabled
		};
		try {
			// A new class is created as a draft first, so it's never on sale without its price. If a later
			// step fails, saving again continues from here instead of creating the class twice.
			if (!current) current = { ...(await api<AdminProduct>('/admin/products', { body: { ...body, compareAtPrice: compareNumber ?? undefined, isPublished: false } })), plans: [] };
			if (priceNumber !== null) {
				const plan = await savePlan(current, priceNumber);
				current = { ...current, plans: [...current.plans.filter((x) => x.id !== plan.id), plan] };
			}
			const saved = await api<AdminProduct>(`/admin/products/${current.id}`, { method: 'PATCH', body });
			onsaved({ ...saved, plans: current.plans });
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
		<div class="grid gap-4 sm:grid-cols-2">
			{#if tiered}
				<Field.Field>
					<Field.Label>Harga</Field.Label>
					<Field.Description>Kelas ini punya {p!.plans.length} paket; harganya diatur di kartu Paket.</Field.Description>
				</Field.Field>
			{:else}
			<Field.Field data-invalid={!!priceInvalid || undefined}>
				<Field.Label for="{formId}-price">Harga</Field.Label>
				<InputGroup.Root>
					<InputGroup.Addon><InputGroup.Text>Rp</InputGroup.Text></InputGroup.Addon>
					<InputGroup.Input
						id="{formId}-price"
						inputmode="numeric"
						bind:value={price}
						placeholder="299000"
						aria-invalid={!!priceInvalid || undefined}
					/>
				</InputGroup.Root>
				{#if priceInvalid}<Field.Error>{priceInvalid}</Field.Error>{:else}<Field.Description>Yang dibayar pembeli untuk seluruh kelas.</Field.Description>{/if}
			</Field.Field>
			{/if}
			<Field.Field data-invalid={!!compareInvalid || undefined}>
				<Field.Label for="{formId}-compare">Harga coret</Field.Label>
				<InputGroup.Root>
					<InputGroup.Addon><InputGroup.Text>Rp</InputGroup.Text></InputGroup.Addon>
					<InputGroup.Input
						id="{formId}-compare"
						inputmode="numeric"
						bind:value={compareAt}
						placeholder="Opsional"
						aria-invalid={!!compareInvalid || undefined}
					/>
				</InputGroup.Root>
				{#if compareInvalid}<Field.Error>{compareInvalid}</Field.Error>{:else}<Field.Description>Kosongkan bila tidak ada diskon.</Field.Description>{/if}
			</Field.Field>
		</div>
		{#if priceNumber !== null}
			<!-- What buyers will see -->
			<p class="bg-muted/50 -mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1 rounded-xl px-4 py-3" aria-live="polite">
				<span class="text-muted-foreground text-xs">Tampil di situs</span>
				<span class="text-xl font-semibold tracking-tight tabular-nums">{rupiah(priceNumber)}</span>
				{#if savePct}
					<span class="text-muted-foreground text-sm tabular-nums line-through">{rupiah(compareNumber!)}</span>
					<span class="text-hot text-xs font-medium">Hemat {savePct}%</span>
				{/if}
			</p>
		{/if}
			<Field.Field data-invalid={!!coverInvalid || undefined}>
				<Field.Label for="{formId}-cover">URL gambar sampul</Field.Label>
				<Input id="{formId}-cover" bind:value={coverUrl} placeholder="https://…" aria-invalid={!!coverInvalid || undefined} />
				{#if coverInvalid}<Field.Error>{coverInvalid}</Field.Error>{/if}
			</Field.Field>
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
