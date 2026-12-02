<script lang="ts">
	import BadgePercentIcon from '@lucide/svelte/icons/badge-percent';
	import ListIcon from '@lucide/svelte/icons/list';
	import ReceiptIcon from '@lucide/svelte/icons/receipt';
	import WalletIcon from '@lucide/svelte/icons/wallet';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import * as Empty from '$lib/components/ui/empty/index.js';
	import * as Select from '$lib/components/ui/select/index.js';
	import { Skeleton } from '$lib/components/ui/skeleton/index.js';
	import * as Table from '$lib/components/ui/table/index.js';
	import * as Tabs from '$lib/components/ui/tabs/index.js';
	import CopyButton from '$lib/components/copy-button.svelte';
	import ErrorAlert from '$lib/components/error-alert.svelte';
	import PageHeader from '$lib/components/page-header.svelte';
	import Pager from '$lib/components/admin/pager.svelte';
	import { api } from '$lib/api.js';
	import { date, ORDER_STATUS, rupiah } from '$lib/format.js';
	import { referralLink } from '$lib/referral.js';
	import type { Paged } from '$lib/admin/types.js';
	import type { AffiliateDashboard, AffiliateOrder, AffiliatePayout } from '$lib/types.js';

	/**
	 * Creator dashboard: commission balance (earned, paid out, still due), their coupons with a promo
	 * link, every commission-earning order (paged, per coupon), and the payouts the admin recorded.
	 * No buyer data is ever shown.
	 */
	let dash = $state<AffiliateDashboard | null>(null);
	let error = $state<unknown>(null);
	api<AffiliateDashboard>('/affiliate/me').then(
		(d) => (dash = d),
		(err) => (error = err)
	);

	let tab = $state('kupon');

	// ── orders (paged; optional coupon filter) ──
	const ALL = 'all';
	let couponFilter = $state(ALL);
	let pageNo = $state(1);
	let orders = $state<Paged<AffiliateOrder> | null>(null);
	let ordersError = $state<unknown>(null);
	$effect(() => {
		if (tab !== 'order') return;
		const qs = new URLSearchParams({ page: String(pageNo), pageSize: '20' });
		if (couponFilter !== ALL) qs.set('couponId', couponFilter);
		orders = null;
		ordersError = null;
		api<Paged<AffiliateOrder>>(`/affiliate/me/orders?${qs}`).then(
			(r) => (orders = r),
			(err) => (ordersError = err)
		);
	});
	function showOrders(couponId: string) {
		couponFilter = couponId;
		pageNo = 1;
		tab = 'order';
	}

	// ── payouts (loaded when the tab first opens) ──
	let payouts = $state<AffiliatePayout[] | null>(null);
	let payoutsError = $state<unknown>(null);
	$effect(() => {
		if (tab !== 'pencairan' || payouts) return;
		api<AffiliatePayout[]>('/affiliate/me/payouts').then(
			(r) => (payouts = r),
			(err) => (payoutsError = err)
		);
	});

	const promoLink = (code: string) => referralLink(code);
	const couponCode = (id: string | null) => dash?.coupons.find((c) => c.id === id)?.code ?? '-';
	const totals = $derived({
		sold: dash?.coupons.reduce((n, c) => n + c.paidCount, 0) ?? 0,
		revenue: dash?.coupons.reduce((n, c) => n + c.paidRevenue, 0) ?? 0
	});
</script>

<div class="flex flex-col gap-6">
	<PageHeader title="Dashboard afiliasi" description="Kupon kamu, penjualan yang tercatat, dan komisi yang sudah atau belum dibayar." />

	<ErrorAlert {error} />

	{#if !dash && !error}
		<div class="grid gap-4 sm:grid-cols-3">
			{#each [0, 1, 2] as i (i)}<Skeleton class="h-28 rounded-xl" />{/each}
		</div>
		<Skeleton class="h-64 rounded-xl" />
	{:else if dash}
		<!-- Balance -->
		<div class="grid gap-4 sm:grid-cols-3">
			<Card.Root>
				<Card.Header>
					<Card.Description>Komisi didapat</Card.Description>
					<Card.Title class="text-2xl tabular-nums">{rupiah(dash.summary.earned)}</Card.Title>
				</Card.Header>
				<Card.Content class="text-muted-foreground text-xs">{totals.sold} penjualan lunas · omzet {rupiah(totals.revenue)}</Card.Content>
			</Card.Root>
			<Card.Root>
				<Card.Header>
					<Card.Description>Sudah dibayar</Card.Description>
					<Card.Title class="text-2xl tabular-nums">{rupiah(dash.summary.paid)}</Card.Title>
				</Card.Header>
				<Card.Content class="text-muted-foreground text-xs">Dicatat admin setiap transfer</Card.Content>
			</Card.Root>
			<Card.Root class={dash.summary.due > 0 ? 'border-primary/40' : ''}>
				<Card.Header>
					<Card.Description>Belum dibayar</Card.Description>
					<Card.Title class="text-2xl tabular-nums {dash.summary.due < 0 ? 'text-destructive' : ''}">{rupiah(dash.summary.due)}</Card.Title>
				</Card.Header>
				<Card.Content class="text-muted-foreground text-xs">
					{dash.summary.due < 0 ? 'Minus karena ada refund setelah komisi dibayar; dipotong dari komisi berikutnya.' : 'Akan ditransfer oleh admin'}
				</Card.Content>
			</Card.Root>
		</div>

		<Tabs.Root bind:value={tab}>
			<Tabs.List>
				<Tabs.Trigger value="kupon"><BadgePercentIcon /> Kupon</Tabs.Trigger>
				<Tabs.Trigger value="order"><ReceiptIcon /> Order</Tabs.Trigger>
				<Tabs.Trigger value="pencairan"><WalletIcon /> Pencairan</Tabs.Trigger>
			</Tabs.List>

			<!-- Coupons -->
			<Tabs.Content value="kupon" class="mt-4 flex flex-col gap-4">
				{#if !dash.coupons.length}
					<Empty.Root class="border border-dashed">
						<Empty.Header>
							<Empty.Media variant="icon"><BadgePercentIcon /></Empty.Media>
							<Empty.Title>Belum ada kupon</Empty.Title>
							<Empty.Description>Belum ada kupon yang terhubung ke akunmu. Hubungi admin untuk mengaktifkannya.</Empty.Description>
						</Empty.Header>
					</Empty.Root>
				{/if}
				{#each dash.coupons as c (c.id)}
					<Card.Root>
						<Card.Header>
							<Card.Title class="flex flex-wrap items-center gap-2">
								<span class="font-mono">{c.code}</span>
								<Badge variant={c.isActive ? 'outline' : 'secondary'}>{c.isActive ? 'Aktif' : 'Nonaktif'}</Badge>
							</Card.Title>
							<Card.Description>{c.affiliateName ? `${c.affiliateName} · ` : ''}komisi {c.commissionPercent}% dari nilai order setelah diskon</Card.Description>
							<Card.Action>
								<CopyButton value={promoLink(c.code)} label="Salin link promo" />
							</Card.Action>
						</Card.Header>
						<Card.Content class="grid gap-4 sm:grid-cols-3">
							<div>
								<p class="text-muted-foreground text-xs">Terjual lunas</p>
								<p class="text-lg font-semibold tabular-nums">{c.paidCount}</p>
							</div>
							<div>
								<p class="text-muted-foreground text-xs">Omzet lunas</p>
								<p class="text-lg font-semibold tabular-nums">{rupiah(c.paidRevenue)}</p>
							</div>
							<div>
								<p class="text-muted-foreground text-xs">Komisi didapat</p>
								<p class="text-lg font-semibold tabular-nums">{rupiah(c.commissionDue)}</p>
							</div>
						</Card.Content>
						{#if c.orders.length}
							<Card.Footer class="border-t">
								<Button variant="ghost" size="sm" class="-ml-2" onclick={() => showOrders(c.id)}>
									<ListIcon /> Lihat order kupon ini
								</Button>
							</Card.Footer>
						{/if}
					</Card.Root>
				{/each}
			</Tabs.Content>

			<!-- Orders -->
			<Tabs.Content value="order" class="mt-4 flex flex-col gap-4">
				{#if dash.coupons.length > 1}
					<Select.Root type="single" bind:value={couponFilter} onValueChange={() => (pageNo = 1)}>
						<Select.Trigger class="w-full sm:w-64" aria-label="Kupon">
							{couponFilter === ALL ? 'Semua kupon' : couponCode(couponFilter)}
						</Select.Trigger>
						<Select.Content>
							<Select.Item value={ALL} label="Semua kupon" />
							{#each dash.coupons as c (c.id)}<Select.Item value={c.id} label={c.code} />{/each}
						</Select.Content>
					</Select.Root>
				{/if}
				<ErrorAlert error={ordersError} />
				{#if !orders && !ordersError}
					<Skeleton class="h-48 rounded-xl" />
				{:else if orders && !orders.items.length}
					<Empty.Root class="border border-dashed">
						<Empty.Header>
							<Empty.Media variant="icon"><ReceiptIcon /></Empty.Media>
							<Empty.Title>Belum ada penjualan</Empty.Title>
							<Empty.Description>Order yang lunas dengan kupon kamu muncul di sini.</Empty.Description>
						</Empty.Header>
					</Empty.Root>
				{:else if orders}
					<div class="overflow-hidden rounded-xl border">
						<Table.Root>
							<Table.Header>
								<Table.Row>
									<Table.Head>Order</Table.Head>
									<Table.Head>Terjual</Table.Head>
									<Table.Head>Lunas</Table.Head>
									<Table.Head>Status</Table.Head>
									<Table.Head class="text-right">Nilai</Table.Head>
									<Table.Head class="text-right">Komisi</Table.Head>
								</Table.Row>
							</Table.Header>
							<Table.Body>
								{#each orders.items as o (o.orderNo)}
									<Table.Row>
										<Table.Cell>
											<span class="font-mono text-xs">{o.orderNo}</span>
											{#if dash.coupons.length > 1}<p class="text-muted-foreground text-xs">{couponCode(o.couponId)}</p>{/if}
										</Table.Cell>
										<Table.Cell>
											<div class="max-w-56 truncate">{o.item.title ?? '-'}</div>
											<p class="text-muted-foreground text-xs">{o.item.kind === 'BUNDLE' ? 'Bundel' : o.item.kind === 'OTHER' ? 'Produk lain' : 'Kelas'}</p>
										</Table.Cell>
										<Table.Cell class="text-muted-foreground text-xs">{date(o.paidAt)}</Table.Cell>
										<Table.Cell>
											<Badge variant={o.status === 'PAID' ? 'outline' : 'secondary'}>{ORDER_STATUS[o.status]?.label ?? o.status}</Badge>
										</Table.Cell>
										<Table.Cell class="text-right tabular-nums">{rupiah(o.total)}</Table.Cell>
										<Table.Cell class="text-right font-medium tabular-nums">{rupiah(o.commission)}</Table.Cell>
									</Table.Row>
								{/each}
							</Table.Body>
						</Table.Root>
					</div>
					<Pager page={orders.page} totalPages={orders.totalPages} onPage={(p) => (pageNo = p)} />
				{/if}
			</Tabs.Content>

			<!-- Payouts -->
			<Tabs.Content value="pencairan" class="mt-4 flex flex-col gap-4">
				<ErrorAlert error={payoutsError} />
				{#if !payouts && !payoutsError}
					<Skeleton class="h-32 rounded-xl" />
				{:else if payouts && !payouts.length}
					<Empty.Root class="border border-dashed">
						<Empty.Header>
							<Empty.Media variant="icon"><WalletIcon /></Empty.Media>
							<Empty.Title>Belum ada pencairan</Empty.Title>
							<Empty.Description>Setiap transfer komisi dari admin tercatat di sini.</Empty.Description>
						</Empty.Header>
					</Empty.Root>
				{:else if payouts}
					<div class="overflow-hidden rounded-xl border">
						<Table.Root>
							<Table.Header>
								<Table.Row>
									<Table.Head>Tanggal transfer</Table.Head>
									<Table.Head>Catatan</Table.Head>
									<Table.Head class="text-right">Jumlah</Table.Head>
								</Table.Row>
							</Table.Header>
							<Table.Body>
								{#each payouts as p (p.id)}
									<Table.Row>
										<Table.Cell>{date(p.paidAt)}</Table.Cell>
										<Table.Cell class="text-muted-foreground"><div class="max-w-72 truncate">{p.note ?? '-'}</div></Table.Cell>
										<Table.Cell class="text-right font-medium tabular-nums">{rupiah(p.amount)}</Table.Cell>
									</Table.Row>
								{/each}
							</Table.Body>
						</Table.Root>
					</div>
				{/if}
			</Tabs.Content>
		</Tabs.Root>

		<p class="text-muted-foreground text-xs">
			Komisi dihitung dari order lunas setelah diskon dan dikunci saat order lunas; perubahan persen kupon hanya berlaku untuk penjualan
			berikutnya. Refund mengurangi komisi order itu.
		</p>
	{/if}
</div>
