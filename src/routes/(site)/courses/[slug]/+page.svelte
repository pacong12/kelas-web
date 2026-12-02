<script lang="ts">
	import ArrowLeftIcon from '@lucide/svelte/icons/arrow-left';
	import ArrowRightIcon from '@lucide/svelte/icons/arrow-right';
	import CheckIcon from '@lucide/svelte/icons/check';
	import CirclePlayIcon from '@lucide/svelte/icons/circle-play';
	import LockIcon from '@lucide/svelte/icons/lock';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import SearchXIcon from '@lucide/svelte/icons/search-x';
	import { page } from '$app/state';
	import * as Accordion from '$lib/components/ui/accordion/index.js';
	import { isCourseItem } from '$lib/bundles.js';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Empty from '$lib/components/ui/empty/index.js';
	import { Skeleton } from '$lib/components/ui/skeleton/index.js';
	import Aura from '$lib/components/aura.svelte';
	import HighlightTitle from '$lib/components/highlight-title.svelte';
	import CourseCover from '$lib/components/learn/course-cover.svelte';
	import LessonThumb from '$lib/components/learn/lesson-thumb.svelte';
	import TrailerDialog from '$lib/components/learn/trailer-dialog.svelte';
	import BundleCard from '$lib/components/catalog/bundle-card.svelte';
	import ErrorAlert from '$lib/components/error-alert.svelte';
	import { api, ApiError } from '$lib/api.js';
	import { auth } from '$lib/auth.svelte.js';
	import { duration, rupiah } from '$lib/format.js';
	import { classPlan } from '$lib/learn.js';
	import { countUp, reveal, tilt } from '$lib/motion.js';
	import { cn } from '$lib/utils.js';
	import type { CatalogBundle, CatalogDetail, Plan, Quote } from '$lib/types.js';

	const slug = $derived(page.params.slug!);

	let course = $state<CatalogDetail | null>(null);
	let error = $state<unknown>(null);
	$effect(() => {
		const s = slug;
		course = null;
		error = null;
		api<CatalogDetail>(`/catalog/${s}`, { auth: false }).then(
			(c) => (course = c),
			(err) => (error = err)
		);
	});

	// Promo bundles that include this class
	let bundles = $state<CatalogBundle[]>([]);
	$effect(() => {
		const s = slug;
		api<CatalogBundle[]>('/catalog/bundles', { auth: false }).then(
			(all) => (bundles = all.filter((b) => b.items.some((i) => isCourseItem(i) && i.product.slug === s))),
			() => (bundles = [])
		);
	});

	/** The member's enrollment in this class (any plan). */
	const enrollment = $derived(auth.user?.enrollments.find((e) => e.product.slug === slug));
	const owned = $derived(!!enrollment);
	const ownedTier = $derived(enrollment?.tier ?? 0);
	/** Price of the plan the member owns: the local guess for an upgrade until the quote arrives */
	const ownedPrice = $derived(course?.plans.find((p) => p.code === enrollment?.planCode)?.price ?? 0);
	/**
	 * What an upgrade really costs, per plan code, from the checkout quote: the backend caps the credit
	 * at what the member actually paid (e.g. a class bought inside a bundle), so the list-price
	 * difference can be wrong.
	 */
	let upgradeTotals = $state<Record<string, number>>({});
	$effect(() => {
		const c = course;
		const tier = ownedTier;
		upgradeTotals = {};
		if (!c || tier === 0) return;
		for (const p of c.plans.filter((x) => x.tier > tier)) {
			api<Quote>('/checkout/quote', { body: { productSlug: c.slug, planCode: p.code } }).then(
				(q) => (upgradeTotals = { ...upgradeTotals, [p.code]: q.subtotal }),
				() => {}
			);
		}
	});
	const upgradeCost = (p: Plan) => upgradeTotals[p.code] ?? p.price - ownedPrice;
	/** No credit at all (e.g. access granted by an admin): the full price, so don't call it a difference */
	const fullPrice = (p: Plan) => upgradeCost(p) >= p.price;
	/** Highest plan: what a single-plan class sells, and the featured card when there are several. */
	const plan = $derived(classPlan(course?.plans ?? []));
	/** Several plans (e.g. Dasar / Pro): show a card per plan and which modules each opens. */
	const tiered = $derived((course?.plans.length ?? 0) > 1);
	const upgradable = $derived(owned && !!plan && plan.tier > ownedTier);
	/** Hero price: the cheapest way in. */
	const fromPrice = $derived(tiered ? (course?.startingPrice ?? plan?.price ?? 0) : (plan?.price ?? 0));

	const lessonsFor = (tier: number) =>
		course?.curriculum.flatMap((m) => m.lessons.filter((l) => Math.max(m.minTier, l.minTier) <= tier)) ?? [];
	const PLAN_TONES = ['var(--primary)', 'var(--hot)', 'var(--bh-yellow)'];
	const checkoutHref = (p: Plan) => `/checkout?course=${encodeURIComponent(slug)}&plan=${encodeURIComponent(p.code)}`;

	/** Free trailer: plays in a popup for anyone, no sign-in (accounts only exist after a purchase). */
	let trailerId = $state<string | null>(null);

	const buyHref = $derived(tiered ? '#beli' : plan ? checkoutHref(plan) : '#beli');

	const firstPreview = $derived(
		course?.curriculum.flatMap((m) => m.lessons).find((l) => l.previewLessonId)?.previewLessonId ?? null
	);
	const notFound = $derived(error instanceof ApiError && error.status === 404);

	// Running price while counting up; countUp always ends on the exact value
	const countRupiah = (n: number) => rupiah(Math.round(n));
	const minutes = (sec: number) => Math.max(1, Math.round(sec / 60));
</script>

{#if course}<TrailerDialog {slug} bind:lessonId={trailerId} {buyHref} />{/if}

<svelte:head><title>{course?.title ?? 'Kelas'} · framix</title></svelte:head>

<div class="mx-auto w-full max-w-6xl overflow-x-clip px-4 pt-8 pb-24">
	<Button variant="ghost" size="sm" href="/courses" class="group/back -ml-3">
		<ArrowLeftIcon class="transition-transform group-hover/back:-translate-x-1" /> Semua kelas
	</Button>

	{#if notFound}
		<Empty.Root class="border-border mt-10 rounded-2xl border border-dashed">
			<Empty.Header>
				<Empty.Media variant="icon"><SearchXIcon /></Empty.Media>
				<Empty.Title>Kelas tidak ditemukan</Empty.Title>
				<Empty.Description>Kelas ini mungkin sudah tidak dijual.</Empty.Description>
			</Empty.Header>
			<Empty.Content><Button href="/courses">Lihat katalog</Button></Empty.Content>
		</Empty.Root>
	{:else if error}
		<div class="mt-10"><ErrorAlert {error} /></div>
	{:else if !course}
		<div class="mt-10 grid gap-10 md:grid-cols-2">
			<div class="flex flex-col gap-4"><Skeleton class="h-14 w-3/4" /><Skeleton class="h-20 w-full" /><Skeleton class="h-11 w-48 rounded-full" /></div>
			<Skeleton class="aspect-video w-full rounded-2xl" />
		</div>
	{:else}
		<!-- ── Hero ── -->
		<section class="mt-8 grid grid-cols-1 items-center gap-12 md:grid-cols-2 lg:gap-16">
			<div class="order-last flex min-w-0 flex-col gap-6 md:order-first">
				<p class="rise eyebrow">Kelas framix</p>
				<HighlightTitle tag="h1" lines={[course.title.split(' ')]} class="text-[clamp(2.5rem,5.2vw,4.25rem)]" />
				{#if course.description}
					<p class="rise text-muted-foreground max-w-lg text-lg leading-relaxed" style="--d:260ms">{course.description}</p>
				{/if}
				{#if !owned && plan}
					<div class="rise flex flex-wrap items-baseline gap-x-3 gap-y-1" style="--d:340ms">
						{#if tiered}<span class="text-muted-foreground text-sm">Mulai</span>{/if}
						<span
							class="text-4xl font-semibold tracking-tight tabular-nums"
							use:countUp={{ value: fromPrice, format: countRupiah, delay: 300 }}
						></span>
						{#if course.compareAtPrice && course.compareAtPrice > fromPrice}
							<span class="text-muted-foreground line-through">{rupiah(course.compareAtPrice)}</span>
							<span class="border-foreground/15 rounded-full border px-2.5 py-0.5 text-xs font-medium">
								Hemat {Math.round((1 - fromPrice / course.compareAtPrice) * 100)}%
							</span>
						{/if}
					</div>
				{/if}
				<div class="rise flex flex-wrap gap-3" style="--d:420ms">
					{#if owned}
						<Button size="lg" href="/learn/{course.slug}" class="group/cta">
							Buka kelas <ArrowRightIcon class="transition-transform group-hover/cta:translate-x-1" />
						</Button>
						{#if upgradable}<Button size="lg" variant="outline" href="#beli">Upgrade paket</Button>{/if}
					{:else}
						<Button size="lg" href={buyHref} class="group/cta">
							{tiered ? 'Pilih paket' : 'Beli kelas ini'} <ArrowRightIcon class="transition-transform group-hover/cta:translate-x-1" />
						</Button>
					{/if}
					{#if firstPreview && !owned}
						<Button size="lg" variant="outline" onclick={() => (trailerId = firstPreview)}>
							<span class="play relative grid place-items-center"><CirclePlayIcon /></span> Tonton trailer
						</Button>
					{/if}
				</div>
			</div>

			<div class="rise relative isolate min-w-0" style="--d:150ms">
				<Aura strength={0.5} />
				<div use:tilt={4} class="border-border overflow-hidden rounded-2xl border shadow-[0_40px_120px_-60px_rgb(0_0_0/0.7)]">
					<CourseCover title={course.title} coverUrl={course.coverUrl} />
				</div>
			</div>
		</section>

		<!-- ── Stats ── -->
		<section use:reveal class="border-border mt-20 grid grid-cols-3 border-y" aria-label="Isi kelas">
			{#each [{ v: course.moduleCount, l: 'Modul' }, { v: course.lessonCount, l: 'Pelajaran' }, { v: minutes(course.totalDurationSec), l: 'Menit materi' }] as s, i (s.l)}
				<div class="border-border flex flex-col gap-2 py-8 {i > 0 ? 'border-l pl-6' : ''}">
					<span class="display text-4xl tabular-nums sm:text-5xl" use:countUp={{ value: s.v, delay: i * 100 }}></span>
					<span class="text-muted-foreground text-sm">{s.l}</span>
				</div>
			{/each}
		</section>

		<!-- ── Buy: a card per plan (Dasar / Pro …), or one price that opens everything ── -->
		{#if tiered && plan}
			<section id="beli" class="mt-24 scroll-mt-24 md:mt-32">
				<div use:reveal>
					<p class="eyebrow">Paket</p>
					<HighlightTitle
						lines={[['Bayar', 'sekali,'], ['akses', 'sesuai', 'paket.']]}
						stops={[1, 4]}
						class="mt-5 text-[clamp(2.25rem,5vw,3.75rem)]"
					/>
				</div>
				<div class={cn('mt-12 grid items-stretch gap-5 md:grid-cols-2', course.plans.length > 2 && 'lg:grid-cols-3')}>
					{#each course.plans as p, i (p.code)}
						{@const included = lessonsFor(p.tier)}
						{@const secs = included.reduce((t, l) => t + (l.durationSec ?? 0), 0)}
						{@const top = p.code === plan.code}
						<div use:reveal style="--d:{i * 110}ms" class="relative isolate flex">
							{#if top}<Aura strength={0.45} />{/if}
							<!-- Featured plan: a thin light sweeps around its edge -->
							<div class={cn('relative flex flex-1 rounded-2xl', top && 'edge overflow-hidden p-px')}>
								{#if top}<span class="edge-spin" aria-hidden="true"></span>{/if}
								<div class={cn('bg-card relative flex flex-1 flex-col gap-6 rounded-2xl p-7', !top && 'border-border border')}>
									<div class="flex items-center justify-between gap-3">
										<p class="text-lg font-semibold">{p.name}</p>
										{#if top}<Badge variant="outline" class="border-foreground/20">Terlengkap</Badge>{/if}
									</div>
									{#if ownedTier > 0 && p.tier > ownedTier}
										<!-- Upgrade: pay only the difference -->
										<div class="flex flex-col gap-1">
											<p class="flex items-baseline gap-2">
												<span
													class="text-4xl font-semibold tracking-tight tabular-nums"
													use:countUp={{ value: upgradeCost(p), format: (n) => (fullPrice(p) ? '' : '+') + countRupiah(n), delay: 200 + i * 110 }}
												></span>
												{#if !fullPrice(p)}<span class="text-muted-foreground text-sm line-through">{rupiah(p.price)}</span>{/if}
											</p>
											<p class="text-hot text-xs font-medium">
												{fullPrice(p) ? 'Harga penuh: paketmu sekarang bukan dari pembelian' : 'Upgrade, bayar selisihnya saja'}
											</p>
										</div>
									{:else}
										<p class="flex items-baseline gap-2">
											<span
												class="text-4xl font-semibold tracking-tight tabular-nums"
												use:countUp={{ value: p.price, format: countRupiah, delay: 200 + i * 110 }}
											></span>
										</p>
									{/if}
									<ul class="border-border flex flex-1 flex-col gap-3 border-t pt-6 text-sm">
										{#if course.lessonCount > 0}
											<li class="flex items-center gap-3" style="--c:0">
												<span class="tick"><CheckIcon class="size-3" strokeWidth={3} /></span>{included.length} dari {course.lessonCount} pelajaran
											</li>
										{/if}
										{#if secs}
											<li class="flex items-center gap-3" style="--c:1">
												<span class="tick"><CheckIcon class="size-3" strokeWidth={3} /></span>{duration(secs)} materi
											</li>
										{/if}
										<li class="flex items-center gap-3" style="--c:2">
											<span class="tick"><CheckIcon class="size-3" strokeWidth={3} /></span>Materi pendukung paket {p.name}
										</li>
										<li class="flex items-center gap-3" style="--c:3">
											<span class="tick"><CheckIcon class="size-3" strokeWidth={3} /></span>Akses selamanya
										</li>
									</ul>
									{#if ownedTier >= p.tier}
										<Button variant="secondary" size="lg" class="w-full" href="/learn/{course.slug}">
											{enrollment?.planCode === p.code ? 'Paketmu · Buka kelas' : 'Sudah termasuk paketmu'}
										</Button>
									{:else}
										<Button size="lg" class="group/buy w-full" variant={top ? 'default' : 'outline'} href={checkoutHref(p)}>
											{ownedTier > 0 ? `Upgrade ke ${p.name}` : `Beli paket ${p.name}`}
											<ArrowRightIcon class="transition-transform group-hover/buy:translate-x-1" />
										</Button>
									{/if}
								</div>
							</div>
						</div>
					{/each}
				</div>

				<!-- Which modules each plan opens -->
				{#if course.curriculum.length}
					<div use:reveal class="border-border mt-16 overflow-x-auto rounded-2xl border">
						<table class="compare w-full min-w-[32rem] text-sm">
							<caption class="sr-only">Modul yang terbuka di tiap paket</caption>
							<thead>
								<tr class="border-border border-b">
									<th scope="col" class="p-5 text-left font-semibold">Modul</th>
									{#each course.plans as p, pi (p.code)}
										<th scope="col" class="w-36 p-5 text-center font-semibold" style="--t:{PLAN_TONES[pi % PLAN_TONES.length]}">
											<span class="tone-bar"></span>{p.name}
										</th>
									{/each}
								</tr>
							</thead>
							<tbody>
								{#each course.curriculum as mod, mi (mi)}
									<tr class="border-border hover:bg-foreground/[0.03] border-b transition-colors last:border-b-0">
										<th scope="row" class="p-5 text-left font-normal">
											<span class="text-muted-foreground mr-3 font-mono text-xs">{String(mi + 1).padStart(2, '0')}</span>
											<span class="font-medium">{mod.title}</span>
											<span class="text-muted-foreground ml-1 text-xs">· {mod.lessons.length} pelajaran</span>
										</th>
										{#each course.plans as p, pi (p.code)}
											<td class="p-5 text-center" style="--t:{PLAN_TONES[pi % PLAN_TONES.length]}">
												{#if p.tier >= mod.minTier}
													<span class="yes" title="Termasuk"><CheckIcon class="size-3.5" strokeWidth={3} /><span class="sr-only">Termasuk</span></span>
												{:else}
													<span class="no" title="Terkunci"><LockIcon class="size-3.5" /><span class="sr-only">Terkunci</span></span>
												{/if}
											</td>
										{/each}
									</tr>
								{/each}
							</tbody>
						</table>
					</div>
				{/if}
			</section>
		{:else if plan}
			<section id="beli" class="mt-24 scroll-mt-24 md:mt-32">
				<div use:reveal>
					<p class="eyebrow">Harga</p>
					<HighlightTitle
						lines={[['Bayar', 'sekali,'], ['semua', 'modul', 'terbuka.']]}
						stops={[1, 4]}
						class="mt-5 text-[clamp(2.25rem,5vw,3.75rem)]"
					/>
				</div>
				<div use:reveal class="relative isolate mt-12">
					<Aura strength={0.45} />
					<div class="edge relative overflow-hidden rounded-2xl p-px">
						<span class="edge-spin" aria-hidden="true"></span>
						<div class="bg-card relative grid gap-8 rounded-2xl p-7 md:grid-cols-2 md:items-center md:p-10">
							<ul class="flex flex-col gap-3 text-sm">
								{#each [`Semua ${course.moduleCount} modul, ${course.lessonCount} pelajaran`, course.totalDurationSec ? `${duration(course.totalDurationSec)} materi` : '', 'Semua materi pendukung kelas', 'Akses selamanya'].filter(Boolean) as point, i (point)}
									<li class="flex items-center gap-3" style="--c:{i}">
										<span class="tick"><CheckIcon class="size-3" strokeWidth={3} /></span>{point}
									</li>
								{/each}
							</ul>
							<div class="border-border flex flex-col gap-5 md:border-l md:pl-10">
								<p class="flex flex-wrap items-baseline gap-x-3">
									<span
										class="text-4xl font-semibold tracking-tight tabular-nums md:text-5xl"
										use:countUp={{ value: plan.price, format: countRupiah, delay: 200 }}
									></span>
									{#if course.compareAtPrice && course.compareAtPrice > plan.price}
										<span class="text-muted-foreground line-through">{rupiah(course.compareAtPrice)}</span>
									{/if}
								</p>
								{#if owned}
									<Button variant="secondary" size="lg" href="/learn/{course.slug}">Sudah kamu miliki · Buka</Button>
								{:else}
									<Button size="lg" class="group/buy" href={buyHref}>
										Beli kelas ini <ArrowRightIcon class="transition-transform group-hover/buy:translate-x-1" />
									</Button>
								{/if}
							</div>
						</div>
					</div>
				</div>
			</section>
		{/if}

		{#if bundles.length}
			<section class="mt-16" aria-label="Promo bundel">
				<p use:reveal class="eyebrow mb-6">Lebih hemat dengan bundel</p>
				<div class="flex flex-col gap-6">
					{#each bundles as b, i (b.slug)}<BundleCard bundle={b} index={i} />{/each}
				</div>
			</section>
		{/if}

		<!-- ── Curriculum ── -->
		<section class="mt-24 md:mt-32">
			<div use:reveal>
				<p class="eyebrow">Materi</p>
				<HighlightTitle
					lines={[[String(course.moduleCount), 'modul,'], [String(course.lessonCount), 'pelajaran.']]}
					stops={[1, 3]}
					class="mt-5 text-[clamp(2.25rem,5vw,3.75rem)]"
				/>
			</div>
			<div use:reveal style="--d:100ms" class="mt-12">
				<Accordion.Root type="multiple" value={course.curriculum.map((_, i) => String(i))} class="border-border border-t">
					{#each course.curriculum as mod, mi (mi)}
						<Accordion.Item value={String(mi)} class="border-border border-b">
							<Accordion.Trigger class="group/mod items-center gap-6 py-6 hover:no-underline **:data-[slot=accordion-trigger-icon]:hidden!">
								<span class="text-muted-foreground w-6 font-mono text-xs">{String(mi + 1).padStart(2, '0')}</span>
								<div class="flex flex-1 flex-col gap-1 text-left">
									<span class="flex flex-wrap items-center gap-2 text-lg font-semibold tracking-tight">
										{mod.title}
										{#if tiered && mod.minTier > (course.plans[0]?.tier ?? 1)}
											<Badge variant="outline" class="font-normal">Paket {course.plans.find((p) => p.tier >= mod.minTier)?.name ?? 'lebih tinggi'}</Badge>
										{/if}
									</span>
									<span class="text-muted-foreground text-sm font-normal">
										{mod.lessons.length} pelajaran{#if mod.summary}&nbsp;· {mod.summary}{/if}
									</span>
								</div>
								<PlusIcon class="text-muted-foreground size-5 shrink-0 transition-transform duration-300 group-aria-expanded/mod:rotate-45" />
							</Accordion.Trigger>
							<Accordion.Content class="pb-4 [&_a]:no-underline">
								<ul class="flex flex-col">
									{#each mod.lessons as lesson, li (li)}
										<li
											class="group/lesson hover:bg-foreground/[0.04] flex items-center gap-4 rounded-xl py-2.5 pr-2 pl-12 transition-colors"
										>
											<div class="shrink-0 overflow-hidden rounded-lg *:transition-transform *:duration-500 group-hover/lesson:*:scale-105">
												<LessonThumb
													url={lesson.thumbnailUrl}
													media={lesson.thumbnail}
													type={lesson.type}
													durationSec={lesson.durationSec}
													locked={!lesson.previewLessonId && Math.max(mod.minTier, lesson.minTier) > ownedTier}
												/>
											</div>
											<div class="min-w-0 flex-1">
												<p class="line-clamp-2 font-medium">{lesson.title}</p>
												<p class="text-muted-foreground text-xs">
													{lesson.type === 'VIDEO' ? 'Video' : 'Bacaan'}{#if lesson.previewLessonId}&nbsp;· trailer gratis{/if}
												</p>
											</div>
											{#if lesson.previewLessonId}
												<Button size="sm" variant="outline" onclick={() => (trailerId = lesson.previewLessonId)}>
													<CirclePlayIcon /> Tonton
												</Button>
											{/if}
										</li>
									{/each}
								</ul>
							</Accordion.Content>
						</Accordion.Item>
					{/each}
				</Accordion.Root>
			</div>
		</section>
	{/if}
</div>

<style>
	.rise {
		animation: rise 800ms cubic-bezier(0.22, 1, 0.36, 1) var(--d, 0ms) both;
	}
	/* Soft pulse on the free-preview play icon */
	.play::after {
		content: '';
		position: absolute;
		inset: -4px;
		border: 1.5px solid currentColor;
		border-radius: 50%;
		opacity: 0.6;
		animation: ping 2s cubic-bezier(0, 0, 0.2, 1) infinite;
	}
	/* Price card edge: a slow light sweep around a 1px border */
	.edge {
		background: var(--border);
	}
	.edge-spin {
		position: absolute;
		left: 50%;
		top: 50%;
		width: 250%;
		aspect-ratio: 1;
		translate: -50% -50%;
		background: conic-gradient(from 0deg, transparent 0 70%, var(--foreground) 85%, transparent 100%);
		animation: spin 5s linear infinite;
	}
	/* Plan comparison */
	.tone-bar {
		display: block;
		width: 1.5rem;
		height: 3px;
		margin: 0 auto 0.6rem;
		border-radius: 999px;
		background: var(--t);
	}
	.compare .yes,
	.compare .no {
		display: inline-grid;
		place-items: center;
		width: 1.75rem;
		height: 1.75rem;
		border-radius: 999px;
	}
	.compare .yes {
		background: color-mix(in oklab, var(--t) 16%, transparent);
		color: color-mix(in oklab, var(--t) 75%, black);
	}
	:global(.dark) .compare .yes {
		background: color-mix(in oklab, var(--t) 28%, transparent);
		color: color-mix(in oklab, var(--t) 60%, white);
	}
	.compare .no {
		color: color-mix(in oklab, var(--foreground) 30%, transparent);
	}
	/* Check marks pop in one after another when the price card is revealed */
	.tick {
		display: grid;
		place-items: center;
		flex-shrink: 0;
		width: 1.25rem;
		height: 1.25rem;
		border-radius: 999px;
		border: 1px solid color-mix(in oklab, var(--foreground) 25%, transparent);
		transform: scale(0);
		transition: transform 450ms cubic-bezier(0.34, 1.56, 0.64, 1) calc(var(--d, 0ms) + 300ms + var(--c) * 100ms);
	}
	:global([data-shown]) .tick {
		transform: scale(1);
	}
	@keyframes rise {
		from {
			opacity: 0;
			transform: translateY(18px);
		}
	}

	@keyframes ping {
		75%,
		100% {
			transform: scale(1.7);
			opacity: 0;
		}
	}
	@keyframes spin {
		to {
			transform: rotate(360deg);
		}
	}
</style>
