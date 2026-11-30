<script lang="ts">
	import ArrowUpRightIcon from '@lucide/svelte/icons/arrow-up-right';
	import ClockIcon from '@lucide/svelte/icons/clock';
	import RefreshCwIcon from '@lucide/svelte/icons/refresh-cw';
	import SearchXIcon from '@lucide/svelte/icons/search-x';
	import { goto } from '$app/navigation';
	import { toast } from 'svelte-sonner';
	import { page } from '$app/state';
	import * as Alert from '$lib/components/ui/alert/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import * as Dialog from '$lib/components/ui/dialog/index.js';
	import * as Empty from '$lib/components/ui/empty/index.js';
	import { Separator } from '$lib/components/ui/separator/index.js';
	import { Skeleton } from '$lib/components/ui/skeleton/index.js';
	import { Spinner } from '$lib/components/ui/spinner/index.js';
	import ErrorAlert from '$lib/components/error-alert.svelte';
	import SiteContainer from '$lib/components/site-container.svelte';
	import PaymentMethodPicker from '$lib/components/checkout/payment-method-picker.svelte';
	import { api, ApiError } from '$lib/api.js';
	import { auth } from '$lib/auth.svelte.js';
	import { requireLogin } from '$lib/guard.js';
	import { clock, dateTime, rupiah } from '$lib/format.js';
	import { loadPaymentMethods, paymentMethodLabel } from '$lib/payment-methods.js';
	import type { OrderPayment, PaymentMethod } from '$lib/types.js';

	/**
	 * Where the buyer pays a pending order: the chosen method, the time left, and the DOKU page that
	 * opens straight on that method. Guests open it with the order's viewToken (?token=, from checkout);
	 * signed-in buyers open their own orders without one (Riwayat pembelian → Lanjut bayar).
	 */
	const orderNo = page.params.orderNo!;
	const token = page.url.searchParams.get('token') ?? '';
	const completeHref = `/checkout/complete?order=${encodeURIComponent(orderNo)}`;
	/** The API refuses a method change with less time than this left. */
	const MIN_CHANGE_MS = 2 * 60_000;

	const orderParam = encodeURIComponent(orderNo);
	/** The token route for guests, the account route for a signed-in buyer's own order. */
	const endpoint = token ? `/orders/${orderParam}/payment` : `/auth/me/orders/${orderParam}/payment`;

	let order = $state<OrderPayment | null>(null);
	let error = $state<unknown>(null);

	async function load() {
		try {
			const o = await api<OrderPayment>(token ? `${endpoint}?token=${encodeURIComponent(token)}` : endpoint, {
				auth: !token
			});
			// Paid, expired, …: the status page has the right message for each
			if (o.status !== 'PENDING' || !o.payment) return goto(completeHref, { replace: true });
			order = o;
			error = null;
		} catch (err) {
			error = err;
		}
	}

	$effect(() => {
		if (token) load();
		else requireLogin(page.url); // no token: sign in, then the account route checks the order is theirs
	});
	let loadedForUser = false;
	$effect(() => {
		if (!token && auth.user && !loadedForUser) {
			loadedForUser = true;
			load();
		}
	});

	// ── countdown ──
	let now = $state(Date.now());
	$effect(() => {
		const t = setInterval(() => (now = Date.now()), 1000);
		return () => clearInterval(t);
	});
	const deadline = $derived(order?.payment ? Date.parse(order.payment.expiresAt) : NaN);
	const left = $derived(Math.max(0, deadline - now));
	const expired = $derived(!Number.isNaN(deadline) && left === 0);
	// Once time runs out, ask the API (it settles the order as EXPIRED, or PAID if it went through)
	$effect(() => {
		if (expired) load();
	});

	// ── change method ──
	let changeOpen = $state(false);
	let methods = $state<PaymentMethod[] | null>(null);
	let methodsError = $state<unknown>(null);
	let nextMethod = $state('');
	let changing = $state(false);
	let changeError = $state<unknown>(null);
	const canChange = $derived(left >= MIN_CHANGE_MS);

	function openChange() {
		nextMethod = order?.payment?.method ?? '';
		changeError = null;
		changeOpen = true;
		methodsError = null;
		loadPaymentMethods().then(
			(list) => (methods = list),
			(err) => (methodsError = err)
		);
	}

	async function changeMethod(e: SubmitEvent) {
		e.preventDefault();
		if (!nextMethod) return;
		changing = true;
		changeError = null;
		try {
			order = await api<OrderPayment>(endpoint, {
				body: token ? { token, paymentMethod: nextMethod } : { paymentMethod: nextMethod },
				auth: !token
			});
			changeOpen = false;
			toast.success('Metode diganti. Pakai instruksi bayar yang baru.');
		} catch (err) {
			changeError = err;
			// 409: paid / expired meanwhile, or too little time left — show the current state
			if (err instanceof ApiError && err.status === 409) load();
		} finally {
			changing = false;
		}
	}

	const notFound = $derived(error instanceof ApiError && (error.status === 404 || error.status === 400));
</script>

<svelte:head>
	<title>Pembayaran · framix</title>
	<!-- The URL carries the order's viewToken: never send it on as a Referer (DOKU, images, …) -->
	<meta name="referrer" content="no-referrer" />
</svelte:head>

<SiteContainer>
	<div class="mx-auto w-full max-w-lg py-6">
		{#if notFound}
			<Empty.Root class="border border-dashed">
				<Empty.Header>
					<Empty.Media variant="icon"><SearchXIcon /></Empty.Media>
					<Empty.Title>Tagihan tidak ditemukan</Empty.Title>
					<Empty.Description>
						{token
							? 'Tautan pembayaran ini tidak lengkap atau salah. Buka lagi dari riwayat pembelian.'
							: 'Pesanan ini tidak ada di akunmu. Pastikan kamu masuk dengan email yang dipakai saat membeli, dan email itu sudah diverifikasi.'}
					</Empty.Description>
				</Empty.Header>
				<Empty.Content>
					<Button href={auth.user ? "/account/orders" : "/courses"}>{auth.user ? "Riwayat pembelian" : "Ke katalog"}</Button>
				</Empty.Content>
			</Empty.Root>
		{:else if error && !order}
			<div class="flex flex-col items-start gap-3">
				<ErrorAlert {error} />
				<Button variant="outline" onclick={load}><RefreshCwIcon /> Coba lagi</Button>
			</div>
		{:else if !order?.payment}
			<Skeleton class="h-80 w-full rounded-xl" />
		{:else}
			{@const payment = order.payment}
			<Card.Root>
				<Card.Header>
					<Card.Title>Selesaikan pembayaran</Card.Title>
					<Card.Description>Order {order.orderNo}</Card.Description>
				</Card.Header>
				<Card.Content class="flex flex-col gap-4">
					<dl class="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
						<dt class="text-muted-foreground">Total</dt>
						<dd class="text-right text-lg font-semibold tabular-nums">{rupiah(order.total)}</dd>
						<dt class="text-muted-foreground">Metode</dt>
						<dd class="text-right font-medium">{paymentMethodLabel(payment.method)}</dd>
						<dt class="text-muted-foreground">Bayar sebelum</dt>
						<dd class="text-right">{dateTime(payment.expiresAt)}</dd>
					</dl>
					<Separator />
					<Alert.Root>
						<ClockIcon />
						<Alert.Title>
							{#if expired}Waktu pembayaran habis{:else}Sisa waktu <span class="tabular-nums">{clock(left / 1000)}</span>{/if}
						</Alert.Title>
						<Alert.Description>
							Nomor virtual account atau kode bayar ditampilkan di halaman DOKU. Setelah membayar, kembali ke sini untuk
							cek status.
						</Alert.Description>
					</Alert.Root>
					<ErrorAlert error={error} />
				</Card.Content>
				<Card.Footer class="flex-col gap-2">
					<Button class="w-full aria-disabled:opacity-50" href={payment.url} rel="noreferrer" disabled={expired}>
						Bayar sekarang <ArrowUpRightIcon />
					</Button>
					<div class="grid w-full grid-cols-2 gap-2">
						<Button variant="outline" onclick={openChange} disabled={!canChange}>Ganti metode</Button>
						<Button variant="outline" href={completeHref}>Cek status</Button>
					</div>
					{#if !canChange && !expired}
						<p class="text-muted-foreground text-center text-xs">Metode tidak bisa diganti di 2 menit terakhir.</p>
					{/if}
				</Card.Footer>
			</Card.Root>
		{/if}
	</div>
</SiteContainer>

<Dialog.Root bind:open={changeOpen}>
	<Dialog.Content class="max-h-[90svh] overflow-y-auto sm:max-w-xl">
		<Dialog.Header>
			<Dialog.Title>Ganti metode pembayaran</Dialog.Title>
			<Dialog.Description>
				Tagihan baru dibuat untuk sisa waktu yang sama. Setelah diganti, bayar hanya dengan instruksi terbaru dan abaikan nomor
				VA atau kode bayar sebelumnya.
			</Dialog.Description>
		</Dialog.Header>
		<form novalidate id="change-method" onsubmit={changeMethod} class="flex flex-col gap-4">
			<ErrorAlert error={changeError ?? methodsError} />
			{#if methods}
				<PaymentMethodPicker {methods} bind:value={nextMethod} disabled={changing} />
			{:else if !methodsError}
				<div class="grid gap-2 sm:grid-cols-2">
					{#each { length: 4 } as _, i (i)}<Skeleton class="h-12 w-full" />{/each}
				</div>
			{/if}
		</form>
		<Dialog.Footer>
			<Dialog.Close>
				{#snippet child({ props })}<Button variant="outline" {...props}>Batal</Button>{/snippet}
			</Dialog.Close>
			<Button type="submit" form="change-method" disabled={changing || !nextMethod}>
				{#if changing}<Spinner />{/if} Pakai metode ini
			</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>
