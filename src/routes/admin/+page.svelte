<script lang="ts">
	import { scaleBand } from 'd3-scale';
	import { BarChart } from 'layerchart/svg';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import * as Card from '$lib/components/ui/card/index.js';
	import * as Chart from '$lib/components/ui/chart/index.js';
	import { Skeleton } from '$lib/components/ui/skeleton/index.js';
	import * as Table from '$lib/components/ui/table/index.js';
	import * as ToggleGroup from '$lib/components/ui/toggle-group/index.js';
	import ErrorAlert from '$lib/components/error-alert.svelte';
	import PageHeader from '$lib/components/page-header.svelte';
	import OrderStatusBadge from '$lib/components/admin/order-status-badge.svelte';
	import { api } from '$lib/api.js';
	import { date, rupiah } from '$lib/format.js';
	import type { AdminStats } from '$lib/admin/types.js';
	import type { OrderStatus } from '$lib/types.js';

	/** Sales & members over the last 7 / 30 / 90 days (?days=). Days are counted in the API's timezone (WIB). */
	const RANGES = ['7', '30', '90'];
	const days = $derived(RANGES.includes(page.url.searchParams.get('days') ?? '') ? page.url.searchParams.get('days')! : '30');

	function setDays(v: string) {
		if (!v) return;
		const url = new URL(page.url.href);
		if (v === '30') url.searchParams.delete('days');
		else url.searchParams.set('days', v);
		goto(url, { replace: true, reset: false });
	}

	let stats = $state<AdminStats | null>(null);
	let error = $state<unknown>(null);
	$effect(() => {
		const from = new Date(Date.now() - (Number(days) - 1) * 86_400_000);
		from.setHours(0, 0, 0, 0);
		error = null;
		api<AdminStats>(`/admin/stats?from=${from.toISOString()}&to=${new Date().toISOString()}`).then(
			(s) => (stats = s),
			(err) => (error = err)
		);
	});

	const chartConfig = {
		revenue: { label: 'Omzet', color: 'var(--primary)' }
	} satisfies Chart.ChartConfig;

	const shortDate = (d: string | Date) =>
		new Date(d).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', timeZone: 'UTC' });
	const compact = (n: number) => new Intl.NumberFormat('id-ID', { notation: 'compact' }).format(n);

	const ordersOn = $derived(new Map(stats?.daily.map((d) => [d.date, d.orders]) ?? []));

	const STATUS_ORDER: OrderStatus[] = ['PAID', 'PENDING', 'EXPIRED', 'FAILED', 'REFUNDED'];
</script>

<PageHeader title="Dashboard" description="Ringkasan penjualan dan member.">
	{#snippet actions()}
		<ToggleGroup.Root type="single" variant="outline" size="sm" value={days} onValueChange={setDays} aria-label="Rentang waktu">
			<ToggleGroup.Item value="7">7 hari</ToggleGroup.Item>
			<ToggleGroup.Item value="30">30 hari</ToggleGroup.Item>
			<ToggleGroup.Item value="90">90 hari</ToggleGroup.Item>
		</ToggleGroup.Root>
	{/snippet}
</PageHeader>

{#if error}
	<ErrorAlert {error} />
{:else if !stats}
	<div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
		{#each [1, 2, 3, 4] as i (i)}<Skeleton class="h-32 rounded-xl" />{/each}
	</div>
	<Skeleton class="h-80 rounded-xl" />
{:else}
	<p class="text-muted-foreground -mt-2 text-sm">
		{date(stats.range.from)} – {date(stats.range.to)}
	</p>

	<div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
		<Card.Root>
			<Card.Header>
				<Card.Description>Omzet bersih</Card.Description>
				<Card.Title class="text-2xl tabular-nums">{rupiah(stats.revenue.net)}</Card.Title>
			</Card.Header>
			<Card.Content class="text-muted-foreground text-xs">
				Kotor {rupiah(stats.revenue.gross)}{#if stats.revenue.refunded}&nbsp;· refund {rupiah(stats.revenue.refunded)}{/if}
			</Card.Content>
		</Card.Root>
		<Card.Root>
			<Card.Header>
				<Card.Description>Order lunas</Card.Description>
				<Card.Title class="text-2xl tabular-nums">{stats.orders.paid}</Card.Title>
			</Card.Header>
			<Card.Content class="text-muted-foreground text-xs">
				dari {stats.orders.created} order · konversi {stats.orders.conversionRate.toLocaleString('id-ID')}%
			</Card.Content>
		</Card.Root>
		<Card.Root>
			<Card.Header>
				<Card.Description>Rata-rata order</Card.Description>
				<Card.Title class="text-2xl tabular-nums">{rupiah(stats.orders.averageOrderValue)}</Card.Title>
			</Card.Header>
			<Card.Content class="text-muted-foreground text-xs">Diskon kupon {rupiah(stats.revenue.couponDiscount)}</Card.Content>
		</Card.Root>
		<Card.Root>
			<Card.Header>
				<Card.Description>Pembeli baru</Card.Description>
				<Card.Title class="text-2xl tabular-nums">{stats.users.newBuyers}</Card.Title>
			</Card.Header>
			<Card.Content class="text-muted-foreground text-xs">{stats.users.activeMembers} member aktif belajar</Card.Content>
		</Card.Root>
	</div>

	<Card.Root>
		<Card.Header>
			<Card.Title>Omzet harian</Card.Title>
			<Card.Description>Order lunas per hari (WIB)</Card.Description>
		</Card.Header>
		<Card.Content>
			<Chart.Container config={chartConfig} class="aspect-auto h-64 w-full">
				<BarChart
					data={stats.daily}
					x="date"
					xScale={scaleBand().padding(0.25)}
					series={[{ key: 'revenue', label: 'Omzet', color: chartConfig.revenue.color }]}
					props={{
						bars: { stroke: 'none', rounded: 'top', radius: 4 },
						xAxis: {
							format: (d: string) => shortDate(d),
							ticks: (scale: { domain: () => string[] }) => {
								const all = scale.domain();
								const step = Math.ceil(all.length / 7);
								return all.filter((_, i) => i % step === 0);
							}
						},
						yAxis: { format: (v: number) => compact(v) }
					}}
				>
					{#snippet tooltip()}
						<Chart.Tooltip
							labelFormatter={(d: string) => `${shortDate(d)} · ${ordersOn.get(d) ?? 0} order lunas`}
						>
							{#snippet formatter({ value })}
								<div class="flex w-full items-center justify-between gap-4">
									<span class="text-muted-foreground">Omzet</span>
									<span class="font-medium tabular-nums">{rupiah(Number(value))}</span>
								</div>
							{/snippet}
						</Chart.Tooltip>
					{/snippet}
				</BarChart>
			</Chart.Container>
		</Card.Content>
	</Card.Root>

	<div class="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
		<Card.Root class="min-w-0">
			<Card.Header><Card.Title>Kelas terlaris</Card.Title></Card.Header>
			<Card.Content class="overflow-x-auto">
				{#if stats.topProducts.length === 0}
					<p class="text-muted-foreground text-sm">Belum ada penjualan di rentang ini.</p>
				{:else}
					<Table.Root class="min-w-md">
						<Table.Header>
							<Table.Row>
								<Table.Head>Kelas</Table.Head>
								<Table.Head class="text-right">Order</Table.Head>
								<Table.Head class="text-right">Omzet</Table.Head>
							</Table.Row>
						</Table.Header>
						<Table.Body>
							{#each stats.topProducts as p (p.slug)}
								<Table.Row>
									<Table.Cell class="max-w-64 truncate">{p.title}</Table.Cell>
									<Table.Cell class="text-right tabular-nums">{p.orders}</Table.Cell>
									<Table.Cell class="text-right tabular-nums">{rupiah(p.revenue)}</Table.Cell>
								</Table.Row>
							{/each}
						</Table.Body>
					</Table.Root>
				{/if}
			</Card.Content>
		</Card.Root>
		<Card.Root>
			<Card.Header>
				<Card.Title>Status order</Card.Title>
				<Card.Description>{stats.orders.created} order dibuat</Card.Description>
			</Card.Header>
			<Card.Content class="flex flex-col gap-2">
				{#each STATUS_ORDER as s (s)}
					<a
						href="/admin/orders?status={s}"
						class="hover:bg-muted/60 -mx-2 flex items-center justify-between rounded-md px-2 py-1.5"
					>
						<OrderStatusBadge status={s} />
						<span class="font-medium tabular-nums">{stats.orders.byStatus[s] ?? 0}</span>
					</a>
				{/each}
			</Card.Content>
		</Card.Root>
	</div>
{/if}
