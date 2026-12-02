<script lang="ts">
	import { Badge, type BadgeVariant } from '$lib/components/ui/badge/index.js';
	import ReceiptIcon from '@lucide/svelte/icons/receipt';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Empty from '$lib/components/ui/empty/index.js';
	import * as Item from '$lib/components/ui/item/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import { Skeleton } from '$lib/components/ui/skeleton/index.js';
	import * as Table from '$lib/components/ui/table/index.js';
	import ErrorAlert from '$lib/components/error-alert.svelte';
	import { api } from '$lib/api.js';
	import { dateTime, rupiah } from '$lib/format.js';
	import { paymentMethodLabel } from '$lib/payment-methods.js';
	import type { MyOrder, OrderStatus } from '$lib/types.js';

	const STATUS: Record<OrderStatus, { label: string; variant: BadgeVariant }> = {
		PENDING: { label: 'Menunggu pembayaran', variant: 'outline' },
		PAID: { label: 'Lunas', variant: 'default' },
		EXPIRED: { label: 'Kedaluwarsa', variant: 'secondary' },
		FAILED: { label: 'Gagal', variant: 'destructive' },
		REFUNDED: { label: 'Dikembalikan', variant: 'secondary' }
	};

	const orders = api<MyOrder[]>('/auth/me/orders');

	/** Our pay page (time left, change method); it opens the buyer's own orders without a token. */
	const payHref = (o: MyOrder) => `/checkout/pay/${encodeURIComponent(o.orderNo)}`;
	const hasInvoice = (o: MyOrder) => o.status === 'PAID' || o.status === 'REFUNDED';
	const invoiceHref = (o: MyOrder) => `/account/orders/${encodeURIComponent(o.orderNo)}/invoice`;
	const title = (o: MyOrder) => o.items.map((i) => i.title ?? i.product?.title ?? '-').join(', ');
	const meta = (o: MyOrder) =>
		[o.orderNo, dateTime(o.createdAt), paymentMethodLabel(o.paymentMethod)].filter(Boolean).join(' · ');
</script>

<Card.Root>
	<Card.Content>
		{#await orders}
			<Skeleton class="h-16 w-full" />
		{:then list}
			{#if list.length === 0}
				<Empty.Root>
					<Empty.Header>
						<Empty.Media variant="icon"><ReceiptIcon /></Empty.Media>
						<Empty.Title>Belum ada pembelian</Empty.Title>
						<Empty.Description>Kelas yang kamu beli akan muncul di sini.</Empty.Description>
					</Empty.Header>
					<Empty.Content><Button href="/courses">Lihat katalog</Button></Empty.Content>
				</Empty.Root>
			{:else}
				<!-- Phones: stacked list (a 4-column table doesn't fit 390px) -->
				<Item.Group class="gap-3 md:hidden">
					{#each list as o (o.orderNo)}
						<Item.Root variant="outline" class="flex-col items-stretch gap-3">
							<Item.Content>
								<Item.Title class="line-clamp-2 leading-snug">{title(o)}</Item.Title>
								<Item.Description class="text-xs break-all">{meta(o)}</Item.Description>
							</Item.Content>
							<div class="flex items-center justify-between gap-2">
								<Badge variant={STATUS[o.status].variant}>{STATUS[o.status].label}</Badge>
								<span class="font-medium tabular-nums">{rupiah(o.total)}</span>
							</div>
							{#if o.status === 'PENDING'}<Button size="sm" href={payHref(o)} class="w-full">Lanjut bayar</Button>{/if}
								{#if hasInvoice(o)}<Button size="sm" variant="outline" href={invoiceHref(o)} class="w-full">Invoice</Button>{/if}
						</Item.Root>
					{/each}
				</Item.Group>

				<Table.Root class="hidden md:table">
					<Table.Header>
						<Table.Row>
							<Table.Head>Kelas</Table.Head>
							<Table.Head>Status</Table.Head>
							<Table.Head class="text-right">Total</Table.Head>
							<Table.Head></Table.Head>
						</Table.Row>
					</Table.Header>
					<Table.Body>
						{#each list as o (o.orderNo)}
							<Table.Row>
								<Table.Cell>
									<div class="font-medium">{title(o)}</div>
									<div class="text-muted-foreground text-xs">{meta(o)}</div>
								</Table.Cell>
								<Table.Cell><Badge variant={STATUS[o.status].variant}>{STATUS[o.status].label}</Badge></Table.Cell>
								<Table.Cell class="text-right font-medium">{rupiah(o.total)}</Table.Cell>
								<Table.Cell class="text-right">
									{#if o.status === 'PENDING'}<Button size="sm" href={payHref(o)}>Lanjut bayar</Button>{/if}
										{#if hasInvoice(o)}<Button size="sm" variant="outline" href={invoiceHref(o)}>Invoice</Button>{/if}
								</Table.Cell>
							</Table.Row>
						{/each}
					</Table.Body>
				</Table.Root>
			{/if}
		{:catch err}
			<ErrorAlert error={err} />
		{/await}
	</Card.Content>
</Card.Root>
