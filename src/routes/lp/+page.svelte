<script lang="ts">
	import { onMount } from 'svelte';
	import ArrowRightIcon from '@lucide/svelte/icons/arrow-right';
	import CheckIcon from '@lucide/svelte/icons/check';
	import PlayIcon from '@lucide/svelte/icons/play';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import BrandMark from '$lib/components/brand-mark.svelte';
	import { isCourseItem } from '$lib/bundles.js';
	import ErrorAlert from '$lib/components/error-alert.svelte';
	import BuyBar from '$lib/components/home/buy-bar.svelte';
	import TrailerDialog from '$lib/components/learn/trailer-dialog.svelte';
	import Bands from '$lib/components/lp/bands.svelte';
	import Countdown from '$lib/components/lp/countdown.svelte';
	import HeroReel from '$lib/components/lp/hero-reel.svelte';
	import Kinetic from '$lib/components/lp/kinetic.svelte';
	import SlotPrice from '$lib/components/lp/slot-price.svelte';
	import TimeCost from '$lib/components/lp/time-cost.svelte';
	import Toy from '$lib/components/lp/toy.svelte';
	import TryIt from '$lib/components/lp/try-it.svelte';
	import BundleOffer from '$lib/components/catalog/bundle-offer.svelte';
	import { api } from '$lib/api.js';
	import { auth } from '$lib/auth.svelte.js';
	import { duration, rupiah } from '$lib/format.js';
	import { classPlan } from '$lib/learn.js';
	import { carousel, drift, enter, scrub } from '$lib/lp-motion.js';
	import { LP_PROMO, visitorOfferEnd } from '$lib/lp.js';
	import { storedReferral } from '$lib/referral.js';
	import type { CatalogBundle, CatalogDetail, CatalogItem, Quote } from '$lib/types.js';

	/**
	 * Sales page for social-media traffic (/lp), phone first: no site menu, one class, one button.
	 * The class, its price and syllabus come from the catalog (first class in the admin's order, or
	 * ?kelas=slug); the promo price and the visitor's own countdown (src/lib/lp.ts) only show while the API accepts
	 * the promo coupon.
	 */
	let item = $state<CatalogItem | null>(null);
	let detail = $state<CatalogDetail | null>(null);
	let promo = $state<{ coupon: string; price: number; end: number | null } | null>(null);
	/** A promo bundle that includes this class (e.g. "Paket Pelajar"), offered next to the class itself */
	let bundle = $state<CatalogBundle | null>(null);
	let bundleReferral = $state<{ coupon: string; price: number } | null>(null);
	let error = $state<unknown>(null);
	let loading = $state(true);
	const campaign = LP_PROMO;

	// Hero: the third word keeps flipping
	const ROLL = ['Ngobrol', 'Ngetik', 'Curhat', 'Nyuruh'];
	let roll = $state(0);
	onMount(() => {
		const id = setInterval(() => document.hidden || (roll = (roll + 1) % ROLL.length), 2000);
		return () => clearInterval(id);
	});

	onMount(async () => {
		try {
			const params = new URLSearchParams(location.search);
			const want = params.get('kelas');
			// ?coupon= (promo links), ?ref= (affiliate links), or an affiliate code remembered from an earlier visit
			const enteredCode = (params.get('coupon') ?? params.get('ref') ?? storedReferral() ?? '').trim().toUpperCase();
			const referral = /^[A-Z0-9_-]{3,50}$/.test(enteredCode) ? enteredCode : null;
			const sellable = (await api<CatalogItem[]>('/catalog', { auth: false })).filter((i) => classPlan(i.plans));
			const found = sellable.find((i) => i.slug === want) ?? sellable[0] ?? null;
			if (!found) return;
			const regular = classPlan(found.plans)!;
			const end = !referral && campaign ? visitorOfferEnd(campaign) : null;
			const coupon = referral ?? (end ? campaign?.coupon : undefined);
			const quote = (target: { productSlug: string; planCode: string } | { bundleSlug: string }, couponCode: string) =>
				api<Quote>('/checkout/quote', { auth: false, body: { ...target, couponCode } }).catch(() => null);
			const [d, q, offer] = await Promise.all([
				api<CatalogDetail>(`/catalog/${found.slug}`, { auth: false }).catch(() => null),
				coupon ? quote({ productSlug: found.slug, planCode: regular.code }, coupon) : null,
				api<CatalogBundle[]>('/catalog/bundles', { auth: false })
					.then((all) => all.find((b) => b.items.some((i) => isCourseItem(i) && i.product.slug === found.slug)) ?? null)
					.catch(() => null)
			]);
			// A referral link also discounts the bundle when the coupon is valid for it
			const bundleQuote = offer && referral ? await quote({ bundleSlug: offer.slug }, referral) : null;
			// Set together, so the page changes once instead of price, promo and syllabus popping in one by one
			detail = d;
			if (q?.coupon && (referral || (end && q.discount > 0))) {
				promo = { coupon: q.coupon.code, price: q.total, end: referral ? null : end };
			}
			bundle = offer;
			if (bundleQuote?.coupon) bundleReferral = { coupon: bundleQuote.coupon.code, price: bundleQuote.total };
			item = found;
		} catch (e) {
			error = e;
		} finally {
			loading = false;
		}
	});

	// The visitor's offer is over: the normal price really applies from now on
	const endPromo = () => (promo = null);
	$effect(() => {
		if (!promo?.end) return;
		const timer = setTimeout(endPromo, Math.max(0, promo.end - Date.now()));
		return () => clearTimeout(timer);
	});

	const plan = $derived(item ? classPlan(item.plans) : undefined);
	const price = $derived(promo?.price ?? plan?.price ?? 0);
	const before = $derived.by(() => {
		if (!item || !plan) return null;
		const was = Math.max(item.compareAtPrice ?? 0, plan.price);
		return was > price ? was : null;
	});
	const owned = $derived(!!item && (auth.user?.enrollments.some((e) => e.product.slug === item!.slug) ?? false));
	const buyHref = $derived(
		!item || !plan
			? '/courses'
			: owned
				? `/learn/${item.slug}`
				: `/checkout?course=${encodeURIComponent(item.slug)}&plan=${encodeURIComponent(plan.code)}${promo ? `&coupon=${encodeURIComponent(promo.coupon)}` : ''}`
	);
	const cta = $derived(owned ? 'Buka kelasmu' : 'Beli kelas');
	const modules = $derived((detail?.curriculum ?? []).filter((m) => m.lessons.length));
	const firstPreview = $derived(modules.flatMap((m) => m.lessons).find((l) => l.previewLessonId)?.previewLessonId ?? null);
	let trailerId = $state<string | null>(null);

	const points = $derived(
		item
			? [
					`${item.moduleCount} modul, ${item.lessonCount} pelajaran`,
					item.totalDurationSec ? `${duration(item.totalDurationSec)} materi` : '',
					'Semua modul langsung terbuka',
					'Akses selamanya'
				].filter(Boolean)
			: []
	);
	const CARD = ['blue', 'red', 'yellow', 'ink'];

	const FAQ = [
		{ q: 'Aku pemula. Bisa?', a: 'Bisa. Mulai dari nol, tanpa pengalaman ngedit dan tanpa coding.' },
		{ q: 'Butuh alat apa?', a: 'Laptop atau PC untuk edit dan render, plus akun Claude. Merekamnya boleh pakai HP.' },
		{ q: 'Habis bayar gimana?', a: 'Akunmu dibuat otomatis. Cek email untuk mengatur password, lalu langsung belajar.' },
		{ q: 'Bayarnya berkali-kali?', a: 'Tidak. Sekali bayar, semua modul di kelas ini terbuka selamanya.' }
	];
</script>

<svelte:head>
	<title>Capek ngedit? Ngobrol aja · framix</title>
	<meta name="description" content="Kelas ngedit video pakai AI. Bilang maunya apa, Claude yang ngerjain. Sekali bayar, akses selamanya." />
</svelte:head>

{#snippet buy(label: string, cls: string)}
	<a href={buyHref} class="cta {cls}">{label} <ArrowRightIcon class="size-6 shrink-0" strokeWidth={2.5} /></a>
{/snippet}

{#if item}
	<TrailerDialog slug={item.slug} bind:lessonId={trailerId} {buyHref} />
	{#if plan && !owned}
		<BuyBar title={promo ? 'Harga promo' : item.title} {price} {before} href={buyHref} hideOn="[data-buy], footer" />
	{/if}
{/if}

<div class="lp overflow-x-clip">
	<!-- Top bar: brand, and the countdown while the promo runs -->
	<div class="top sticky top-0 z-20 flex h-14 items-center justify-between gap-4 px-4">
		<span class="brand"><BrandMark class="min-h-11" /></span>
		{#if promo?.end && !owned}
			<div class="flex items-center gap-2 text-sm"><span class="hidden sm:inline">Harga promo habis dalam</span><span class="pill"><Countdown end={promo.end} /></span></div>
		{:else if !loading}
			<a href="/login" class="flex h-11 items-center px-2 font-semibold">Masuk</a>
		{/if}
	</div>

	<!-- ── Hero ── -->
	<section class="hero relative isolate overflow-clip">
		<span class="sh c1" aria-hidden="true"></span><span class="sh c2" aria-hidden="true"></span>
		<div class="wrap hero-layout relative grid min-h-[calc(100svh-3.5rem)] items-center gap-6 pt-6 pb-6 md:gap-x-10 md:pt-12 md:pb-10">
			<h1 class="giant pointer-events-none relative z-1" aria-label="Capek ngedit? Ngobrol aja.">
				{#each ['Capek', 'ngedit?'] as w, i (w)}
					<span class="ln" aria-hidden="true"><span class="up" style="--i:{i}">{w}</span></span>
				{/each}
				<span class="ln flip" aria-hidden="true">{#key roll}<span class="up hi fl" style="--i:{roll ? 0 : 2}">{ROLL[roll]}</span>{/key}</span>
				<span class="ln" aria-hidden="true"><span class="up hi" style="--i:3">aja.</span></span>
			</h1>
			<div class="late relative flex flex-col gap-3 md:gap-5">
				<p class="max-w-lg text-lg leading-snug font-medium md:text-2xl">Kelas ngedit video pakai AI. Bilang maunya apa, Claude yang ngerjain.</p>
				<div data-buy class="flex flex-col gap-3 md:max-w-lg">
					{@render buy(plan && !owned ? `${cta} · ${rupiah(price)}` : cta, 'yellow')}
					{#if bundle && !owned}
						<BundleOffer {bundle} price={bundleReferral?.price} coupon={bundleReferral?.coupon} compact />
					{/if}
					<p class="flex min-h-11 flex-wrap items-center justify-between gap-x-4 text-base">
						{#if before && !owned}<span><s class="opacity-75">{rupiah(before)}</s> <b>hemat {rupiah(before - price)}</b></span>{:else}<span>Sekali bayar, akses selamanya</span>{/if}
						{#if firstPreview}
							<button type="button" class="flex min-h-11 items-center gap-2 font-semibold underline underline-offset-4" onclick={() => (trailerId = firstPreview)}><PlayIcon class="size-4 fill-current" /> Trailer</button>
						{/if}
					</p>
				</div>
				{#if modules.length}
					<a href="#materi" class="w-fit text-sm font-semibold underline underline-offset-4">Lihat materi</a>
				{/if}
			</div>
			<div class="hero-video relative"><HeroReel /></div>
		</div>
	</section>

	<Bands />

	<!-- ── Try it ── -->
	<section class="paper relative isolate overflow-clip">
		<span use:drift class="sh par p1" aria-hidden="true"></span>
		<div class="wrap pt-28 pb-16 md:pt-40 md:pb-28">
			<Kinetic class="huge" lines={['Cobain.', 'Sekarang.']} />
			<div class="mt-8 md:mt-14"><TryIt onbuy="#harga" /></div>
		</div>
	</section>

	<!-- ── Statement: each line fills as it scrolls through the screen ── -->
	<section class="ink relative isolate overflow-clip">
		<span use:drift class="sh par i1" aria-hidden="true"></span><span use:drift class="sh par i2" aria-hidden="true"></span>
		<div class="wrap flex flex-col gap-10 py-24 md:gap-16 md:py-40">
			<p use:scrub={0.5} class="huge fill">Yang lain upload tiap hari.</p>
			<p use:scrub={0.5} class="huge fill odd" style="--f:#ef5a46">Kamu masih motong jeda.</p>
			<p use:scrub={0.55} class="huge fill" style="--f:#f2b705">Yang rajin muncul, yang diingat.</p>
		</div>
	</section>

	<!-- ── Your hours ── -->
	<section class="yellow relative isolate overflow-clip">
		<span use:drift class="sh par y1" aria-hidden="true"></span>
		<div class="wrap py-16 md:py-28">
			<Kinetic class="huge" lines={['Hitung waktumu', 'yang hilang.']} />
			<div class="mt-12 md:mt-16"><TimeCost /></div>
		</div>
	</section>

	<!-- ── Syllabus: swipe ── -->
	{#if modules.length || loading}
		<section id="materi" class="paper relative isolate scroll-mt-14 overflow-clip">
			<div class="wrap pt-16 md:pt-28"><Kinetic class="huge" lines={['Ini yang', 'kamu dapat.']} /></div>
			<!-- svelte-ignore a11y_no_noninteractive_tabindex (a scroll area must be reachable by keyboard) -->
			<ul use:carousel class="swipe flex snap-x snap-mandatory gap-3 overflow-x-auto py-10 md:pb-28" tabindex="0" aria-label="Modul kelas, geser ke samping">
				{#if loading}
					{#each [0, 1] as i (i)}<li class="card {CARD[i]} ph shrink-0 rounded-[2rem]" aria-hidden="true"></li>{/each}
				{/if}
				{#each modules as m, i (i)}
					{@const preview = m.lessons.find((l) => l.previewLessonId)?.previewLessonId}
					<li class="card {CARD[i % CARD.length]} relative isolate flex shrink-0 snap-center flex-col justify-between overflow-hidden rounded-[2rem] p-6">
						<span class="mod" aria-hidden="true">{i + 1}</span>
						<div>
							<p class="font-medium">{m.lessons.length} pelajaran</p>
							<h3 class="mt-2 text-4xl leading-none font-bold tracking-[-0.04em]">{m.title}</h3>
						</div>
						<div class="flex flex-col gap-5">
							<ul class="flex flex-col">
								{#each m.lessons.slice(0, 4) as l, li (li)}<li class="truncate border-t border-current/25 py-2.5 font-medium">{l.title}</li>{/each}
								{#if m.lessons.length > 4}<li class="border-t border-current/25 py-2.5 font-medium">+ {m.lessons.length - 4} lagi</li>{/if}
							</ul>
							{#if preview}
								<button type="button" class="watch" onclick={() => (trailerId = preview)}><PlayIcon class="size-4 fill-current" /> Tonton trailer</button>
							{/if}
						</div>
					</li>
				{/each}
			</ul>
		</section>
	{/if}

	<!-- ── Price ── -->
	<section id="harga" class="blue relative isolate scroll-mt-14 overflow-clip">
		<span class="sh b1" aria-hidden="true"></span><span class="sh b2" aria-hidden="true"></span>
		<div data-buy class="wrap py-16 md:py-28">
			{#if error}
				<ErrorAlert {error} />
			{:else if plan && item}
				{#if owned}
					<h2 class="huge">Kelas ini sudah punyamu.</h2>
				{:else}
					<Kinetic class="huge" lines={promo ? ['Harga promo', 'kelas ini.'] : ['Sekali bayar.', 'Selesai.']} />
					{#if promo?.end && campaign}
						<div class="mt-8 md:max-w-xl">
							<Countdown big end={promo.end} />
							<p class="mt-3 text-sm">Setelah itu kembali ke harga normal.</p>
						</div>
					{/if}
					{#if promo && !promo.end}
						<p class="mt-4 text-sm font-semibold">Kupon {promo.coupon} sudah diterapkan.</p>
					{/if}
					<div class="mt-10 md:mt-14">
						{#if before}<p use:enter class="was flex items-center gap-4 text-2xl font-medium"><span class="sr-only">Harga sebelumnya </span><span class="strike opacity-80">{rupiah(before)}</span><span class="stamp" aria-hidden="true">-{Math.round((1 - price / before) * 100)}%</span></p>{/if}
						<SlotPrice class="price" text={rupiah(price)} />
					</div>
				{/if}
				<ul class="mt-8 grid gap-3 text-lg font-medium sm:grid-cols-2 md:max-w-3xl">
					{#each points as pt, i (pt)}<li use:enter class="pt flex items-center gap-3" style="--i:{i}"><span class="tick"><CheckIcon class="size-4" strokeWidth={4} /></span>{pt}</li>{/each}
				</ul>
				<div class="mt-9 md:max-w-lg">{@render buy(cta, 'yellow')}</div>
				{#if bundle && !owned}
					<div id="bundel" class="mt-5 scroll-mt-20 md:max-w-lg">
						<BundleOffer {bundle} price={bundleReferral?.price} coupon={bundleReferral?.coupon} />
					</div>
				{/if}
			{:else if loading}
				<!-- Same height as the loaded block, so nothing below jumps -->
				<h2 class="huge">Sekali bayar. Selesai.</h2>
				<div class="ph mt-8 h-24 rounded-2xl md:max-w-xl" aria-hidden="true"></div>
				<div class="ph mt-10 h-32 rounded-2xl md:mt-14 md:max-w-2xl" aria-hidden="true"></div>
				<div class="ph mt-8 h-40 rounded-2xl sm:h-20 md:max-w-3xl" aria-hidden="true"></div>
				<div class="ph mt-9 h-17 rounded-[1.35rem] md:max-w-lg" aria-hidden="true"></div>
			{:else}
				<h2 class="huge">Segera dibuka.</h2>
			{/if}
		</div>
	</section>

	<!-- ── FAQ ── -->
	<section class="paper relative isolate overflow-clip">
		<span use:drift class="sh par p2" aria-hidden="true"></span>
		<div class="wrap py-16 md:py-28">
			<Kinetic class="huge" lines={['Masih mikir?']} wave={0} />
			<div class="mt-8 md:max-w-3xl">
				{#each FAQ as f (f.q)}
					<details name="faq" class="border-t-2 border-[#141414] last:border-b-2">
						<summary class="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 py-4 text-xl font-semibold tracking-tight md:text-2xl">{f.q}<PlusIcon class="plus size-6 shrink-0" /></summary>
						<p class="max-w-xl pb-6 text-lg leading-relaxed">{f.a}</p>
					</details>
				{/each}
			</div>
		</div>
	</section>

	<!-- ── Closing ── -->
	<section class="red relative isolate overflow-clip">
		<span class="sh r1" aria-hidden="true"></span><span class="sh r2" aria-hidden="true"></span>
		<div data-buy class="wrap relative flex min-h-[92svh] flex-col justify-between py-16 md:gap-10 md:py-24">
			<Kinetic class="giant last" lines={['Besok,', 'atau', 'sekarang?']} wave={2} />
			<Toy seed={2} colors={['#f2b705', '#f2e9dc', '#141414', '#1e3f8f']} class="relative -mx-5 min-h-44 flex-1 md:absolute! md:inset-y-0 md:right-5 md:left-1/2 md:mx-0" />
			<div class="relative pt-4 md:max-w-lg">
				{@render buy(plan && !owned ? `${cta} · ${rupiah(price)}` : cta, 'white')}
				{#if promo?.end && !owned}<div class="mt-4 flex flex-wrap items-center gap-2 text-sm">Promo habis dalam <Countdown end={promo.end} /></div>{/if}
			</div>
		</div>
	</section>

	<footer class="ink">
		<div class="wrap flex flex-wrap items-center justify-between gap-4 py-8 text-sm">
			<span>© {new Date().getFullYear()} framix</span>
			<nav class="flex gap-2" aria-label="Tautan lain">
				<a href="/" class="flex min-h-11 items-center px-2">Beranda</a>
				<a href="/login" class="flex min-h-11 items-center px-2">Sudah beli? Masuk</a>
			</nav>
		</div>
	</footer>
</div>

<style>
	/* Own fixed palette (the logo colors as full blocks), the same in light and dark mode */
	.lp {
		font-family: var(--font-display);
		-webkit-tap-highlight-color: transparent;
	}
	.wrap {
		width: 100%;
		max-width: 76rem;
		margin-inline: auto;
		padding-inline: 1.25rem;
	}
	.hero,
	.blue {
		background: #1e3f8f;
		color: #fff;
	}
	.paper {
		background: #f2e9dc;
		color: #141414;
	}
	.ink {
		background: #141414;
		color: #f2e9dc;
	}
	.yellow {
		background: #f2b705;
		color: #141414;
	}
	.red {
		background: #c9261b;
		color: #fff;
	}
	.top {
		background: #141414;
		color: #fff;
	}
	.brand :global(*) {
		color: #fff;
	}
	.pill {
		padding: 0.35rem 0.75rem;
		border-radius: 0.6rem;
		background: #f2b705;
		color: #141414;
		font-size: 1.05rem;
	}

	/* ── Type ── */
	@media (min-width: 768px) {
		.hero-layout {
			grid-template-columns: minmax(0, 1fr) minmax(0, 0.8fr);
			grid-template-rows: 1fr auto;
		}
		.hero-video {
			grid-column: 2;
			grid-row: 1 / 3;
		}
		.hero .giant {
			font-size: clamp(4.5rem, min(10.4vw, 15svh), 9rem);
		}
	}
	:global(.lp .giant) {
		font-size: clamp(4rem, min(23.5vw, 17svh), 14rem);
		font-weight: 700;
		line-height: 0.84;
		letter-spacing: -0.065em;
	}
	:global(.lp .giant.last) {
		font-size: clamp(3.4rem, min(18.6vw, 19svh), 14rem);
	}
	:global(.lp .huge) {
		font-size: clamp(3.2rem, 15.5vw, 8.5rem);
		font-weight: 700;
		line-height: 0.88;
		letter-spacing: -0.06em;
		text-wrap: balance;
	}
	:global(.lp .price) {
		font-size: clamp(3rem, 16.8vw, 11rem);
		font-weight: 700;
		line-height: 0.9;
		letter-spacing: -0.065em;
		white-space: nowrap;
		font-variant-numeric: tabular-nums;
	}
	/* Hero words slide up out of their line */
	.ln {
		display: block;
		overflow: hidden;
		padding: 0.06em 0.06em 0.16em 0;
		margin: -0.06em 0 -0.16em;
	}
	.up {
		display: inline-block;
		animation: up 900ms cubic-bezier(0.16, 1, 0.3, 1) calc(var(--i) * 110ms + 80ms) both;
	}
	.up.hi {
		color: #f2b705;
	}
	.fl {
		transform-origin: 0 100%;
		animation-duration: 650ms;
	}
	@keyframes up {
		from {
			transform: translateY(110%) rotate(6deg);
		}
	}
	.late {
		animation: late 700ms ease-out 620ms both;
	}
	@keyframes late {
		from {
			opacity: 0;
			transform: translateY(16px);
		}
	}
	/* Statement lines slide in from the sides and fill with color; --p comes from use:scrub */
	.fill {
		--x: calc((1 - var(--p, 1)) * 22vw);
		background: linear-gradient(90deg, var(--f, #f2e9dc) 50%, rgb(242 233 220 / 0.16) 50%) calc((1 - var(--p, 1)) * 100%) 0 / 200% 100%;
		-webkit-background-clip: text;
		background-clip: text;
		color: transparent;
		padding-bottom: 0.12em;
		transform: translateX(var(--x));
		will-change: transform;
	}
	.fill.odd {
		transform: translateX(calc(var(--x) * -1));
	}
	/* Background shapes travel against the scroll; --s comes from use:drift */
	.par {
		transform: translateY(calc(var(--s, 0) * 5rem)) rotate(calc(var(--s, 0) * 24deg));
	}

	.ph:not(.card) {
		background: color-mix(in srgb, currentColor 14%, transparent);
	}
	.card.ph {
		opacity: 0.35;
	}

	/* ── Buttons ── */
	.cta {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		width: 100%;
		min-height: 4.25rem;
		padding: 0.75rem 1.3rem;
		border-radius: 1.35rem;
		font-size: clamp(1rem, 4.6vw, 1.4rem);
		font-weight: 700;
		letter-spacing: -0.02em;
		touch-action: manipulation;
		transition: transform 260ms cubic-bezier(0.34, 1.56, 0.64, 1);
	}
	/* A shine crosses the button now and then */
	.cta {
		position: relative;
		overflow: hidden;
	}
	.cta::after {
		content: '';
		position: absolute;
		inset: 0 auto 0 0;
		width: 35%;
		background: linear-gradient(100deg, transparent, rgb(255 255 255 / 0.55), transparent);
		transform: translateX(-140%);
		animation: shine 3.4s ease-in-out infinite;
	}
	@keyframes shine {
		55%,
		100% {
			transform: translateX(400%);
		}
	}
	.cta:active {
		transform: scale(0.95);
	}
	.cta.yellow {
		background: #f2b705;
		color: #141414;
	}
	.cta.white {
		background: #fff;
		color: #141414;
	}
	.cta :global(svg) {
		animation: nudge 1.6s cubic-bezier(0.65, 0, 0.35, 1) infinite;
	}
	@keyframes nudge {
		50% {
			transform: translateX(6px);
		}
	}
	.cta:focus-visible,
	.watch:focus-visible {
		outline: 3px solid currentColor;
		outline-offset: 3px;
	}
	/* Old price gets crossed out, then the discount lands */
	.strike {
		position: relative;
	}
	.strike::after {
		content: '';
		position: absolute;
		left: -4%;
		top: 52%;
		width: 108%;
		height: 3px;
		background: #f2b705;
		rotate: -4deg;
		transform-origin: 0 50%;
	}
	.stamp {
		padding: 0.2rem 0.65rem;
		border-radius: 0.7rem;
		background: #f2b705;
		color: #141414;
		font-weight: 700;
		letter-spacing: -0.03em;
		animation: wobble 2.6s ease-in-out infinite;
	}
	.was:global([data-wait]) .strike::after {
		transform: scaleX(0);
	}
	.was:global([data-in]) .strike::after {
		animation: cross 500ms cubic-bezier(0.65, 0, 0.35, 1) 250ms both;
	}
	.was:global([data-in]) .stamp {
		animation:
			slam 450ms cubic-bezier(0.34, 1.56, 0.64, 1) 700ms both,
			wobble 2.6s ease-in-out 1.2s infinite;
	}
	@keyframes cross {
		from {
			transform: scaleX(0);
		}
	}
	@keyframes slam {
		from {
			opacity: 0;
			scale: 3;
		}
	}
	@keyframes wobble {
		0%,
		100% {
			rotate: -4deg;
		}
		50% {
			rotate: 5deg;
		}
	}
	.pt:global([data-wait]) {
		opacity: 0;
	}
	.pt:global([data-in]) {
		animation: slidein 600ms cubic-bezier(0.2, 1.4, 0.4, 1) calc(var(--i) * 110ms) both;
	}
	@keyframes slidein {
		from {
			opacity: 0;
			transform: translateX(-2rem);
		}
	}
	.tick {
		display: grid;
		place-items: center;
		flex-shrink: 0;
		width: 1.75rem;
		height: 1.75rem;
		border-radius: 0.5rem;
		background: #f2b705;
		color: #141414;
	}

	/* ── Swipe cards ── */
	.swipe {
		padding-inline: max(1.25rem, calc((100vw - 76rem) / 2 + 1.25rem));
		scrollbar-width: none;
	}
	.swipe::-webkit-scrollbar {
		display: none;
	}
	.card {
		transform: rotate(calc(var(--k, 0) * 7deg)) scale(calc(1 - max(var(--k, 0), var(--k, 0) * -1) * 0.1));
		transform-origin: 50% 85%;
		width: min(80vw, 24rem);
		min-height: 24rem;
	}
	.mod {
		transform: translateX(calc(var(--k, 0) * -6rem));
		position: absolute;
		z-index: -1;
		right: -0.06em;
		bottom: -0.2em;
		font-size: 20rem;
		font-weight: 700;
		line-height: 1;
		letter-spacing: -0.08em;
		opacity: 0.13;
	}
	.watch {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.6rem;
		min-height: 3.25rem;
		border-radius: 1rem;
		background: #fff;
		color: #141414;
		font-weight: 700;
	}

	details[open] p {
		animation: late 380ms cubic-bezier(0.22, 1, 0.36, 1) both;
	}
	details[open] summary :global(.plus) {
		transform: rotate(45deg);
	}
	summary :global(.plus) {
		transition: transform 300ms cubic-bezier(0.34, 1.56, 0.64, 1);
	}
	summary::-webkit-details-marker {
		display: none;
	}

	/* ── Bauhaus shapes behind each block ── */
	.sh {
		position: absolute;
		z-index: -1;
	}
	.c1 {
		top: -30vw;
		right: -26vw;
		width: 78vw;
		max-width: 46rem;
		aspect-ratio: 1;
		border-radius: 50%;
		background: #d72b1f;
		animation: drift 9s ease-in-out infinite alternate;
	}
	.c2 {
		left: 0;
		bottom: 0;
		width: 52vw;
		max-width: 30rem;
		aspect-ratio: 1;
		border-radius: 0 100% 0 0;
		background: #17327a;
	}
	@keyframes drift {
		to {
			transform: translate(-5%, 6%) rotate(8deg);
		}
	}
	.p1 {
		top: -10vw;
		right: -10vw;
		width: 46vw;
		max-width: 26rem;
		aspect-ratio: 1;
		border-radius: 50%;
		background: #e7d9c4;
	}
	.p2 {
		right: 0;
		bottom: 0;
		width: 44vw;
		max-width: 24rem;
		aspect-ratio: 1;
		border-radius: 100% 0 0 0;
		background: #e7d9c4;
	}
	.i1 {
		left: -20vw;
		top: 12%;
		width: 60vw;
		max-width: 34rem;
		aspect-ratio: 1;
		border-radius: 50%;
		background: #1c1b22;
	}
	.i2 {
		right: -10vw;
		bottom: -8vw;
		width: 50vw;
		max-width: 28rem;
		aspect-ratio: 1;
		background: #201a18;
		rotate: 18deg;
	}
	.y1 {
		right: -14vw;
		top: -14vw;
		width: 60vw;
		max-width: 34rem;
		aspect-ratio: 1;
		border-radius: 0 0 0 100%;
		background: #ffcb2e;
	}
	.b1 {
		right: -22vw;
		top: 18%;
		width: 66vw;
		max-width: 38rem;
		aspect-ratio: 1;
		border-radius: 50%;
		background: #24489f;
		animation: drift 9s ease-in-out infinite alternate;
	}
	.b2 {
		right: 0;
		bottom: 0;
		width: 34vw;
		max-width: 18rem;
		aspect-ratio: 1;
		background: #d72b1f;
		clip-path: polygon(0 100%, 100% 0, 100% 100%);
	}
	.r1 {
		right: -20vw;
		bottom: -14vw;
		width: 74vw;
		max-width: 44rem;
		aspect-ratio: 1;
		border-radius: 50%;
		background: #b51f15;
	}
	.r2 {
		right: 0;
		top: 0;
		width: 30vw;
		max-width: 16rem;
		aspect-ratio: 1;
		border-radius: 0 0 0 100%;
		background: #f2b705;
	}

	@media (max-width: 640px) and (max-height: 720px) {
		.late p {
			font-size: 1.1rem;
		}
		.cta {
			min-height: 3.75rem;
		}
	}
	@media (width < 768px) {
		.hero .giant {
			font-size: clamp(3.25rem, 16vw, 6rem);
		}
	}
</style>
