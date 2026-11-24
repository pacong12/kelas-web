<script lang="ts">
	import DownloadIcon from '@lucide/svelte/icons/download';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import { Separator } from '$lib/components/ui/separator/index.js';
	import { Skeleton } from '$lib/components/ui/skeleton/index.js';
	import * as Table from '$lib/components/ui/table/index.js';
	import ErrorAlert from '$lib/components/error-alert.svelte';
	import { api } from '$lib/api.js';
	import { dateTime, rupiah } from '$lib/format.js';
	import { paymentMethodLabel } from '$lib/payment-methods.js';
	import type { Invoice } from '$lib/types.js';

	/**
	 * An invoice for a paid order (buyer or admin endpoint). "Unduh PDF" uses the browser's print dialog:
	 * only the invoice is printed (.print-area), and the document title becomes the PDF's file name.
	 */
	let { endpoint }: { endpoint: string } = $props();

	let invoice = $state<Invoice | null>(null);
	let error = $state<unknown>(null);
	$effect(() => {
		api<Invoice>(endpoint).then(
			(i) => (invoice = i),
			(err) => (error = err)
		);
	});

	const day = (iso: string) => new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
</script>

<!-- The browser offers the title as the PDF's file name -->
<svelte:head><title>{invoice ? `Invoice ${invoice.invoiceNo}` : 'Invoice · framix'}</title></svelte:head>

{#if error}
	<ErrorAlert {error} />
{:else if !invoice}
	<Skeleton class="h-[36rem] w-full max-w-3xl" />
{:else}
	<div class="flex max-w-3xl flex-wrap items-center justify-between gap-3">
		<p class="text-muted-foreground text-sm">Pilih "Simpan sebagai PDF" di jendela cetak untuk mengunduh.</p>
		<Button onclick={() => window.print()}><DownloadIcon /> Unduh PDF</Button>
	</div>

	<Card.Root class="print-area max-w-3xl text-sm">
		<Card.Content class="flex flex-col gap-8">
			<header class="flex flex-wrap items-start justify-between gap-6">
				<div class="flex flex-col gap-1">
					<span class="text-lg font-semibold">{invoice.seller.name}</span>
					{#if invoice.seller.address}<span class="text-muted-foreground max-w-72 whitespace-pre-line">{invoice.seller.address}</span>{/if}
					{#if invoice.seller.email || invoice.seller.phone}
						<span class="text-muted-foreground">{[invoice.seller.email, invoice.seller.phone].filter(Boolean).join(' · ')}</span>
					{/if}
					{#if invoice.seller.taxId}<span class="text-muted-foreground">NPWP {invoice.seller.taxId}</span>{/if}
				</div>
				<div class="flex flex-col items-start gap-1 sm:items-end sm:text-right">
					<span class="text-2xl font-semibold tracking-tight">INVOICE</span>
					<span class="font-mono">{invoice.invoiceNo}</span>
					<span class="text-muted-foreground">Tanggal {day(invoice.issuedAt)}</span>
					<Badge variant={invoice.status === 'PAID' ? 'default' : 'secondary'}>
						{invoice.status === 'PAID' ? 'LUNAS' : 'DIKEMBALIKAN'}
					</Badge>
				</div>
			</header>

			<section class="flex flex-col gap-1">
				<span class="text-muted-foreground text-xs font-medium tracking-wide uppercase">Ditagihkan kepada</span>
				<span class="font-medium">{invoice.buyer.name}</span>
				{#if invoice.buyer.email}<span class="text-muted-foreground">{invoice.buyer.email}</span>{/if}
				{#if invoice.buyer.phone}<span class="text-muted-foreground">{invoice.buyer.phone}</span>{/if}
			</section>

			<Table.Root>
				<Table.Header>
					<Table.Row>
						<Table.Head>Kelas</Table.Head>
						<Table.Head class="text-right">Qty</Table.Head>
						<Table.Head class="text-right">Harga</Table.Head>
						<Table.Head class="text-right">Jumlah</Table.Head>
					</Table.Row>
				</Table.Header>
				<Table.Body>
					{#each invoice.items as item, i (i)}
						<Table.Row>
							<Table.Cell class="whitespace-normal">
								<div class="font-medium">{item.title}</div>
								<div class="text-muted-foreground text-xs">Paket {item.planName}</div>
							</Table.Cell>
							<Table.Cell class="text-right tabular-nums">{item.qty}</Table.Cell>
							<Table.Cell class="text-right tabular-nums">{rupiah(item.unitPrice)}</Table.Cell>
							<Table.Cell class="text-right tabular-nums">{rupiah(item.amount)}</Table.Cell>
						</Table.Row>
					{/each}
				</Table.Body>
			</Table.Root>

			<dl class="ml-auto grid w-full max-w-72 grid-cols-[1fr_auto] gap-x-6 gap-y-1.5">
				<dt class="text-muted-foreground">Subtotal</dt>
				<dd class="text-right tabular-nums">{rupiah(invoice.subtotal)}</dd>
				{#if invoice.discount}
					<dt class="text-muted-foreground">Diskon{#if invoice.coupon}&nbsp;({invoice.coupon.code}){/if}</dt>
					<dd class="text-right tabular-nums">−{rupiah(invoice.discount)}</dd>
				{/if}
				<dt class="border-t pt-2 font-semibold">Total</dt>
				<dd class="border-t pt-2 text-right text-base font-semibold tabular-nums">{rupiah(invoice.total)}</dd>
				{#if invoice.refund}
					<dt class="text-muted-foreground">Dikembalikan {day(invoice.refund.createdAt)}</dt>
					<dd class="text-right tabular-nums">−{rupiah(invoice.refund.amount)}</dd>
				{/if}
			</dl>

			<Separator />

			<section class="grid gap-4 sm:grid-cols-2">
				<div class="flex flex-col gap-1">
					<span class="text-muted-foreground text-xs font-medium tracking-wide uppercase">Pembayaran</span>
					{#if invoice.payment}
						<span>{paymentMethodLabel(invoice.payment.method) ?? '—'}</span>
						{#if invoice.payment.paidAt}<span class="text-muted-foreground">Dibayar {dateTime(invoice.payment.paidAt)}</span>{/if}
						{#if invoice.payment.invoiceNo && invoice.payment.invoiceNo !== invoice.invoiceNo}
							<span class="text-muted-foreground">No. transaksi {invoice.payment.invoiceNo}</span>
						{/if}
					{:else}
						<span>—</span>
					{/if}
				</div>
				{#if invoice.refund?.reason}
					<div class="flex flex-col gap-1">
						<span class="text-muted-foreground text-xs font-medium tracking-wide uppercase">Alasan refund (internal)</span>
						<span>{invoice.refund.reason}</span>
					</div>
				{/if}
			</section>

			<p class="text-muted-foreground text-xs">
				Invoice ini dibuat otomatis dan sah tanpa tanda tangan. Mata uang {invoice.currency}.
			</p>
		</Card.Content>
	</Card.Root>
{/if}
