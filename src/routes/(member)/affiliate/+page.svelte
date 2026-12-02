<script lang="ts">
	import { onMount } from 'svelte';
	import { api } from '$lib/api.js';
	import { auth } from '$lib/auth.svelte.js';
	import PageHeader from '$lib/components/page-header.svelte';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Card from '$lib/components/ui/card/index.js';

	type Order = { orderNo: string; status: string; total: number; createdAt: string; paidAt: string | null };
	type Coupon = { id: string; code: string; affiliateName: string | null; commissionPercent: number; isActive: boolean; paidCount: number; paidRevenue: number; commissionDue: number; orders: Order[] };
	let coupons = $state<Coupon[] | null>(null);
	let error = $state('');
	const rupiah = (v: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(v);
	const totalSales = $derived(coupons?.reduce((n, c) => n + c.paidCount, 0) ?? 0);
	const revenue = $derived(coupons?.reduce((n, c) => n + c.paidRevenue, 0) ?? 0);
	const commission = $derived(coupons?.reduce((n, c) => n + c.commissionDue, 0) ?? 0);
	onMount(() => { api<{ coupons: Coupon[] }>('/affiliate/me').then((r) => coupons = r.coupons).catch((e) => error = e.message); });
	async function copy(code: string) {
		const url = new URL('/lp/', location.origin); url.searchParams.set('coupon', code);
		await navigator.clipboard.writeText(url.toString());
	}
</script>

<div class="flex flex-col gap-6">
	<PageHeader title="Dashboard affiliate" description="Pantau voucher, transaksi lunas, dan estimasi komisi dari kampanyemu." />
	{#if error}<Card.Root><Card.Content class="p-6 text-destructive">{error}</Card.Content></Card.Root>
	{:else if !coupons}<div class="grid gap-4 sm:grid-cols-3"><Card.Root><Card.Content class="p-6">Memuat laporan…</Card.Content></Card.Root></div>
	{:else}
		<div class="grid gap-4 sm:grid-cols-3">
			{#each [{ label: 'Pembelian lunas', value: totalSales }, { label: 'Omzet teratribusi', value: revenue }, { label: 'Estimasi komisi', value: commission }] as stat}
				<Card.Root><Card.Header><Card.Title class="text-sm text-muted-foreground">{stat.label}</Card.Title></Card.Header><Card.Content class="text-2xl font-semibold">{typeof stat.value === 'number' && stat.label === 'Pembelian lunas' ? stat.value : rupiah(stat.value)}</Card.Content></Card.Root>
			{/each}
		</div>
		{#if !coupons.length}<Card.Root><Card.Content class="p-8 text-center">Belum ada voucher yang terhubung ke akunmu. Hubungi admin untuk mengaktifkan voucher affiliate.</Card.Content></Card.Root>{/if}
		{#each coupons as c}
			<Card.Root>
				<Card.Header class="flex flex-row items-start justify-between gap-3"><div><Card.Title>{c.affiliateName || 'Voucher affiliate'}</Card.Title><p class="mt-1 text-sm text-muted-foreground">Kode <span class="font-mono font-semibold text-foreground">{c.code}</span> · komisi {c.commissionPercent}%</p></div><Button variant="outline" onclick={() => copy(c.code)}>Salin link promo</Button></Card.Header>
				<Card.Content class="grid gap-4 sm:grid-cols-3"><div><p class="text-xs text-muted-foreground">Terjual lunas</p><p class="text-lg font-semibold">{c.paidCount}</p></div><div><p class="text-xs text-muted-foreground">Omzet bersih lunas</p><p class="text-lg font-semibold">{rupiah(c.paidRevenue)}</p></div><div><p class="text-xs text-muted-foreground">Estimasi komisi</p><p class="text-lg font-semibold">{rupiah(c.commissionDue)}</p></div></Card.Content>
				{#if c.orders.length}<div class="overflow-x-auto border-t"><table class="w-full text-sm"><thead><tr class="text-left text-muted-foreground"><th class="p-3">Order</th><th class="p-3">Tanggal</th><th class="p-3">Status</th><th class="p-3 text-right">Nilai</th></tr></thead><tbody>{#each c.orders as o}<tr class="border-t"><td class="p-3 font-mono">{o.orderNo}</td><td class="p-3">{new Date(o.createdAt).toLocaleDateString('id-ID')}</td><td class="p-3">{o.status === 'PAID' ? 'Lunas' : o.status === 'REFUNDED' ? 'Refund' : 'Belum lunas'}</td><td class="p-3 text-right">{rupiah(o.total)}</td></tr>{/each}</tbody></table></div>{/if}
			</Card.Root>
		{/each}
		<p class="text-xs text-muted-foreground">Komisi dihitung dari transaksi lunas setelah diskon. Refund tidak dihitung. Pencairan dicatat terpisah oleh admin.</p>
	{/if}
</div>
