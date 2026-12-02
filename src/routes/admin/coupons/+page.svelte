<script lang="ts">
	import PlusIcon from '@lucide/svelte/icons/plus';
	import TicketPercentIcon from '@lucide/svelte/icons/ticket-percent';
	import { toast } from 'svelte-sonner';
	import { Badge, type BadgeVariant } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import * as Dialog from '$lib/components/ui/dialog/index.js';
	import * as Empty from '$lib/components/ui/empty/index.js';
	import { Skeleton } from '$lib/components/ui/skeleton/index.js';
	import { Spinner } from '$lib/components/ui/spinner/index.js';
	import { Switch } from '$lib/components/ui/switch/index.js';
	import * as Table from '$lib/components/ui/table/index.js';
	import CopyButton from '$lib/components/copy-button.svelte';
	import ErrorAlert from '$lib/components/error-alert.svelte';
	import PageHeader from '$lib/components/page-header.svelte';
	import ConfirmDelete from '$lib/components/admin/confirm-delete.svelte';
	import CouponForm from '$lib/components/admin/coupon-form.svelte';
	import { api, ApiError } from '$lib/api.js';
	import { rupiah } from '$lib/format.js';
	import { referralLink } from '$lib/referral.js';
	import type { AdminCoupon, AdminProduct } from '$lib/admin/types.js';

	let coupons = $state<AdminCoupon[] | null>(null);
	let products = $state<AdminProduct[]>([]);
	let error = $state<unknown>(null);
	api<AdminCoupon[]>('/admin/coupons').then(
		(c) => (coupons = c),
		(err) => (error = err)
	);
	api<AdminProduct[]>('/admin/products').then(
		(p) => (products = p),
		() => {}
	);

	/** What a buyer would see at checkout right now */
	function statusOf(c: AdminCoupon): { label: string; variant: BadgeVariant } {
		const now = Date.now();
		if (!c.isActive) return { label: 'Nonaktif', variant: 'secondary' };
		if (c.validUntil && Date.parse(c.validUntil) < now) return { label: 'Berakhir', variant: 'secondary' };
		if (c.validFrom && Date.parse(c.validFrom) > now) return { label: 'Terjadwal', variant: 'outline' };
		if (c.maxUses !== null && c.usedCount >= c.maxUses) return { label: 'Habis', variant: 'secondary' };
		return { label: 'Berlaku', variant: 'default' };
	}
	const discount = (c: AdminCoupon) => (c.type === 'PERCENT' ? `${c.value}%` : rupiah(c.value));
	const short = (iso: string) => new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
	const period = (c: AdminCoupon) =>
		c.validFrom || c.validUntil ? `${c.validFrom ? short(c.validFrom) : '…'} – ${c.validUntil ? short(c.validUntil) : '…'}` : 'Tanpa batas';
	function promoLink(c: AdminCoupon) {
		// Affiliate coupons share a referral link: the code is remembered until checkout
		if (c.affiliateUserId) return referralLink(c.code, c.product?.slug);
		const url = new URL('/lp/', location.origin);
		if (c.product) url.searchParams.set('kelas', c.product.slug);
		url.searchParams.set('coupon', c.code);
		return url.href;
	}

	async function toggle(c: AdminCoupon, isActive: boolean) {
		const before = c.isActive;
		c.isActive = isActive;
		try {
			await api(`/admin/coupons/${c.id}`, { method: 'PATCH', body: { isActive } });
		} catch (err) {
			c.isActive = before;
			toast.error(err instanceof Error ? err.message : 'Gagal menyimpan.');
		}
	}

	async function remove(c: AdminCoupon) {
		try {
			await api(`/admin/coupons/${c.id}`, { method: 'DELETE' });
			coupons = coupons!.filter((x) => x.id !== c.id);
			toast.success('Kupon dihapus.');
		} catch (err) {
			toast.error(
				err instanceof ApiError && err.status === 409
					? 'Kupon ini sudah dipakai di order, jadi tidak bisa dihapus. Nonaktifkan saja.'
					: err instanceof Error
						? err.message
						: 'Gagal menghapus kupon.'
			);
		}
	}

	let formOpen = $state(false);
	let editing = $state<AdminCoupon | null>(null);
	let saving = $state(false);
	function saved(c: AdminCoupon) {
		coupons = editing ? coupons!.map((x) => (x.id === c.id ? c : x)) : [c, ...(coupons ?? [])];
		formOpen = false;
		toast.success('Kupon disimpan.');
	}
</script>

<PageHeader title="Kupon" description="Atur diskon dan pantau penjualan dari kode influencer.">
	{#snippet actions()}
		<Button onclick={() => ((editing = null), (formOpen = true))}><PlusIcon /> Kupon</Button>
	{/snippet}
</PageHeader>

{#if error}
	<ErrorAlert {error} />
{:else if !coupons}
	<Skeleton class="h-64 w-full" />
{:else if coupons.length === 0}
	<Empty.Root class="border border-dashed">
		<Empty.Header>
			<Empty.Media variant="icon"><TicketPercentIcon /></Empty.Media>
			<Empty.Title>Belum ada kupon</Empty.Title>
		</Empty.Header>
	</Empty.Root>
{:else}
	<Card.Root class="py-0">
		<Table.Root>
			<Table.Header>
				<Table.Row>
					<Table.Head>Kode</Table.Head>
					<Table.Head>Potongan</Table.Head>
					<Table.Head>Berlaku untuk</Table.Head>
					<Table.Head class="text-right">Dipakai</Table.Head>
					<Table.Head class="text-right">Nilai order lunas</Table.Head>
					<Table.Head>Periode</Table.Head>
					<Table.Head>Status</Table.Head>
					<Table.Head>Aktif</Table.Head>
					<Table.Head></Table.Head>
				</Table.Row>
			</Table.Header>
			<Table.Body>
				{#each coupons as c (c.id)}
					{@const s = statusOf(c)}
					<Table.Row>
						<Table.Cell>
							<div class="flex items-center gap-1">
								<span class="font-mono font-medium">{c.code}</span>
								<CopyButton value={c.code} variant="ghost" size="icon-xs" label="" />
							</div>
							{#if c.affiliateName}
								<p class="text-muted-foreground text-xs">{c.affiliateName}</p>
								<div class="flex items-center gap-1">
									<CopyButton value={promoLink(c)} variant="ghost" size="sm" label="Salin link promo" />
									<a href={promoLink(c)} target="_blank" rel="noopener" class="text-xs underline underline-offset-2">Buka</a>
								</div>
							{/if}
						</Table.Cell>
						<Table.Cell class="tabular-nums">{discount(c)}</Table.Cell>
						<Table.Cell>
							<div class="max-w-56 truncate">{c.product?.title ?? 'Semua kelas'}</div>
							{#if c.appliesTo === 'UPGRADE'}
								<p class="text-muted-foreground truncate text-xs">Upgrade{#if c.requiresBundle}&nbsp;· pembeli {c.requiresBundle.title}{/if}</p>
							{/if}
						</Table.Cell>
						<Table.Cell class="text-right tabular-nums">{c.usedCount}{c.maxUses !== null ? ` / ${c.maxUses}` : ''}</Table.Cell>
						<Table.Cell class="text-right tabular-nums">{rupiah(c.paidRevenue ?? 0)}</Table.Cell>
						<Table.Cell class="text-muted-foreground text-xs">{period(c)}</Table.Cell>
						<Table.Cell><Badge variant={s.variant}>{s.label}</Badge></Table.Cell>
						<Table.Cell>
							<Switch checked={c.isActive} onCheckedChange={(v) => toggle(c, v)} aria-label="Aktifkan {c.code}" />
						</Table.Cell>
						<Table.Cell class="text-right">
							<div class="flex justify-end gap-1">
								<Button size="sm" variant="ghost" onclick={() => ((editing = c), (formOpen = true))}>Ubah</Button>
								<ConfirmDelete title="Hapus kupon {c.code}" description="Kupon yang sudah dipakai di order tidak bisa dihapus." ondelete={() => remove(c)} />
							</div>
						</Table.Cell>
					</Table.Row>
				{/each}
			</Table.Body>
		</Table.Root>
	</Card.Root>
{/if}

<Dialog.Root bind:open={formOpen}>
	<Dialog.Content class="max-h-[90svh] overflow-y-auto sm:max-w-lg">
		<Dialog.Header><Dialog.Title>{editing ? `Ubah ${editing.code}` : 'Kupon baru'}</Dialog.Title></Dialog.Header>
		{#if formOpen}
			<CouponForm coupon={editing} {products} formId="coupon-form" bind:saving onsaved={saved} />
		{/if}
		<Dialog.Footer>
			<Dialog.Close>{#snippet child({ props })}<Button variant="outline" {...props}>Batal</Button>{/snippet}</Dialog.Close>
			<Button type="submit" form="coupon-form" disabled={saving}>{#if saving}<Spinner />{/if} Simpan</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>
