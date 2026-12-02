<script lang="ts">
	import ArrowLeftIcon from '@lucide/svelte/icons/arrow-left';
	import LockIcon from '@lucide/svelte/icons/lock';
	import ShoppingCartIcon from '@lucide/svelte/icons/shopping-cart';
	import TriangleAlertIcon from '@lucide/svelte/icons/triangle-alert';
	import XIcon from '@lucide/svelte/icons/x';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import * as Alert from '$lib/components/ui/alert/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import * as Empty from '$lib/components/ui/empty/index.js';
	import * as Field from '$lib/components/ui/field/index.js';
	import { Input } from '$lib/components/ui/input/index.js';
	import * as InputGroup from '$lib/components/ui/input-group/index.js';
	import { Separator } from '$lib/components/ui/separator/index.js';
	import { Textarea } from '$lib/components/ui/textarea/index.js';
	import { Skeleton } from '$lib/components/ui/skeleton/index.js';
	import { Spinner } from '$lib/components/ui/spinner/index.js';
	import ErrorAlert from '$lib/components/error-alert.svelte';
	import SiteContainer from '$lib/components/site-container.svelte';
	import PaymentMethodPicker from '$lib/components/checkout/payment-method-picker.svelte';
	import { api, ApiError } from '$lib/api.js';
	import { untrack } from 'svelte';
	import { auth } from '$lib/auth.svelte.js';
	import { rupiah } from '$lib/format.js';
	import { loadPaymentMethods } from '$lib/payment-methods.js';
	import { clearReferral, storedReferral } from '$lib/referral.js';
	import { itemPrice, itemSlug, itemTitle } from '$lib/bundles.js';
	import { emailError, nameError } from '$lib/validation.js';
	import type { CheckoutResult, PaymentMethod, Quote } from '$lib/types.js';

	const courseSlug = page.url.searchParams.get('course') ?? '';
	const planCode = page.url.searchParams.get('plan') ?? '';
	/** ?bundle=slug buys a promo bundle instead of one class plan */
	const bundleSlug = page.url.searchParams.get('bundle') ?? '';
	/** ?product=slug buys a produk lain (a download, or a service with a brief) */
	const otherSlug = page.url.searchParams.get('product') ?? '';
	const target = otherSlug ? { otherProductSlug: otherSlug } : bundleSlug ? { bundleSlug } : { productSlug: courseSlug, planCode };
	/** ?coupon=CODE (promo links, /lp) is applied by itself; otherwise a remembered affiliate code (?ref=) */
	const urlCoupon = page.url.searchParams.get('coupon') ?? undefined;
	const refCoupon = urlCoupon ? null : storedReferral();
	const linkCoupon = urlCoupon ?? refCoupon ?? undefined;
	const hasTarget = !!otherSlug || !!bundleSlug || (!!courseSlug && !!planCode);

	// ── price quote (and coupon) ──
	let quote = $state<Quote | null>(null);
	let quoteError = $state<unknown>(null);
	let couponInput = $state('');
	let couponError = $state('');
	let applying = $state(false);

	function fetchQuote(couponCode?: string) {
		return api<Quote>('/checkout/quote', {
			// Signed in: a bundle quote marks the classes already owned; an upgrade only costs the difference
			body: { ...target, ...(couponCode ? { couponCode } : {}) }
		});
	}

	// Wait for the session check, and re-quote when the signed-in user changes (owned classes in a bundle)
	$effect(() => {
		if (!hasTarget || !auth.ready) return;
		void auth.user?.id;
		const code = untrack(() => (quote ? quote.coupon?.code : linkCoupon));
		fetchQuote(code)
			.catch((err) => {
				// An ended coupon in the link shouldn't block buying: say so and use the normal price
				if (!code || !(err instanceof ApiError) || err.status >= 500) throw err;
				// A remembered referral that no longer applies (ended, or the buyer is its own creator) is dropped
				if (code === refCoupon) clearReferral();
				couponError = `${err.message} Harga kembali normal.`;
				return fetchQuote();
			})
			.then(
				(q) => (quote = q),
				(err) => (quoteError = err)
			);
	});

	async function applyCoupon(code = couponInput.trim()) {
		if (!code) return;
		applying = true;
		couponError = '';
		try {
			quote = await fetchQuote(code);
		} catch (err) {
			couponError = err instanceof Error ? err.message : 'Kupon tidak berlaku.';
		} finally {
			applying = false;
		}
	}

	async function removeCoupon() {
		couponInput = '';
		couponError = '';
		quote = await fetchQuote().catch(() => quote);
	}

	// ── buyer ──
	let name = $state(auth.user?.name ?? '');
	let email = $state(auth.user?.email ?? '');
	let phone = $state(auth.user?.phone ?? '');
	// Pick up the profile when the session restores after the page opened
	$effect(() => {
		if (auth.user) {
			name ||= auth.user.name;
			email = auth.user.email;
			phone ||= auth.user.phone ?? '';
		}
	});

	let submitted = $state(false);
	const nameInvalid = $derived(submitted ? nameError(name) : null);
	const emailInvalid = $derived(submitted ? emailError(email) : null);
	const phoneInvalid = $derived(
		submitted && phone.trim() && !/^\+?[0-9]{8,15}$/.test(phone.trim()) ? 'Nomor HP 8–15 angka, boleh diawali +.' : null
	);

	// ── payment method (picked here; DOKU's page then opens straight on it) ──
	let methods = $state<PaymentMethod[] | null>(null);
	let methodsError = $state<unknown>(null);
	let method = $state('');
	const needsMethod = $derived(!!quote && quote.total > 0);
	const methodInvalid = $derived(submitted && needsMethod && !method ? 'Pilih metode pembayaran.' : null);

	function fetchMethods() {
		methodsError = null;
		loadPaymentMethods().then(
			(list) => (methods = list),
			(err) => (methodsError = err)
		);
	}
	$effect(() => {
		if (hasTarget) fetchMethods();
	});

	let paying = $state(false);
	let payError = $state<unknown>(null);
	const alreadyOwned = $derived(payError instanceof ApiError && payError.status === 409);

	// ── brief (services only): what the team should make ──
	let brief = $state('');
	const isService = $derived(quote?.otherProduct?.kind === 'SERVICE');
	const briefInvalid = $derived(submitted && isService && !brief.trim() ? 'Ceritakan dulu video yang mau dikerjakan.' : null);

	async function pay(e: SubmitEvent) {
		e.preventDefault();
		submitted = true;
		if (!quote || nameError(name) || emailError(email) || phoneInvalid || methodInvalid || (isService && !brief.trim())) return;
		paying = true;
		payError = null;
		try {
			const res = await api<CheckoutResult>('/checkout', {
				body: {
					...target,
					buyerName: name.trim(),
					buyerEmail: email.trim(),
					...(phone.trim() ? { buyerPhone: phone.trim() } : {}),
					...(quote.coupon ? { couponCode: quote.coupon.code } : {}),
					...(needsMethod ? { paymentMethod: method } : {}),
					...(isService ? { brief: brief.trim() } : {})
				},
				auth: false
			});
			const order = encodeURIComponent(res.orderNo);
			// Replace the form in history so "back" from DOKU can't submit a second order
			if (res.status === 'PENDING') {
				await goto(`/checkout/pay/${order}?token=${encodeURIComponent(res.viewToken)}`, { replace: true });
			} else {
				await goto(`/checkout/complete?order=${order}`, { replace: true }); // free (100% coupon)
			}
		} catch (err) {
			payError = err;
			paying = false;
		}
	}

	const loginHref = `/login?next=${encodeURIComponent(page.url.pathname + page.url.search)}`;
</script>

<svelte:head><title>Checkout · framix</title></svelte:head>

<SiteContainer>
	<div>
		<Button variant="ghost" size="sm" href={otherSlug ? `/produk/${otherSlug}` : bundleSlug ? '/courses#bundel' : courseSlug ? `/courses/${courseSlug}#beli` : '/courses'} class="-ml-2">
			<ArrowLeftIcon /> Kembali
		</Button>
	</div>

	{#if !hasTarget || quoteError}
		<Empty.Root class="border border-dashed">
			<Empty.Header>
				<Empty.Media variant="icon"><ShoppingCartIcon /></Empty.Media>
				<Empty.Title>{otherSlug ? 'Produk tidak ditemukan' : 'Kelas tidak ditemukan'}</Empty.Title>
				<Empty.Description>
					{quoteError instanceof Error ? quoteError.message : 'Pilih kelas dari katalog.'}
				</Empty.Description>
			</Empty.Header>
			<Empty.Content><Button href="/courses">Lihat katalog</Button></Empty.Content>
		</Empty.Root>
	{:else}
		<div>
			<h1 class="text-2xl font-semibold tracking-tight">Checkout</h1>
			<p class="text-muted-foreground">Pembayaran diproses aman oleh DOKU.</p>
		</div>

		<div class="bg-card rounded-xl border px-4 py-3 lg:hidden">
			{#if quote}
				<dl class="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-4">
					<div class="min-w-0">
						<dt class="text-muted-foreground text-xs">
							{quote.bundle ? 'Bundel' : quote.otherProduct ? (quote.otherProduct.kind === 'SERVICE' ? 'Jasa' : 'Unduhan') : 'Kelas'}
						</dt>
						<dd class="text-sm leading-snug font-medium">{quote.bundle?.title ?? quote.otherProduct?.title ?? quote.product?.title}</dd>
					</div>
					<div class="text-right">
						<dt class="text-muted-foreground text-xs">Total</dt>
						<dd class="text-lg leading-snug font-semibold tabular-nums">{rupiah(quote.total)}</dd>
					</div>
				</dl>
			{:else}
				<Skeleton class="h-10 w-full" />
			{/if}
		</div>

		<div class="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_24rem]">
			<div class="flex flex-col gap-6">
			<!-- Buyer -->
			<Card.Root>
				<Card.Header>
					<Card.Title>Data pembeli</Card.Title>
					{#if !auth.user}
						<Card.Description>
							Sudah punya akun? <Button variant="link" class="h-auto p-0" href={loginHref}>Masuk</Button> agar akses langsung
							masuk ke akunmu.
						</Card.Description>
					{/if}
				</Card.Header>
				<Card.Content class="flex flex-col gap-4">
					{#if auth.user && !auth.user.emailVerified}
						<Alert.Root>
							<TriangleAlertIcon />
							<Alert.Title>Email akunmu belum terverifikasi</Alert.Title>
							<Alert.Description>
								Demi keamanan, pembelian ke akun yang belum terverifikasi akan mengganti password-nya dan mengirim tautan
								atur password ke email ini. Verifikasi email dulu (lihat pengingat di atas) agar password tetap sama.
							</Alert.Description>
						</Alert.Root>
					{/if}
					{#if alreadyOwned}
						<Alert.Root>
							<LockIcon />
							<Alert.Title>{(payError as ApiError).message}</Alert.Title>
							<Alert.Description>
								{#if otherSlug}
									<Button variant="link" class="h-auto p-0" href="/produk-saya">Buka Produk saya</Button>
								{:else}
									<Button variant="link" class="h-auto p-0" href="/learn/{courseSlug}">Buka kelas</Button>
								{/if}
							</Alert.Description>
						</Alert.Root>
					{:else}
						<ErrorAlert error={payError} />
					{/if}
					<form novalidate id="checkout-form" onsubmit={pay}>
						<Field.Group>
							<Field.Field data-invalid={!!nameInvalid || undefined}>
								<Field.Label for="name">Nama</Field.Label>
								<Input id="name" bind:value={name} autocomplete="name" maxlength={120} required aria-invalid={!!nameInvalid || undefined} />
								{#if nameInvalid}<Field.Error>{nameInvalid}</Field.Error>{/if}
							</Field.Field>
							<Field.Field data-invalid={!!emailInvalid || undefined}>
								<Field.Label for="email">Email</Field.Label>
								<Input
									id="email"
									type="email"
									bind:value={email}
									autocomplete="email"
									maxlength={200}
									required
									readonly={!!auth.user}
									aria-invalid={!!emailInvalid || undefined}
								/>
								{#if emailInvalid}
									<Field.Error>{emailInvalid}</Field.Error>
								{:else if auth.user}
									<Field.Description>Akses kelas masuk ke akun ini.</Field.Description>
								{:else}
									<Field.Description>
										Akses kelas dikirim ke email ini. Bila belum punya akun, akun dibuat otomatis dan tautan atur password
										dikirim lewat email.
									</Field.Description>
								{/if}
							</Field.Field>
							<Field.Field data-invalid={!!phoneInvalid || undefined}>
								<Field.Label for="phone">Nomor HP <span class="text-muted-foreground font-normal">(opsional)</span></Field.Label>
								<Input id="phone" type="tel" bind:value={phone} autocomplete="tel" placeholder="08123456789" aria-invalid={!!phoneInvalid || undefined} />
								{#if phoneInvalid}<Field.Error>{phoneInvalid}</Field.Error>{/if}
							</Field.Field>
							{#if isService}
								<Field.Field data-invalid={!!briefInvalid || undefined}>
									<Field.Label for="brief">Brief</Field.Label>
									<Textarea
										id="brief"
										bind:value={brief}
										rows={5}
										maxlength={2000}
										placeholder="Video apa yang mau diedit, durasi, gaya yang kamu suka (tautan contoh), dan tautan bahan mentahnya."
										aria-invalid={!!briefInvalid || undefined}
									/>
									{#if briefInvalid}<Field.Error>{briefInvalid}</Field.Error>{:else}<Field.Description>Tim kami membacanya setelah pembayaran lunas lalu menghubungimu.</Field.Description>{/if}
								</Field.Field>
							{/if}
						</Field.Group>
					</form>
				</Card.Content>
			</Card.Root>

			<!-- Payment method -->
			{#if needsMethod}
				<Card.Root>
					<Card.Header>
						<Card.Title>Metode pembayaran</Card.Title>
						<Card.Description>Nomor virtual account atau kode bayar muncul di langkah berikutnya.</Card.Description>
					</Card.Header>
					<Card.Content>
						{#if methodsError}
							<div class="flex flex-col items-start gap-3">
								<ErrorAlert error={methodsError} />
								<Button variant="outline" size="sm" onclick={fetchMethods}>Coba lagi</Button>
							</div>
						{:else if !methods}
							<div class="grid gap-2 sm:grid-cols-2">
								{#each { length: 4 } as _, i (i)}<Skeleton class="h-12 w-full" />{/each}
							</div>
						{:else}
							<PaymentMethodPicker {methods} bind:value={method} error={methodInvalid} disabled={paying} />
						{/if}
					</Card.Content>
				</Card.Root>
			{/if}
			</div>

			<!-- Summary -->
			<Card.Root class="lg:sticky lg:top-20">
				<Card.Header>
					<Card.Title>Ringkasan</Card.Title>
				</Card.Header>
				<Card.Content class="flex flex-col gap-4">
					{#if !quote}
						<Skeleton class="h-24 w-full" />
					{:else}
						{#if quote.bundle}
							<div>
								<p class="text-hot font-mono text-[11px] tracking-[0.16em] uppercase">Promo bundel</p>
								<p class="font-medium">{quote.bundle.title}</p>
								<ul class="mt-2 flex flex-col gap-1.5 text-sm">
									{#each quote.bundle.items as it (itemSlug(it))}
										<li class="flex justify-between gap-3">
											<span class="min-w-0 truncate">{itemTitle(it)}</span>
											<span class="text-muted-foreground shrink-0 tabular-nums {it.owned ? '' : 'line-through'}">
												{it.owned ? 'sudah punya' : rupiah(itemPrice(it))}
											</span>
										</li>
									{/each}
								</ul>
							</div>
						{:else if quote.otherProduct}
							<div>
								<p class="font-medium">{quote.otherProduct.title}</p>
								<p class="text-muted-foreground text-sm">
									{quote.otherProduct.kind === 'SERVICE' ? 'Jasa · dikerjakan tim framix' : 'Unduhan · file di Produk saya'}
								</p>
							</div>
						{:else if quote.product && quote.plan}
							<div>
								<p class="font-medium">{quote.product.title}</p>
								<p class="text-muted-foreground text-sm">
									{quote.upgrade ? `Upgrade ${quote.upgrade.fromPlan.name} → ${quote.plan.name}` : 'Semua modul · akses selamanya'}
								</p>
							</div>
						{/if}

						<Field.Field data-invalid={!!couponError || undefined}>
							<Field.Label for="coupon">Kode kupon</Field.Label>
							{#if quote.coupon}
								<div class="flex items-center justify-between rounded-md border px-3 py-2 text-sm">
									<span class="font-medium">{quote.coupon.code}</span>
									<Button variant="ghost" size="icon-xs" onclick={removeCoupon} aria-label="Hapus kupon"><XIcon /></Button>
								</div>
							{:else}
								{#if quote.upgradeCoupon}
									<!-- An upgrade coupon this member qualifies for (e.g. bought the class in a bundle) -->
									<div class="border-hot/40 bg-hot/5 flex items-center justify-between gap-3 rounded-md border border-dashed px-3 py-2 text-sm">
										<span class="min-w-0">
											Kupon upgrade <span class="font-medium">{quote.upgradeCoupon.code}</span>
											<span class="text-muted-foreground">· hemat {rupiah(quote.upgradeCoupon.discount)}</span>
										</span>
										<Button size="sm" variant="outline" disabled={applying} aria-label="Pakai kupon {quote.upgradeCoupon.code}" onclick={() => applyCoupon(quote!.upgradeCoupon!.code)}>Pakai</Button>
									</div>
								{/if}
								<InputGroup.Root>
									<InputGroup.Input
										id="coupon"
										bind:value={couponInput}
										placeholder="Punya kupon?"
										maxlength={50}
										class="uppercase"
										aria-invalid={!!couponError || undefined}
										onkeydown={(e: KeyboardEvent) => e.key === 'Enter' && (e.preventDefault(), applyCoupon())}
									/>
									<InputGroup.Addon align="inline-end">
										<InputGroup.Button onclick={() => applyCoupon()} disabled={applying || !couponInput.trim()}>
											{#if applying}<Spinner />{/if} Pakai
										</InputGroup.Button>
									</InputGroup.Addon>
								</InputGroup.Root>
								{#if couponError}<Field.Error>{couponError}</Field.Error>{/if}
							{/if}
						</Field.Field>

						<Separator />
						<dl class="grid grid-cols-[1fr_auto] gap-y-2 text-sm">
							{#if quote.upgrade}
								<dt class="text-muted-foreground">Harga {quote.plan?.name}</dt>
								<dd class="text-right tabular-nums">{rupiah(quote.subtotal + quote.upgrade.credit)}</dd>
								<dt class="text-muted-foreground">Sudah punya {quote.upgrade.fromPlan.name}</dt>
								<dd class="text-hot text-right tabular-nums">−{rupiah(quote.upgrade.credit)}</dd>
								<dt class="text-muted-foreground">Bayar selisih</dt>
								<dd class="text-right tabular-nums">{rupiah(quote.subtotal)}</dd>
							{:else if quote.bundle}
								<dt class="text-muted-foreground">Harga satuan</dt>
								<dd class="text-muted-foreground text-right tabular-nums line-through">
									{rupiah(quote.bundle.items.reduce((t, i) => t + itemPrice(i), 0))}
								</dd>
								<dt class="text-muted-foreground">Harga bundel</dt>
								<dd class="text-right tabular-nums">{rupiah(quote.subtotal)}</dd>
							{:else}
								<dt class="text-muted-foreground">Harga</dt>
								<dd class="text-right tabular-nums">{rupiah(quote.subtotal)}</dd>
							{/if}
							{#if quote.discount}
								<dt class="text-muted-foreground">Diskon</dt>
								<dd class="text-right text-emerald-600 tabular-nums dark:text-emerald-400">−{rupiah(quote.discount)}</dd>
							{/if}
							<dt class="pt-2 font-semibold">Total</dt>
							<dd class="pt-2 text-right text-lg font-semibold tabular-nums">{rupiah(quote.total)}</dd>
						</dl>
					{/if}
				</Card.Content>
				<Card.Footer class="flex-col gap-3">
					<Button type="submit" form="checkout-form" class="w-full" disabled={!quote || paying}>
						{#if paying}<Spinner />{/if}
						{quote?.total === 0 ? 'Dapatkan akses' : `Bayar ${quote ? rupiah(quote.total) : ''}`}
					</Button>
					<p class="text-muted-foreground text-center text-xs">
						{quote?.total === 0
								? 'Akses langsung aktif tanpa pembayaran.'
								: 'Pembayaran diselesaikan di halaman DOKU. Tagihan berlaku 60 menit.'}
					</p>
				</Card.Footer>
			</Card.Root>
		</div>
	{/if}
</SiteContainer>
