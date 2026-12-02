<script lang="ts">
	import PlusIcon from '@lucide/svelte/icons/plus';
	import ShoppingBagIcon from '@lucide/svelte/icons/shopping-bag';
	import { toast } from 'svelte-sonner';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import * as Dialog from '$lib/components/ui/dialog/index.js';
	import * as Empty from '$lib/components/ui/empty/index.js';
	import * as Field from '$lib/components/ui/field/index.js';
	import { Input } from '$lib/components/ui/input/index.js';
	import * as Select from '$lib/components/ui/select/index.js';
	import * as InputGroup from '$lib/components/ui/input-group/index.js';
	import { Skeleton } from '$lib/components/ui/skeleton/index.js';
	import { Spinner } from '$lib/components/ui/spinner/index.js';
	import { Switch } from '$lib/components/ui/switch/index.js';
	import { Textarea } from '$lib/components/ui/textarea/index.js';
	import ErrorAlert from '$lib/components/error-alert.svelte';
	import PageHeader from '$lib/components/page-header.svelte';
	import ConfirmDelete from '$lib/components/admin/confirm-delete.svelte';
	import MoveButtons from '$lib/components/admin/move-buttons.svelte';
	import OtherProductCard from '$lib/components/catalog/other-product-card.svelte';
	import { reorder } from '$lib/admin/reorder.js';
	import { api } from '$lib/api.js';
	import { rupiah } from '$lib/format.js';
	import { slugError, slugify } from '$lib/admin/slug.js';
	import type { AdminOtherProduct } from '$lib/admin/types.js';
	import { KIND_LABEL, OTHER_PRODUCT_ICONS, otherProductIcon, type OtherProductKind } from '$lib/other-products.js';

	/**
	 * Products outside the class system, shown as cards on the catalog page. A LINK card points elsewhere
	 * (or says "Segera hadir"); DOWNLOAD and SERVICE are sold here and get their own page, files (downloads)
	 * and a description under "Kelola". Arrows reorder (saved right away).
	 */
	const KINDS: { value: OtherProductKind; label: string; hint: string }[] = [
		{ value: 'LINK', label: 'Tautan', hint: 'Kartu menuju tautan lain (WhatsApp, marketplace), atau "Segera hadir".' },
		{ value: 'DOWNLOAD', label: 'Unduhan', hint: 'Dibeli di sini; pembeli mengunduh file di "Produk saya".' },
		{ value: 'SERVICE', label: 'Jasa', hint: 'Dibeli di sini dengan brief; dikerjakan tim lewat "Pesanan jasa".' }
	];

	let items = $state<AdminOtherProduct[] | null>(null);
	let error = $state<unknown>(null);
	api<AdminOtherProduct[]>('/admin/other-products').then(
		(r) => (items = r),
		(err) => (error = err)
	);

	async function toggle(p: AdminOtherProduct, isActive: boolean) {
		p.isActive = isActive;
		try {
			await api(`/admin/other-products/${p.id}`, { method: 'PATCH', body: { isActive } });
		} catch (err) {
			p.isActive = !isActive;
			toast.error(err instanceof Error ? err.message : 'Gagal menyimpan.');
		}
	}

	async function remove(p: AdminOtherProduct) {
		try {
			await api(`/admin/other-products/${p.id}`, { method: 'DELETE' });
			items = items!.filter((x) => x.id !== p.id);
			toast.success('Produk dihapus.');
		} catch (err) {
			toast.error(err instanceof Error ? err.message : 'Gagal menghapus produk.');
		}
	}

	// ── Form ──
	const MAX_PRICE = 2_000_000_000; // the API stores 32-bit integers
	let formOpen = $state(false);
	let editing = $state<AdminOtherProduct | null>(null);
	let saving = $state(false);
	let submitted = $state(false);
	let formError = $state<unknown>(null);
	const blank = {
		kind: 'LINK' as OtherProductKind,
		title: '',
		slug: '',
		description: '',
		coverUrl: '',
		price: '',
		compareAt: '',
		startsFrom: false,
		icon: 'package',
		href: '',
		isActive: true
	};
	let slugTouched = $state(false);
	$effect(() => {
		if (!slugTouched && f.kind !== 'LINK') f.slug = slugify(f.title);
	});
	let f = $state({ ...blank });

	function openForm(p: AdminOtherProduct | null) {
		editing = p;
		formError = null;
		submitted = false;
		f = p
			? {
					kind: p.kind ?? 'LINK',
					title: p.title,
					slug: p.slug ?? '',
					coverUrl: p.coverUrl ?? '',
					description: p.description,
					price: String(p.price),
					compareAt: p.compareAtPrice === null ? '' : String(p.compareAtPrice),
					startsFrom: p.startsFrom,
					icon: p.icon,
					href: p.href ?? '',
					isActive: p.isActive
				}
			: { ...blank };
		slugTouched = !!p?.slug;
		formOpen = true;
	}

	const digits = (v: string) => (v.replace(/\D/g, '') ? Number(v.replace(/\D/g, '')) : null);
	const price = $derived(digits(f.price));
	const compareAt = $derived(digits(f.compareAt));
	/** "wa.me/62…" → "https://wa.me/62…"; paths and full links stay as typed */
	const href = $derived.by(() => {
		const v = f.href.trim();
		if (!v) return null;
		return v.startsWith('/') || /^[a-z][a-z0-9+.-]*:/i.test(v) ? v : `https://${v}`;
	});
	const sold = $derived(f.kind !== 'LINK');
	const problems = $derived({
		title: f.title.trim() ? null : 'Wajib diisi.',
		slug: sold ? slugError(f.slug) : null,
		coverUrl: !f.coverUrl.trim() || /^(?:https:\/\/\S+|\/(?![/\\])\S*)$/.test(f.coverUrl.trim()) ? null : 'Isi URL https:// atau path di situs ini.',
		price: price === null ? 'Wajib diisi (0 untuk gratis).' : price > MAX_PRICE ? 'Harga terlalu besar.' : null,
		compareAt:
			compareAt === null
				? null
				: compareAt > MAX_PRICE
					? 'Harga terlalu besar.'
					: compareAt <= (price ?? 0)
						? 'Harus lebih tinggi dari harga jual.'
						: null,
		href:
			sold || href === null || /^(?:https:\/\/[^\s/?#]\S*|\/(?![/\\])\S*)$/.test(href)
				? null
				: 'Isi tautan https:// atau halaman di situs ini, mis. /courses.'
	});
	const shown = $derived(submitted ? problems : { title: null, slug: null, coverUrl: null, price: null, compareAt: null, href: null });

	async function submit(e: SubmitEvent) {
		e.preventDefault();
		submitted = true;
		formError = null;
		if (Object.values(problems).some(Boolean)) return;
		saving = true;
		const body = {
			kind: f.kind,
			title: f.title.trim(),
			slug: sold ? f.slug : f.slug || null,
			coverUrl: f.coverUrl.trim() || null,
			description: f.description.trim(),
			price,
			compareAtPrice: compareAt,
			startsFrom: f.startsFrom,
			icon: f.icon,
			href: sold ? null : href,
			isActive: f.isActive
		};
		try {
			const id = editing?.id;
			if (id) {
				const saved = await api<AdminOtherProduct>(`/admin/other-products/${id}`, { method: 'PATCH', body });
				items = items!.map((x) => (x.id === id ? saved : x));
			} else {
				items = [...items!, await api<AdminOtherProduct>('/admin/other-products', { body })];
			}
			formOpen = false;
			toast.success('Produk disimpan.');
		} catch (err) {
			formError = err;
		} finally {
			saving = false;
		}
	}

	/** The card keeps the color of its place among the visible cards */
	const previewIndex = $derived.by(() => {
		const visible = (items ?? []).filter((x) => x.isActive || x.id === editing?.id);
		return editing ? visible.findIndex((x) => x.id === editing!.id) : visible.length;
	});
</script>

<PageHeader title="Produk lain" description="Kartu di halaman katalog untuk produk selain kelas. Perubahan tampil di situs paling lambat sekitar 1 menit.">
	{#snippet actions()}
		<Button disabled={!items} onclick={() => openForm(null)}><PlusIcon /> Produk</Button>
	{/snippet}
</PageHeader>

{#if error}
	<ErrorAlert {error} />
{:else if !items}
	<Skeleton class="h-64 w-full" />
{:else if items.length === 0}
	<Empty.Root class="border border-dashed">
		<Empty.Header>
			<Empty.Media variant="icon"><ShoppingBagIcon /></Empty.Media>
			<Empty.Title>Belum ada produk</Empty.Title>
			<Empty.Description>Bagian "Produk lain" di katalog tersembunyi sampai ada produk yang tampil.</Empty.Description>
		</Empty.Header>
		<Empty.Content><Button onclick={() => openForm(null)}><PlusIcon /> Produk</Button></Empty.Content>
	</Empty.Root>
{:else}
	<Card.Root class="py-0">
		<ul class="divide-border divide-y">
			{#each items as p, i (p.id)}
				{@const Icon = otherProductIcon(p.icon)}
				<li class="flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-4">
					<MoveButtons index={i} count={items.length} label={p.title} onmove={(by) => reorder(items!, i, by, '/admin/other-products/order', (l) => (items = l))} />
					<span class="bg-muted grid size-10 shrink-0 place-items-center rounded-lg"><Icon class="size-4" /></span>
					<div class="min-w-40 flex-1">
						<p class="font-medium break-words">{p.title}</p>
						<p class="text-muted-foreground flex flex-wrap items-center gap-1.5 text-xs break-all">
							<Badge variant="outline" class="font-normal">{KIND_LABEL[p.kind ?? 'LINK']}</Badge>
							{#if p.kind && p.kind !== 'LINK'}
								/produk/{p.slug}{#if p.kind === 'DOWNLOAD'}&nbsp;· {p._count?.files ?? 0} file{/if}{#if p._count?.purchases}&nbsp;· {p._count.purchases} pembeli{/if}
							{:else}
								{p.href ?? 'Belum ada tautan, tampil "Segera hadir"'}
							{/if}
						</p>
					</div>
					<div class="text-right tabular-nums">
						{#if p.compareAtPrice}<p class="text-muted-foreground text-xs line-through">{rupiah(p.compareAtPrice)}</p>{/if}
						<p class="text-sm font-medium">
							{#if p.startsFrom}<span class="text-muted-foreground text-xs font-normal">mulai</span>{/if}
							{rupiah(p.price)}
						</p>
					</div>
					<div class="flex items-center gap-2">
						<Badge variant={p.isActive ? 'default' : 'secondary'}>{p.isActive ? 'Tampil' : 'Disembunyikan'}</Badge>
						<Switch checked={p.isActive} onCheckedChange={(v) => toggle(p, v)} aria-label="Tampilkan {p.title}" />
					</div>
					<div class="flex items-center">
						{#if p.kind && p.kind !== 'LINK'}
							<Button size="sm" variant="outline" href="/admin/other-products/{p.id}" aria-label="Kelola {p.title}">Kelola</Button>
						{/if}
						<Button size="sm" variant="ghost" onclick={() => openForm(p)} aria-label="Ubah {p.title}">Ubah</Button>
						<ConfirmDelete title="Hapus {p.title}" icon ondelete={() => remove(p)} />
					</div>
				</li>
			{/each}
		</ul>
	</Card.Root>
{/if}

<Dialog.Root bind:open={formOpen}>
	<Dialog.Content class="max-h-[90svh] overflow-y-auto sm:max-w-3xl">
		<Dialog.Header><Dialog.Title>{editing ? `Ubah ${editing.title}` : 'Produk baru'}</Dialog.Title></Dialog.Header>
		<div class="grid gap-6 sm:grid-cols-[1fr_16rem]">
			<form id="other-form" onsubmit={submit} novalidate>
				<Field.Group>
					{#if formError}<ErrorAlert error={formError} />{/if}
					<Field.Field>
						<Field.Label for="o-kind">Jenis</Field.Label>
						<Select.Root type="single" bind:value={f.kind} disabled={!!editing?._count?.orderItems || !!editing?._count?.purchases}>
							<Select.Trigger id="o-kind" class="w-full">{KINDS.find((k) => k.value === f.kind)?.label}</Select.Trigger>
							<Select.Content>
								{#each KINDS as k (k.value)}<Select.Item value={k.value} label={k.label} />{/each}
							</Select.Content>
						</Select.Root>
						<Field.Description>
							{KINDS.find((k) => k.value === f.kind)?.hint}
							{#if editing?._count?.orderItems || editing?._count?.purchases}Jenis tidak bisa diubah setelah ada pembelian.{/if}
						</Field.Description>
					</Field.Field>
					<Field.Field data-invalid={!!shown.title || undefined}>
						<Field.Label for="o-title">Nama produk</Field.Label>
						<Input id="o-title" bind:value={f.title} maxlength={80} placeholder="Paket SFX Ngedit" aria-invalid={!!shown.title || undefined} />
						{#if shown.title}<Field.Error>{shown.title}</Field.Error>{/if}
					</Field.Field>
					{#if sold}
						<Field.Field data-invalid={!!shown.slug || undefined}>
							<Field.Label for="o-slug">Slug</Field.Label>
							<InputGroup.Root>
								<InputGroup.Addon><InputGroup.Text>/produk/</InputGroup.Text></InputGroup.Addon>
								<InputGroup.Input id="o-slug" bind:value={f.slug} oninput={() => (slugTouched = true)} maxlength={80} aria-invalid={!!shown.slug || undefined} />
							</InputGroup.Root>
							{#if shown.slug}<Field.Error>{shown.slug}</Field.Error>{/if}
						</Field.Field>
						<Field.Field data-invalid={!!shown.coverUrl || undefined}>
							<Field.Label for="o-cover">URL gambar sampul</Field.Label>
							<Input id="o-cover" bind:value={f.coverUrl} placeholder="https://…" aria-invalid={!!shown.coverUrl || undefined} />
							{#if shown.coverUrl}<Field.Error>{shown.coverUrl}</Field.Error>{:else}<Field.Description>Opsional; tampil di halaman produk.</Field.Description>{/if}
						</Field.Field>
					{/if}
					<Field.Field>
						<Field.Label for="o-desc">Keterangan singkat</Field.Label>
						<Textarea id="o-desc" bind:value={f.description} maxlength={200} rows={2} placeholder="1.824 SFX + 32 musik latar" />
					</Field.Field>
					<div class="grid gap-4 sm:grid-cols-2">
						<Field.Field data-invalid={!!shown.price || undefined}>
							<Field.Label for="o-price">Harga</Field.Label>
							<InputGroup.Root>
								<InputGroup.Addon><InputGroup.Text>Rp</InputGroup.Text></InputGroup.Addon>
								<InputGroup.Input id="o-price" inputmode="numeric" bind:value={f.price} placeholder="99000" aria-invalid={!!shown.price || undefined} />
							</InputGroup.Root>
							{#if shown.price}<Field.Error>{shown.price}</Field.Error>{/if}
						</Field.Field>
						<Field.Field data-invalid={!!shown.compareAt || undefined}>
							<Field.Label for="o-compare">Harga coret</Field.Label>
							<InputGroup.Root>
								<InputGroup.Addon><InputGroup.Text>Rp</InputGroup.Text></InputGroup.Addon>
								<InputGroup.Input id="o-compare" inputmode="numeric" bind:value={f.compareAt} placeholder="Opsional" aria-invalid={!!shown.compareAt || undefined} />
							</InputGroup.Root>
							{#if shown.compareAt}<Field.Error>{shown.compareAt}</Field.Error>{/if}
						</Field.Field>
					</div>
					<Field.Field orientation="horizontal">
						<Switch id="o-from" bind:checked={f.startsFrom} />
						<Field.Label for="o-from">Tulis "mulai" di depan harga</Field.Label>
					</Field.Field>
					{#if !sold}
					<Field.Field data-invalid={!!shown.href || undefined}>
						<Field.Label for="o-href">Tautan beli</Field.Label>
						<Input id="o-href" bind:value={f.href} maxlength={490} placeholder="https://wa.me/62…" aria-invalid={!!shown.href || undefined} />
						{#if shown.href}<Field.Error>{shown.href}</Field.Error>{:else}<Field.Description>WhatsApp, marketplace, atau halaman lain. Kosongkan untuk "Segera hadir".</Field.Description>{/if}
					</Field.Field>
					{/if}
					<Field.Set>
						<Field.Legend variant="label">Ikon</Field.Legend>
						<div class="flex flex-wrap gap-2">
							{#each OTHER_PRODUCT_ICONS as ic (ic.id)}
								<button
									type="button"
									aria-pressed={f.icon === ic.id}
									aria-label={ic.label}
									title={ic.label}
									onclick={() => (f.icon = ic.id)}
									class="border-border hover:border-foreground/40 aria-pressed:bg-primary aria-pressed:text-primary-foreground aria-pressed:border-primary grid size-10 place-items-center rounded-lg border transition-colors"
								>
									<ic.icon class="size-4" />
								</button>
							{/each}
						</div>
					</Field.Set>
					<Field.Field orientation="horizontal">
						<Switch id="o-active" bind:checked={f.isActive} />
						<Field.Label for="o-active">Tampilkan di katalog</Field.Label>
					</Field.Field>
				</Field.Group>
			</form>
			<div class="flex flex-col gap-2">
				<p class="text-muted-foreground text-xs">Tampil di situs</p>
				<div class="flex">
					<OtherProductCard
						preview
						index={previewIndex}
						product={{
							title: f.title.trim() || 'Nama produk',
							description: f.description,
							price: price ?? 0,
							compareAtPrice: compareAt,
							startsFrom: f.startsFrom,
							icon: f.icon,
							kind: f.kind,
							slug: f.slug,
							href
						}}
					/>
				</div>
			</div>
		</div>
		<Dialog.Footer>
			<Dialog.Close>{#snippet child({ props })}<Button variant="outline" {...props}>Batal</Button>{/snippet}</Dialog.Close>
			<Button type="submit" form="other-form" disabled={saving}>{#if saving}<Spinner />{/if} Simpan</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>
