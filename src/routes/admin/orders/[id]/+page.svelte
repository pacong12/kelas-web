<script lang="ts">
	import ArrowLeftIcon from '@lucide/svelte/icons/arrow-left';
	import ExternalLinkIcon from '@lucide/svelte/icons/external-link';
	import RefreshCwIcon from '@lucide/svelte/icons/refresh-cw';
	import UndoIcon from '@lucide/svelte/icons/undo-2';
	import { toast } from 'svelte-sonner';
	import { page } from '$app/state';
	import * as Alert from '$lib/components/ui/alert/index.js';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import * as Collapsible from '$lib/components/ui/collapsible/index.js';
	import * as Dialog from '$lib/components/ui/dialog/index.js';
	import * as Field from '$lib/components/ui/field/index.js';
	import * as InputGroup from '$lib/components/ui/input-group/index.js';
	import { Skeleton } from '$lib/components/ui/skeleton/index.js';
	import { Spinner } from '$lib/components/ui/spinner/index.js';
	import * as Table from '$lib/components/ui/table/index.js';
	import { Textarea } from '$lib/components/ui/textarea/index.js';
	import CopyButton from '$lib/components/copy-button.svelte';
	import ErrorAlert from '$lib/components/error-alert.svelte';
	import OrderStatusBadge from '$lib/components/admin/order-status-badge.svelte';
	import { api } from '$lib/api.js';
	import { dateTime, rupiah } from '$lib/format.js';
	import { paymentMethodLabel } from '$lib/payment-methods.js';
	import type { AdminOrder } from '$lib/admin/types.js';

	const id = $derived(page.params.id!);

	let order = $state<AdminOrder | null>(null);
	let error = $state<unknown>(null);
	function load() {
		return api<AdminOrder>(`/admin/orders/${id}`).then(
			(o) => ((order = o), (error = null)),
			(err) => (error = err)
		);
	}
	$effect(() => {
		load();
	});

	const ORDER_STATUS: Record<string, string> = {
		PENDING: 'Menunggu pembayaran',
		PAID: 'Lunas',
		EXPIRED: 'Kedaluwarsa',
		FAILED: 'Gagal',
		REFUNDED: 'Dikembalikan'
	};

	/** Check Status answers from DOKU */
	const DOKU_STATUS: Record<string, string> = {
		SUCCESS: 'berhasil',
		PENDING: 'belum dibayar',
		EXPIRED: 'kedaluwarsa',
		FAILED: 'gagal',
		NOT_FOUND: 'tidak dikenal DOKU'
	};

	const PAYMENT_STATUS: Record<string, string> = {
		PENDING: 'Menunggu',
		SUCCESS: 'Berhasil',
		FAILED: 'Gagal',
		EXPIRED: 'Ditutup'
	};

	// ── check status at DOKU (notifications can't reach a dev machine; also a fallback in prod) ──
	let reconciling = $state(false);
	async function reconcile() {
		reconciling = true;
		try {
			const res = await api<{
				dokuStatus: string;
				attempts: { invoiceNo: string; method: string | null; status: string; dokuStatus: string }[];
				order: { status: string };
			}>(`/admin/orders/${id}/reconcile`, { body: {} });
			const now = ORDER_STATUS[res.order.status] ?? res.order.status;
			const perAttempt = res.attempts
				.map((a) => `${paymentMethodLabel(a.method) ?? a.invoiceNo}: ${DOKU_STATUS[a.dokuStatus] ?? a.dokuStatus}`)
				.join(' · ');
			if (res.dokuStatus === 'NOT_FOUND') toast.warning('Invoice tidak ditemukan di DOKU.', { description: perAttempt });
			else toast.success(`Status order sekarang: ${now}.`, { description: perAttempt });
			await load();
		} catch (err) {
			toast.error(err instanceof Error ? err.message : 'Gagal mengecek status ke DOKU.');
		} finally {
			reconciling = false;
		}
	}

	// ── refund (money goes back through the DOKU dashboard; this records it and adjusts access) ──
	let refundOpen = $state(false);
	let reason = $state('');
	let amount = $state('');
	let refunding = $state(false);
	let refundError = $state<unknown>(null);
	let refundSubmitted = $state(false);
	const amountNumber = $derived(amount.trim() ? Number(amount.replace(/\D/g, '')) : null);
	const reasonInvalid = $derived(refundSubmitted && reason.trim().length < 3 ? 'Alasan minimal 3 karakter.' : null);
	const amountInvalid = $derived(
		refundSubmitted && order && amountNumber !== null && (amountNumber < 1 || amountNumber > order.total)
			? `Nominal 1 sampai ${rupiah(order.total)}.`
			: null
	);

	async function refund(e: SubmitEvent) {
		e.preventDefault();
		refundSubmitted = true;
		if (reasonInvalid || amountInvalid) return;
		refunding = true;
		refundError = null;
		try {
			await api(`/admin/orders/${id}/refund`, {
				body: { reason: reason.trim(), ...(amountNumber !== null ? { amount: amountNumber } : {}) }
			});
			refundOpen = false;
			toast.success('Refund dicatat. Kembalikan dananya lewat dashboard DOKU.');
			await load();
		} catch (err) {
			refundError = err;
		} finally {
			refunding = false;
		}
	}
</script>

<svelte:head><title>{order?.orderNo ?? 'Order'} · Admin · framix</title></svelte:head>

<div>
	<Button variant="ghost" size="sm" href="/admin/orders" class="-ml-2"><ArrowLeftIcon /> Order</Button>
</div>

{#if error && !order}
	<ErrorAlert {error} />
{:else if !order}
	<Skeleton class="h-10 w-72" />
	<Skeleton class="h-96 w-full" />
{:else}
	<div class="flex flex-wrap items-start justify-between gap-4">
		<div class="flex flex-col gap-1">
			<div class="flex flex-wrap items-center gap-2">
				<h1 class="text-2xl font-semibold tracking-tight break-all">{order.orderNo}</h1>
				<CopyButton value={order.orderNo} variant="ghost" size="icon-sm" label="" />
				<OrderStatusBadge status={order.status} />
			</div>
			<p class="text-muted-foreground text-sm">
				Dibuat {dateTime(order.createdAt)}{#if order.paidAt}&nbsp;· lunas {dateTime(order.paidAt)}{/if}
			</p>
		</div>
		<div class="flex flex-wrap gap-2">
			{#if order.payments.length && order.status !== 'REFUNDED'}
				<Button variant="outline" onclick={reconcile} disabled={reconciling}>
					{#if reconciling}<Spinner />{:else}<RefreshCwIcon />{/if} Cek status ke DOKU
				</Button>
			{/if}
			{#if order.status === 'PAID' || order.status === 'REFUNDED'}
				<Button variant="outline" href="/admin/orders/{order.id}/invoice">Invoice</Button>
			{/if}
			{#if order.status === 'PAID'}
				<Button variant="destructive" onclick={() => ((refundOpen = true), (refundSubmitted = false), (refundError = null))}>
					<UndoIcon /> Catat refund
				</Button>
			{/if}
		</div>
	</div>

	{#if order.status === 'PENDING'}
		<Alert.Root>
			<RefreshCwIcon />
			<Alert.Title>Belum ada konfirmasi pembayaran</Alert.Title>
			<Alert.Description>
				Kalau pembeli sudah membayar tapi status belum berubah (mis. notifikasi DOKU tidak sampai), klik "Cek status ke
				DOKU". Cek paling cepat ±1 menit setelah pembayaran.
			</Alert.Description>
		</Alert.Root>
	{/if}

	{#if order.refund}
		<Alert.Root variant="destructive">
			<UndoIcon />
			<Alert.Title>Refund {rupiah(order.refund.amount)} · {dateTime(order.refund.createdAt)}</Alert.Title>
			<Alert.Description>{order.refund.reason}</Alert.Description>
		</Alert.Root>
	{/if}

	<div class="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
		<div class="flex min-w-0 flex-col gap-6">
			<Card.Root>
				<Card.Header><Card.Title>Item</Card.Title></Card.Header>
				<Card.Content class="flex flex-col gap-4">
					{#each order.items as item (item.id)}
						<div class="flex items-start justify-between gap-4 text-sm">
							<div>
								{#if item.product}
									<a href="/courses/{item.product.slug}" class="font-medium hover:underline">{item.product.title}</a>
									<div class="text-muted-foreground">Paket {item.planCode} · tier {item.tier}{item.qty > 1 ? ` · ${item.qty}×` : ''}</div>
								{:else}
									<span class="font-medium">{item.title ?? '-'}</span>
									<div class="text-muted-foreground">Produk lain{item.qty > 1 ? ` · ${item.qty}×` : ''}</div>
								{/if}
							</div>
							<span class="tabular-nums">{rupiah(item.unitPrice * item.qty)}</span>
						</div>
					{/each}
					<dl class="grid grid-cols-[1fr_auto] gap-y-1 border-t pt-4 text-sm">
						<dt class="text-muted-foreground">Subtotal</dt>
						<dd class="text-right tabular-nums">{rupiah(order.subtotal)}</dd>
						{#if order.discount}
							<dt class="text-muted-foreground">Diskon{#if order.coupon}&nbsp;({order.coupon.code}){/if}</dt>
							<dd class="text-right tabular-nums">−{rupiah(order.discount)}</dd>
						{/if}
						<dt class="font-semibold">Total</dt>
						<dd class="text-right font-semibold tabular-nums">{rupiah(order.total)}</dd>
						{#if order.affiliate}
							<dt class="text-muted-foreground pt-2">
								Komisi afiliasi · <a href="/admin/orders?affiliate={order.affiliate.id}" class="underline underline-offset-2">{order.affiliate.name}</a>
							</dt>
							<dd class="pt-2 text-right tabular-nums">{rupiah(order.affiliateCommission ?? 0)}</dd>
						{/if}
					</dl>
				</Card.Content>
			</Card.Root>

			<Card.Root>
				<Card.Header>
					<Card.Title>Pembayaran</Card.Title>
					<Card.Description>Setiap percobaan bayar (termasuk ganti metode) tercatat terpisah.</Card.Description>
				</Card.Header>
				<Card.Content>
					{#if order.payments.length === 0}
						<p class="text-muted-foreground text-sm">Tidak ada pembayaran (order gratis).</p>
					{:else}
						<div class="overflow-x-auto">
							<Table.Root>
								<Table.Header>
									<Table.Row>
										<Table.Head>Invoice</Table.Head>
										<Table.Head>Metode</Table.Head>
										<Table.Head>Status</Table.Head>
										<Table.Head class="text-right">Nominal</Table.Head>
									</Table.Row>
								</Table.Header>
								<Table.Body>
									{#each order.payments as p (p.id)}
										<Table.Row>
											<Table.Cell class="whitespace-normal">
												<div class="font-medium break-all">{p.invoiceNo}</div>
												<div class="text-muted-foreground text-xs">
													{dateTime(p.createdAt)}{#if p.paidAt}&nbsp;· dibayar {dateTime(p.paidAt)}{/if}
												</div>
											</Table.Cell>
											<Table.Cell class="whitespace-normal">{paymentMethodLabel(p.method) ?? '—'}</Table.Cell>
											<Table.Cell>
												<Badge variant={p.status === 'SUCCESS' ? 'default' : p.status === 'FAILED' ? 'destructive' : 'outline'}>
													{PAYMENT_STATUS[p.status] ?? p.status}
												</Badge>
											</Table.Cell>
											<Table.Cell class="text-right tabular-nums">{rupiah(p.amount)}</Table.Cell>
										</Table.Row>
									{/each}
								</Table.Body>
							</Table.Root>
						</div>
						<div class="mt-4 flex flex-col gap-2">
							{#each order.payments as p (p.id)}
								<Collapsible.Root>
									<div class="flex flex-wrap items-center gap-2">
										<Collapsible.Trigger>
											{#snippet child({ props })}
												<Button {...props} variant="link" size="sm" class="h-auto p-0">Respons DOKU {p.invoiceNo}</Button>
											{/snippet}
										</Collapsible.Trigger>
										{#if p.payUrl && order.status === 'PENDING'}
											<Button variant="link" size="sm" class="h-auto p-0" href={p.payUrl} target="_blank" rel="noopener noreferrer">
												Halaman bayar <ExternalLinkIcon />
											</Button>
										{/if}
									</div>
									<Collapsible.Content>
										<pre class="bg-muted/60 mt-2 max-h-80 overflow-auto rounded-lg p-3 text-xs">{JSON.stringify(p.rawResponse, null, 2)}</pre>
									</Collapsible.Content>
								</Collapsible.Root>
							{/each}
						</div>
					{/if}
				</Card.Content>
			</Card.Root>
		</div>

		<div class="flex flex-col gap-6">
			<Card.Root>
				<Card.Header><Card.Title>Pembeli</Card.Title></Card.Header>
				<Card.Content class="flex flex-col gap-1 text-sm">
					<span class="font-medium">{order.buyerName}</span>
					<span class="text-muted-foreground break-all">{order.buyerEmail}</span>
					{#if order.buyerPhone}<span class="text-muted-foreground">{order.buyerPhone}</span>{/if}
					{#if order.user}
						<Button variant="link" class="mt-2 h-auto justify-start p-0" href="/admin/users/{order.user.id}">Lihat akun</Button>
					{:else}
						<span class="text-muted-foreground mt-2 text-xs">Belum terhubung ke akun.</span>
					{/if}
				</Card.Content>
			</Card.Root>

			<Card.Root>
				<Card.Header><Card.Title>Akses</Card.Title></Card.Header>
				<Card.Content class="flex flex-col gap-2 text-sm">
					{#each order.enrollments as e (e.id)}
						<div class="flex items-center justify-between gap-2">
							<span>Paket {e.planCode} · tier {e.tier}</span>
							<Badge variant={e.status === 'ACTIVE' ? 'default' : 'secondary'}>{e.status === 'ACTIVE' ? 'Aktif' : e.status}</Badge>
						</div>
					{:else}
						<p class="text-muted-foreground">Belum ada akses dari order ini.</p>
					{/each}
				</Card.Content>
			</Card.Root>
		</div>
	</div>

	<Dialog.Root bind:open={refundOpen}>
		<Dialog.Content>
			<Dialog.Header>
				<Dialog.Title>Catat refund</Dialog.Title>
				<Dialog.Description>
					Order jadi "Dikembalikan" dan akses kelas dicabut (atau kembali ke paket lunas sebelumnya). Dana dikembalikan
					terpisah lewat dashboard DOKU.
				</Dialog.Description>
			</Dialog.Header>
			<form id="refund-form" novalidate onsubmit={refund}>
				<Field.Group>
					<ErrorAlert error={refundError} />
					<Field.Field data-invalid={!!reasonInvalid || undefined}>
						<Field.Label for="refund-reason">Alasan</Field.Label>
						<Textarea id="refund-reason" bind:value={reason} maxlength={500} rows={3} aria-invalid={!!reasonInvalid || undefined} />
						{#if reasonInvalid}<Field.Error>{reasonInvalid}</Field.Error>{/if}
					</Field.Field>
					<Field.Field data-invalid={!!amountInvalid || undefined}>
						<Field.Label for="refund-amount">Nominal</Field.Label>
						<InputGroup.Root>
							<InputGroup.Addon>Rp</InputGroup.Addon>
							<InputGroup.Input
								id="refund-amount"
								inputmode="numeric"
								bind:value={amount}
								placeholder={String(order.total)}
								aria-invalid={!!amountInvalid || undefined}
							/>
						</InputGroup.Root>
						{#if amountInvalid}<Field.Error>{amountInvalid}</Field.Error>{:else}<Field.Description>Kosongkan untuk refund penuh ({rupiah(order.total)}).</Field.Description>{/if}
					</Field.Field>
				</Field.Group>
			</form>
			<Dialog.Footer>
				<Dialog.Close>{#snippet child({ props })}<Button variant="outline" {...props}>Batal</Button>{/snippet}</Dialog.Close>
				<Button type="submit" form="refund-form" variant="destructive" disabled={refunding}>
					{#if refunding}<Spinner />{/if} Catat refund
				</Button>
			</Dialog.Footer>
		</Dialog.Content>
	</Dialog.Root>
{/if}
