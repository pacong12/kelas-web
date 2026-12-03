<script lang="ts">
	import PackageIcon from '@lucide/svelte/icons/package';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import { toast } from 'svelte-sonner';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import * as Dialog from '$lib/components/ui/dialog/index.js';
	import * as Empty from '$lib/components/ui/empty/index.js';
	import * as Field from '$lib/components/ui/field/index.js';
	import { Input } from '$lib/components/ui/input/index.js';
	import * as Select from '$lib/components/ui/select/index.js';
	import { Skeleton } from '$lib/components/ui/skeleton/index.js';
	import { Spinner } from '$lib/components/ui/spinner/index.js';
	import { Switch } from '$lib/components/ui/switch/index.js';
	import { Textarea } from '$lib/components/ui/textarea/index.js';
	import ErrorAlert from '$lib/components/error-alert.svelte';
	import PageHeader from '$lib/components/page-header.svelte';
	import ConfirmDelete from '$lib/components/admin/confirm-delete.svelte';
	import { api, ApiError } from '$lib/api.js';
	import { rupiah } from '$lib/format.js';
	import { Checkbox } from '$lib/components/ui/checkbox/index.js';
	import type { AdminOtherProduct, AdminProduct } from '$lib/admin/types.js';

	/**
	 * Promo bundles: several classes sold together for one fixed price. Members get every class
	 * inside after one payment.
	 */
	type AdminBundle = {
		id: string;
		slug: string;
		title: string;
		description: string | null;
		price: number;
		compareAtPrice: number | null;
		isActive: boolean;
		position: number;
		plans: { id: string; code: string; name: string; tier: number; price: number; product: { id: string; slug: string; title: string } }[];
		/** Downloads in the bundle (kind DOWNLOAD only; jasa needs a brief so it can't be bundled) */
		otherProducts?: { id: string; slug: string; kind: string; title: string; price: number }[];
		worth: number;
		soldCount: number;
	};

	let bundles = $state<AdminBundle[] | null>(null);
	let products = $state<AdminProduct[]>([]);
	let error = $state<unknown>(null);
	const load = () =>
		api<AdminBundle[]>('/admin/bundles').then(
			(b) => (bundles = b),
			(err) => (error = err)
		);
	load();
	api<AdminProduct[]>('/admin/products').then(
		(p) => (products = p),
		() => {}
	);
	let downloads = $state<AdminOtherProduct[]>([]);
	api<AdminOtherProduct[]>('/admin/other-products').then(
		(p) => (downloads = p.filter((x) => x.kind === 'DOWNLOAD')),
		() => {}
	);

	const save = (b: AdminBundle) => (b.worth > b.price ? Math.round((1 - b.price / b.worth) * 100) : 0);

	async function toggle(b: AdminBundle, isActive: boolean) {
		const before = b.isActive;
		b.isActive = isActive;
		try {
			await api(`/admin/bundles/${b.id}`, { method: 'PATCH', body: { isActive } });
		} catch (err) {
			b.isActive = before;
			toast.error(err instanceof Error ? err.message : 'Gagal menyimpan.');
		}
	}

	async function remove(b: AdminBundle) {
		try {
			await api(`/admin/bundles/${b.id}`, { method: 'DELETE' });
			bundles = bundles!.filter((x) => x.id !== b.id);
			toast.success('Bundel dihapus.');
		} catch (err) {
			toast.error(
				err instanceof ApiError && err.status === 409
					? 'Bundel ini sudah pernah dipesan, jadi tidak bisa dihapus. Nonaktifkan saja.'
					: err instanceof Error
						? err.message
						: 'Gagal menghapus bundel.'
			);
		}
	}

	// ── Form ──
	let formOpen = $state(false);
	let editing = $state<AdminBundle | null>(null);
	let saving = $state(false);
	let formError = $state<unknown>(null);
	let f = $state({ title: '', slug: '', description: '', price: 0, compareAtPrice: '' as number | '', isActive: false });
	/** Chosen plan per class (productId → planId; NONE = not in the bundle) */
	const NONE = 'none';
	let picks = $state<Record<string, string>>({});
	/** Downloads ticked into the bundle */
	let extras = $state<string[]>([]);
	/** Plans a class can be bundled with: the active ones, plus the one already in this bundle */
	const planChoices = (p: AdminProduct) =>
		[...p.plans]
			.filter((pl) => pl.isActive || pl.id === picks[p.id])
			.sort((a, b) => a.tier - b.tier || a.price - b.price);
	const planOf = (p: AdminProduct) => p.plans.find((pl) => pl.id === picks[p.id]);

	function openForm(b: AdminBundle | null) {
		editing = b;
		formError = null;
		f = b
			? { title: b.title, slug: b.slug, description: b.description ?? '', price: b.price, compareAtPrice: b.compareAtPrice ?? '', isActive: b.isActive }
			: { title: '', slug: '', description: '', price: 0, compareAtPrice: '', isActive: false };
		picks = Object.fromEntries([
			...products.map((p) => [p.id, NONE]),
			...(b?.plans ?? []).map((p) => [p.product.id, p.id])
		]);
		extras = (b?.otherProducts ?? []).map((o) => o.id);
		formOpen = true;
	}

	const slugify = (t: string) =>
		t
			.toLowerCase()
			.normalize('NFKD')
			.replace(/[^\w\s-]/g, '')
			.trim()
			.replace(/[\s_]+/g, '-')
			.replace(/-+/g, '-')
			.slice(0, 80);

	const chosen = $derived(
		Object.entries(picks)
			.filter(([, planId]) => planId && planId !== NONE)
			.map(([productId, planId]) => products.find((p) => p.id === productId)?.plans.find((pl) => pl.id === planId))
			.filter((p) => !!p)
	);
	const chosenExtras = $derived(downloads.filter((d) => extras.includes(d.id)));
	const worth = $derived(chosen.reduce((t, p) => t + p.price, 0) + chosenExtras.reduce((t, d) => t + d.price, 0));
	const itemCount = $derived(chosen.length + chosenExtras.length);

	async function submit(e: SubmitEvent) {
		e.preventDefault();
		formError = null;
		saving = true;
		const body = {
			title: f.title.trim(),
			slug: f.slug.trim() || slugify(f.title),
			description: f.description.trim() || null,
			price: Number(f.price),
			compareAtPrice: f.compareAtPrice === '' ? null : Number(f.compareAtPrice),
			isActive: f.isActive,
			planIds: Object.values(picks).filter((v) => v && v !== NONE),
			otherProductIds: extras
		};
		try {
			if (editing) await api(`/admin/bundles/${editing.id}`, { method: 'PATCH', body });
			else await api('/admin/bundles', { body });
			await load();
			formOpen = false;
			toast.success('Bundel disimpan.');
		} catch (err) {
			formError = err;
		} finally {
			saving = false;
		}
	}
</script>

<PageHeader title="Bundel promo" description="Beberapa kelas dijual sekaligus dengan satu harga. Pembeli langsung mendapat semua isinya.">
	{#snippet actions()}
		<Button onclick={() => openForm(null)}><PlusIcon /> Bundel</Button>
	{/snippet}
</PageHeader>

{#if error}
	<ErrorAlert {error} />
{:else if !bundles}
	<Skeleton class="h-64 w-full" />
{:else if bundles.length === 0}
	<Empty.Root class="border border-dashed">
		<Empty.Header>
			<Empty.Media variant="icon"><PackageIcon /></Empty.Media>
			<Empty.Title>Belum ada bundel</Empty.Title>
			<Empty.Description>Gabungkan dua kelas atau lebih dengan harga yang lebih hemat.</Empty.Description>
		</Empty.Header>
		<Empty.Content><Button onclick={() => openForm(null)}><PlusIcon /> Bundel</Button></Empty.Content>
	</Empty.Root>
{:else}
	<div class="grid gap-5 lg:grid-cols-2">
		{#each bundles as b (b.id)}
			<Card.Root>
				<Card.Header>
					<div class="flex items-start justify-between gap-3">
						<div class="min-w-0">
							<Card.Title class="truncate">{b.title}</Card.Title>
							<Card.Description class="font-mono text-xs">/{b.slug}</Card.Description>
						</div>
						<Switch checked={b.isActive} onCheckedChange={(v) => toggle(b, v)} aria-label="Aktifkan {b.title}" />
					</div>
				</Card.Header>
				<Card.Content class="flex flex-col gap-4">
					<ul class="flex flex-col gap-1.5 text-sm">
						{#each b.otherProducts ?? [] as o (o.id)}
							<li class="flex justify-between gap-3">
								<span class="min-w-0 truncate">{o.title} <span class="text-muted-foreground">· unduhan</span></span>
								<span class="text-muted-foreground shrink-0 tabular-nums">{rupiah(o.price)}</span>
							</li>
						{/each}
						{#each b.plans as p (p.id)}
							<li class="flex justify-between gap-3">
								<span class="min-w-0 truncate">{p.product.title} <span class="text-muted-foreground">· {p.name}</span></span>
								<span class="text-muted-foreground shrink-0 tabular-nums">{rupiah(p.price)}</span>
							</li>
						{/each}
					</ul>
					<div class="border-border flex flex-wrap items-end justify-between gap-3 border-t pt-4">
						<div>
							<p class="text-muted-foreground text-xs line-through">{rupiah(b.compareAtPrice ?? b.worth)}</p>
							<p class="text-2xl font-semibold tabular-nums">{rupiah(b.price)}</p>
						</div>
						<div class="flex flex-wrap items-center gap-2">
							{#if save(b)}<Badge variant="outline">Hemat {save(b)}%</Badge>{/if}
							<Badge variant={b.isActive ? 'default' : 'secondary'}>{b.isActive ? 'Tampil' : 'Disembunyikan'}</Badge>
							<Badge variant="outline">{b.soldCount} terjual</Badge>
						</div>
					</div>
				</Card.Content>
				<Card.Footer class="justify-end gap-1">
					<Button size="sm" variant="ghost" onclick={() => openForm(b)}>Ubah</Button>
					<ConfirmDelete title="Hapus bundel {b.title}" description="Bundel yang sudah pernah dipesan tidak bisa dihapus." ondelete={() => remove(b)} />
				</Card.Footer>
			</Card.Root>
		{/each}
	</div>
{/if}

<Dialog.Root bind:open={formOpen}>
	<Dialog.Content class="max-h-[90svh] overflow-y-auto sm:max-w-2xl">
		<Dialog.Header><Dialog.Title>{editing ? `Ubah ${editing.title}` : 'Bundel baru'}</Dialog.Title></Dialog.Header>
		<form id="bundle-form" onsubmit={submit}>
			<Field.Group>
				{#if formError}<ErrorAlert error={formError} />{/if}
				<Field.Field>
					<Field.Label for="b-title">Nama bundel</Field.Label>
					<Input id="b-title" bind:value={f.title} required maxlength={120} placeholder="Bundel Kreator Lengkap" />
				</Field.Field>
				<Field.Field>
					<Field.Label for="b-slug">Slug</Field.Label>
					<Input id="b-slug" bind:value={f.slug} placeholder={slugify(f.title) || 'bundel-kreator'} pattern="[a-z0-9]+(-[a-z0-9]+)*" />
					<Field.Description>Dipakai di tautan checkout. Kosongkan untuk dibuat dari nama.</Field.Description>
				</Field.Field>
				<Field.Field>
					<Field.Label for="b-desc">Deskripsi (opsional)</Field.Label>
					<Textarea id="b-desc" bind:value={f.description} maxlength={500} rows={2} />
				</Field.Field>

				<Field.Set>
					<Field.Legend variant="label">Isi bundel (minimal 2 item)</Field.Legend>
					<Field.Description>Pilih paket tiap kelas, mis. Dasar untuk bundel hemat atau Pro untuk bundel lengkap.</Field.Description>
					<div class="flex flex-col gap-3">
						{#each products as p (p.id)}
							{@const chosenPlan = planOf(p)}
							<div class="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
								<Field.Label for="b-plan-{p.id}" class="min-w-0 flex-1 font-normal leading-snug">
									<span class="line-clamp-2">{p.title}{#if !p.isPublished}<span class="text-muted-foreground">&nbsp;· draf</span>{/if}</span>
								</Field.Label>
								<Select.Root type="single" bind:value={() => picks[p.id] ?? NONE, (v) => (picks[p.id] = v)}>
									<Select.Trigger id="b-plan-{p.id}" class="w-full shrink-0 sm:w-64">
										{chosenPlan ? `${chosenPlan.name} · ${rupiah(chosenPlan.price)}` : 'Tidak ikut'}
									</Select.Trigger>
									<Select.Content>
										<Select.Item value={NONE} label="Tidak ikut" />
										{#each planChoices(p) as pl (pl.id)}
											<Select.Item value={pl.id} label="{pl.name} · {rupiah(pl.price)}{pl.isActive ? '' : ' (tidak dijual)'}" />
										{/each}
									</Select.Content>
								</Select.Root>
							</div>
						{/each}
					</div>
					{#if downloads.length}
						<p class="text-muted-foreground mt-2 text-xs font-medium tracking-wide uppercase">Produk unduhan</p>
						<div class="flex flex-col gap-3">
							{#each downloads as d (d.id)}
								<Field.Field orientation="horizontal">
									<Checkbox
										id="b-dl-{d.id}"
										checked={extras.includes(d.id)}
										onCheckedChange={(v) => (extras = v ? [...extras, d.id] : extras.filter((x) => x !== d.id))}
									/>
									<Field.Label for="b-dl-{d.id}" class="min-w-0 flex-1 font-normal">
										<span class="truncate">{d.title}{#if !d.isActive}<span class="text-muted-foreground"> · disembunyikan</span>{/if}</span>
										<span class="text-muted-foreground ml-auto shrink-0 tabular-nums">{rupiah(d.price)}</span>
									</Field.Label>
								</Field.Field>
							{/each}
						</div>
						<Field.Description>Jasa tidak bisa masuk bundel karena butuh brief.</Field.Description>
					{/if}
					<Field.Description>Harga satuan isinya: <span class="font-medium">{rupiah(worth)}</span></Field.Description>
				</Field.Set>

				<div class="grid grid-cols-2 gap-4">
					<Field.Field>
						<Field.Label for="b-price">Harga bundel</Field.Label>
						<Input id="b-price" type="number" min={0} bind:value={f.price} required />
					</Field.Field>
					<Field.Field>
						<Field.Label for="b-compare">Harga coret (opsional)</Field.Label>
						<Input id="b-compare" type="number" min={1} bind:value={f.compareAtPrice} placeholder={String(worth || '')} />
					</Field.Field>
				</div>
				{#if worth && f.price && f.price < worth}
					<p class="text-muted-foreground -mt-2 text-sm">Pembeli hemat <span class="text-foreground font-medium">{rupiah(worth - f.price)}</span> ({Math.round((1 - f.price / worth) * 100)}%).</p>
				{/if}
				<Field.Field orientation="horizontal">
					<Switch id="b-active" bind:checked={f.isActive} />
					<Field.Label for="b-active">Tampilkan di katalog</Field.Label>
				</Field.Field>
			</Field.Group>
		</form>
		<Dialog.Footer>
			<Dialog.Close>{#snippet child({ props })}<Button variant="outline" {...props}>Batal</Button>{/snippet}</Dialog.Close>
			<Button type="submit" form="bundle-form" disabled={saving || itemCount < 2}>{#if saving}<Spinner />{/if} Simpan</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>
