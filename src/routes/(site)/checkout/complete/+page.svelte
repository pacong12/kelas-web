<script lang="ts">
	import CircleCheckIcon from '@lucide/svelte/icons/circle-check';
	import CircleXIcon from '@lucide/svelte/icons/circle-x';
	import ClockIcon from '@lucide/svelte/icons/clock';
	import RotateCcwIcon from '@lucide/svelte/icons/rotate-ccw';
	import SearchXIcon from '@lucide/svelte/icons/search-x';
	import { page } from '$app/state';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Empty from '$lib/components/ui/empty/index.js';
	import { Spinner } from '$lib/components/ui/spinner/index.js';
	import SiteContainer from '$lib/components/site-container.svelte';
	import { api, ApiError } from '$lib/api.js';
	import { auth, loadMe } from '$lib/auth.svelte.js';
	import { rupiah } from '$lib/format.js';
	import type { OrderStatus } from '$lib/types.js';

	/**
	 * DOKU sends the buyer back here (?order=…). The order turns PAID when DOKU's notification reaches the
	 * API, which can take a moment, so poll while it is still PENDING.
	 */
	const orderNo = page.url.searchParams.get('order') ?? '';
	const POLL_MS = 3000;
	// DOKU recommends checking status no sooner than ~60 s after payment, so keep waiting ~3 minutes
	const MAX_POLLS = 60;

	let status = $state<OrderStatus | null>(null);
	let total = $state<number | null>(null);
	let error = $state<unknown>(orderNo ? null : 'missing');
	let polls = $state(0);
	let timer: ReturnType<typeof setTimeout> | undefined;

	async function check() {
		clearTimeout(timer);
		try {
			const o = await api<{ orderNo: string; status: OrderStatus; total: number }>(
				`/orders/${encodeURIComponent(orderNo)}/status`,
				{ auth: false }
			);
			status = o.status;
			total = o.total;
			if (o.status === 'PENDING' && ++polls < MAX_POLLS) timer = setTimeout(check, POLL_MS);
			// Refresh the profile so the new class shows up in the menu / catalog right away
			if (o.status === 'PAID' && auth.user) loadMe().catch(() => {});
		} catch (err) {
			error = err;
		}
	}

	$effect(() => {
		if (orderNo) check();
		return () => clearTimeout(timer);
	});

	function retry() {
		polls = 0;
		check();
	}

	const notFound = $derived(error === 'missing' || (error instanceof ApiError && error.status === 404));
</script>

<svelte:head><title>Status pembayaran · framix</title></svelte:head>

<SiteContainer>
	<div class="mx-auto w-full max-w-lg py-6">
		{#if notFound}
			<Empty.Root class="border border-dashed">
				<Empty.Header>
					<Empty.Media variant="icon"><SearchXIcon /></Empty.Media>
					<Empty.Title>Order tidak ditemukan</Empty.Title>
					<Empty.Description>Periksa tautan dari halaman pembayaran, atau lihat riwayat pembelian.</Empty.Description>
				</Empty.Header>
				<Empty.Content>
					<Button href={auth.user ? '/account/orders' : '/courses'}>{auth.user ? 'Riwayat pembelian' : 'Ke katalog'}</Button>
				</Empty.Content>
			</Empty.Root>
		{:else if error}
			<Empty.Root class="border border-dashed">
				<Empty.Header>
					<Empty.Media variant="icon"><CircleXIcon /></Empty.Media>
					<Empty.Title>Status belum bisa dicek</Empty.Title>
					<Empty.Description>{error instanceof Error ? error.message : ''}</Empty.Description>
				</Empty.Header>
				<Empty.Content><Button onclick={() => ((error = null), retry())}><RotateCcwIcon /> Coba lagi</Button></Empty.Content>
			</Empty.Root>
		{:else if status === null || (status === 'PENDING' && polls < MAX_POLLS)}
			<Empty.Root class="border">
				<Empty.Header>
					<Empty.Media><Spinner class="size-8" /></Empty.Media>
					<Empty.Title>Menunggu konfirmasi pembayaran…</Empty.Title>
					<Empty.Description>
						Bisa memakan waktu hingga 1–2 menit. Jangan tutup halaman ini.
						<br /><span class="text-xs">Order {orderNo}</span>
					</Empty.Description>
				</Empty.Header>
			</Empty.Root>
		{:else if status === 'PENDING'}
			<Empty.Root class="border">
				<Empty.Header>
					<Empty.Media variant="icon"><ClockIcon /></Empty.Media>
					<Empty.Title>Pembayaran belum terkonfirmasi</Empty.Title>
					<Empty.Description>
						Kalau kamu sudah membayar, konfirmasi bisa memakan waktu beberapa menit. Kalau belum, selesaikan pembayaran
						sebelum tagihan kedaluwarsa (60 menit).
						<br /><span class="text-xs">Order {orderNo}</span>
					</Empty.Description>
				</Empty.Header>
				<Empty.Content class="flex-row justify-center gap-2">
					<Button onclick={retry}><RotateCcwIcon /> Cek lagi</Button>
					{#if auth.user}<Button variant="outline" href="/account/orders">Riwayat pembelian</Button>{/if}
				</Empty.Content>
			</Empty.Root>
		{:else if status === 'PAID'}
			<Empty.Root class="border">
				<Empty.Header>
					<Empty.Media variant="icon"><CircleCheckIcon class="text-emerald-600 dark:text-emerald-400" /></Empty.Media>
					<Empty.Title>Pembayaran berhasil 🎉</Empty.Title>
					<Empty.Description>
						{#if total}Total {rupiah(total)} sudah kami terima. {/if}
						{#if auth.user}
							Pembelianmu sudah aktif: kelas di Kelas saya, unduhan dan jasa di Produk saya.
						{:else}
							Akses dan tanda terima sudah dikirim ke email kamu. Akun baru? Atur password lewat tautan di email itu.
						{/if}
						<br /><span class="text-xs">Order {orderNo}</span>
					</Empty.Description>
				</Empty.Header>
				<Empty.Content>
					{#if auth.user}
						<div class="flex flex-wrap justify-center gap-2">
							<Button href="/learn">Kelas saya</Button>
							<Button variant="outline" href="/produk-saya">Produk saya</Button>
						</div>
					{:else}
						<Button href="/login">Masuk</Button>
					{/if}
				</Empty.Content>
			</Empty.Root>
		{:else}
			<Empty.Root class="border">
				<Empty.Header>
					<Empty.Media variant="icon"><CircleXIcon /></Empty.Media>
					<Empty.Title>
						{status === 'EXPIRED' ? 'Tagihan kedaluwarsa' : status === 'REFUNDED' ? 'Pembayaran dikembalikan' : 'Pembayaran gagal'}
					</Empty.Title>
					<Empty.Description>
						{status === 'REFUNDED'
							? 'Dana pembelian ini sudah dikembalikan dan aksesnya dicabut.'
							: 'Silakan ulangi pembelian dari halaman kelas. Bila saldo terlanjur terpotong, hubungi kami dengan nomor order ini.'}
						<br /><span class="text-xs">Order {orderNo}</span>
					</Empty.Description>
				</Empty.Header>
				<Empty.Content><Button href="/courses">Ke katalog</Button></Empty.Content>
			</Empty.Root>
		{/if}
	</div>
</SiteContainer>
