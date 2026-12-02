<script lang="ts">
	import ReceiptIcon from '@lucide/svelte/icons/receipt';
	import SearchIcon from '@lucide/svelte/icons/search';
	import XIcon from '@lucide/svelte/icons/x';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import * as Empty from '$lib/components/ui/empty/index.js';
	import { Input } from '$lib/components/ui/input/index.js';
	import * as InputGroup from '$lib/components/ui/input-group/index.js';
	import * as Item from '$lib/components/ui/item/index.js';
	import * as Select from '$lib/components/ui/select/index.js';
	import { Skeleton } from '$lib/components/ui/skeleton/index.js';
	import * as Table from '$lib/components/ui/table/index.js';
	import ErrorAlert from '$lib/components/error-alert.svelte';
	import PageHeader from '$lib/components/page-header.svelte';
	import OrderStatusBadge from '$lib/components/admin/order-status-badge.svelte';
	import Pager from '$lib/components/admin/pager.svelte';
	import { api } from '$lib/api.js';
	import { dateTime, rupiah } from '$lib/format.js';
	import type { AdminOrderRow, AdminProduct, Paged } from '$lib/admin/types.js';
	import type { OrderStatus } from '$lib/types.js';

	/** Orders, filtered through the URL (?status=&q=&product=&from=&to=&page=) so a view can be shared. */
	const STATUSES: { value: OrderStatus; label: string }[] = [
		{ value: 'PENDING', label: 'Menunggu pembayaran' },
		{ value: 'PAID', label: 'Lunas' },
		{ value: 'EXPIRED', label: 'Kedaluwarsa' },
		{ value: 'FAILED', label: 'Gagal' },
		{ value: 'REFUNDED', label: 'Dikembalikan' }
	];

	/** Select value for "no filter" (an empty value can't be selected) */
	const ALL = 'all';

	const params = $derived(page.url.searchParams);
	const status = $derived(params.get('status') ?? '');
	const product = $derived(params.get('product') ?? '');
	const from = $derived(params.get('from') ?? '');
	const to = $derived(params.get('to') ?? '');
	const pageNo = $derived(Math.max(1, Number(params.get('page')) || 1));
	/** ?affiliate=<userId>: orders a creator brought in (from Admin → Afiliasi) */
	const affiliate = $derived(params.get('affiliate') ?? '');

	function setParams(changes: Record<string, string>, keepPage = false) {
		const url = new URL(page.url.href);
		for (const [k, v] of Object.entries(changes)) {
			if (v) url.searchParams.set(k, v);
			else url.searchParams.delete(k);
		}
		if (!keepPage) url.searchParams.delete('page');
		goto(url, { replace: true, reset: false });
	}

	// Search box: applied after typing pauses
	let query = $state(page.url.searchParams.get('q') ?? '');
	let timer: ReturnType<typeof setTimeout> | undefined;
	function onSearch() {
		clearTimeout(timer);
		timer = setTimeout(() => setParams({ q: query.trim() }), 350);
	}

	// Only feeds the class filter: without it the list still works
	const products = api<AdminProduct[]>('/admin/products').catch(() => [] as AdminProduct[]);

	let data = $state<(Paged<AdminOrderRow> & { paidRevenue: number }) | null>(null);
	let error = $state<unknown>(null);
	$effect(() => {
		const qs = new URLSearchParams({ page: String(pageNo), pageSize: '20' });
		if (status) qs.set('status', status);
		if (params.get('q')) qs.set('search', params.get('q')!);
		if (product) qs.set('productId', product);
		if (affiliate) qs.set('affiliateUserId', affiliate);
		if (from) qs.set('from', from);
		// `to` is a date: include the whole day
		if (to) qs.set('to', `${to}T23:59:59.999`);
		error = null;
		api<Paged<AdminOrderRow> & { paidRevenue: number }>(`/admin/orders?${qs}`).then(
			(d) => (data = d),
			(err) => (error = err)
		);
	});

	const filtered = $derived(!!(status || product || from || to || affiliate || params.get('q')));
	const affiliateName = $derived(data?.items.find((o) => o.affiliate?.id === affiliate)?.affiliate?.name ?? 'afiliasi terpilih');
	const products_ = (o: AdminOrderRow) => o.items.map((i) => (i.product ? `${i.product.title} (${i.planCode})` : (i.title ?? '-'))).join(', ');
</script>

<PageHeader title="Order" description="Pantau pembayaran, cek status ke DOKU, dan catat refund." />

<Card.Root>
	<Card.Content class="flex flex-col gap-3 md:flex-row md:flex-wrap md:items-end">
		<InputGroup.Root class="md:w-72">
			<InputGroup.Input placeholder="No. order, email, atau nama" bind:value={query} oninput={onSearch} aria-label="Cari order" />
			<InputGroup.Addon><SearchIcon /></InputGroup.Addon>
		</InputGroup.Root>
		<Select.Root type="single" value={status || ALL} onValueChange={(v) => setParams({ status: v === ALL ? '' : v })}>
			<Select.Trigger class="md:w-52" aria-label="Status">
				{STATUSES.find((s) => s.value === status)?.label ?? 'Semua status'}
			</Select.Trigger>
			<Select.Content>
				<Select.Item value={ALL} label="Semua status" />
				{#each STATUSES as s (s.value)}<Select.Item value={s.value} label={s.label} />{/each}
			</Select.Content>
		</Select.Root>
		{#await products then list}
			<Select.Root type="single" value={product || ALL} onValueChange={(v) => setParams({ product: v === ALL ? '' : v })}>
				<Select.Trigger class="md:w-64" aria-label="Kelas">
					<span class="truncate">{list.find((p) => p.id === product)?.title ?? 'Semua kelas'}</span>
				</Select.Trigger>
				<Select.Content>
					<Select.Item value={ALL} label="Semua kelas" />
					{#each list as p (p.id)}<Select.Item value={p.id} label={p.title} />{/each}
				</Select.Content>
			</Select.Root>
		{/await}
		<div class="flex items-center gap-2">
			<Input type="date" class="w-auto" value={from} onchange={(e) => setParams({ from: e.currentTarget.value })} aria-label="Dari tanggal" />
			<span class="text-muted-foreground text-sm">–</span>
			<Input type="date" class="w-auto" value={to} onchange={(e) => setParams({ to: e.currentTarget.value })} aria-label="Sampai tanggal" />
		</div>
		{#if affiliate}
			<Badge variant="secondary" class="h-9 gap-1.5 px-3">
				Afiliasi: {affiliateName}
				<button type="button" class="hover:text-foreground -mr-1 rounded-full" aria-label="Hapus filter afiliasi" onclick={() => setParams({ affiliate: '' })}>
					<XIcon class="size-3.5" />
				</button>
			</Badge>
		{/if}
		{#if filtered}
			<Button variant="ghost" onclick={() => ((query = ''), setParams({ status: '', product: '', from: '', to: '', affiliate: '', q: '' }))}>Reset</Button>
		{/if}
	</Card.Content>
</Card.Root>

{#if error}
	<ErrorAlert {error} />
{:else if !data}
	<Skeleton class="h-96 w-full" />
{:else}
	<div class="flex flex-wrap gap-x-6 gap-y-1 text-sm">
		<span><span class="text-muted-foreground">Order:</span> <span class="font-medium tabular-nums">{data.total}</span></span>
		<span>
			<span class="text-muted-foreground">Omzet lunas{filtered ? ' (sesuai filter)' : ''}:</span>
			<span class="font-medium tabular-nums">{rupiah(data.paidRevenue)}</span>
		</span>
	</div>

	{#if data.items.length === 0}
		<Empty.Root class="border border-dashed">
			<Empty.Header>
				<Empty.Media variant="icon"><ReceiptIcon /></Empty.Media>
				<Empty.Title>{filtered ? 'Tidak ada order yang cocok' : 'Belum ada order'}</Empty.Title>
			</Empty.Header>
		</Empty.Root>
	{:else}
		<!-- Phones: stacked list -->
		<Item.Group class="gap-3 md:hidden">
			{#each data.items as o (o.id)}
				<Item.Root variant="outline">
					{#snippet child({ props })}
						<a href="/admin/orders/{o.id}" {...props} class="{props.class} flex-col items-stretch gap-2">
							<div class="flex items-start justify-between gap-2">
								<Item.Title class="line-clamp-2">{o.buyerName}</Item.Title>
								<span class="font-medium tabular-nums">{rupiah(o.total)}</span>
							</div>
							<Item.Description class="text-xs break-all">{o.orderNo} · {dateTime(o.createdAt)}</Item.Description>
							<Item.Description class="line-clamp-1 text-xs">{products_(o)}</Item.Description>
							{#if o.affiliate}<Item.Description class="line-clamp-1 text-xs">Afiliasi {o.affiliate.name} · komisi {rupiah(o.affiliateCommission ?? 0)}</Item.Description>{/if}
							<div><OrderStatusBadge status={o.status} /></div>
						</a>
					{/snippet}
				</Item.Root>
			{/each}
		</Item.Group>

		<Card.Root class="hidden py-0 md:flex">
			<Table.Root>
				<Table.Header>
					<Table.Row>
						<Table.Head>Order</Table.Head>
						<Table.Head>Pembeli</Table.Head>
						<Table.Head>Kelas</Table.Head>
						<Table.Head>Status</Table.Head>
						<Table.Head class="text-right">Total</Table.Head>
					</Table.Row>
				</Table.Header>
				<Table.Body>
					{#each data.items as o (o.id)}
						<Table.Row class="cursor-pointer" onclick={() => goto(`/admin/orders/${o.id}`)}>
							<Table.Cell>
								<a href="/admin/orders/{o.id}" class="font-medium hover:underline">{o.orderNo}</a>
								<div class="text-muted-foreground text-xs">{dateTime(o.createdAt)}</div>
							</Table.Cell>
							<Table.Cell>
								<div class="max-w-56 truncate">{o.buyerName}</div>
								<div class="text-muted-foreground max-w-56 truncate text-xs">{o.buyerEmail}</div>
							</Table.Cell>
							<Table.Cell><div class="max-w-64 truncate">{products_(o)}</div></Table.Cell>
							<Table.Cell><OrderStatusBadge status={o.status} /></Table.Cell>
							<Table.Cell class="text-right font-medium tabular-nums">
								{rupiah(o.total)}
								{#if o.discount}<div class="text-muted-foreground text-xs font-normal">diskon {rupiah(o.discount)}</div>{/if}
								{#if o.affiliate}
									<div class="text-muted-foreground max-w-48 truncate text-xs font-normal">
										komisi {rupiah(o.affiliateCommission ?? 0)} · {o.affiliate.name}
									</div>
								{/if}
							</Table.Cell>
						</Table.Row>
					{/each}
				</Table.Body>
			</Table.Root>
		</Card.Root>

		<Pager page={data.page} totalPages={data.totalPages} onPage={(p) => setParams({ page: p > 1 ? String(p) : '' }, true)} />
	{/if}
{/if}
