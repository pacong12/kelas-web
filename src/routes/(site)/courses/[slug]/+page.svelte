<script lang="ts">
	import ArrowLeftIcon from '@lucide/svelte/icons/arrow-left';
	import ArrowRightIcon from '@lucide/svelte/icons/arrow-right';
	import CheckIcon from '@lucide/svelte/icons/check';
	import CirclePlayIcon from '@lucide/svelte/icons/circle-play';
	import SearchXIcon from '@lucide/svelte/icons/search-x';
	import { page } from '$app/state';
	import * as Accordion from '$lib/components/ui/accordion/index.js';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import * as Empty from '$lib/components/ui/empty/index.js';
	import * as Item from '$lib/components/ui/item/index.js';
	import { Skeleton } from '$lib/components/ui/skeleton/index.js';
	import Aura from '$lib/components/aura.svelte';
	import CourseCover from '$lib/components/learn/course-cover.svelte';
	import LessonThumb from '$lib/components/learn/lesson-thumb.svelte';
	import ErrorAlert from '$lib/components/error-alert.svelte';
	import SiteContainer from '$lib/components/site-container.svelte';
	import { api, ApiError } from '$lib/api.js';
	import { auth } from '$lib/auth.svelte.js';
	import { duration, rupiah } from '$lib/format.js';
	import { lessonHref } from '$lib/learn.js';
	import { countUp, reveal, tilt } from '$lib/motion.js';
	import { cn } from '$lib/utils.js';
	import type { CatalogDetail, Plan } from '$lib/types.js';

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

	/** The signed-in member's current tier in this class (0 = not owned). */
	const ownedTier = $derived(auth.user?.enrollments.find((e) => e.product.slug === slug)?.tier ?? 0);

	const lessonsFor = (tier: number) =>
		course?.curriculum.flatMap((m) => m.lessons.filter((l) => Math.max(m.minTier, l.minTier) <= tier)) ?? [];

	const planName = (tier: number) => course?.plans.find((p) => p.tier === tier)?.name ?? `Tier ${tier}`;
	const lowestTier = $derived(course?.plans[0]?.tier ?? 1);

	/** Free preview: open to any signed-in user; visitors sign in first and come back. */
	const previewHref = (lessonId: string) =>
		auth.user ? lessonHref(slug, lessonId) : `/login?next=${encodeURIComponent(lessonHref(slug, lessonId))}`;

	const checkoutHref = (plan: Plan) => `/checkout?course=${encodeURIComponent(slug)}&plan=${encodeURIComponent(plan.code)}`;

	const firstPreview = $derived(
		course?.curriculum.flatMap((m) => m.lessons).find((l) => l.previewLessonId)?.previewLessonId ?? null
	);
	const notFound = $derived(error instanceof ApiError && error.status === 404);

	// Running price while counting up; countUp always ends on the exact value
	const countRupiah = (n: number) => rupiah(Math.round(n));
	const minutes = (sec: number) => Math.max(1, Math.round(sec / 60));
</script>

<svelte:head><title>{course?.title ?? 'Kelas'} · framix</title></svelte:head>

<SiteContainer class="gap-14 md:gap-20">
	<div class="-mb-8">
		<Button variant="ghost" size="sm" href="/#katalog" class="group/back -ml-2">
			<ArrowLeftIcon class="transition-transform group-hover/back:-translate-x-1" /> Katalog
		</Button>
	</div>

	{#if notFound}
		<Empty.Root class="border-2 border-dashed">
			<Empty.Header>
				<Empty.Media variant="icon"><SearchXIcon /></Empty.Media>
				<Empty.Title>Kelas tidak ditemukan</Empty.Title>
				<Empty.Description>Kelas ini mungkin sudah tidak dijual.</Empty.Description>
			</Empty.Header>
			<Empty.Content><Button href="/">Lihat katalog</Button></Empty.Content>
		</Empty.Root>
	{:else if error}
		<ErrorAlert {error} />
	{:else if !course}
		<div class="grid gap-8 md:grid-cols-2">
			<Skeleton class="aspect-video w-full" />
			<div class="flex flex-col gap-3"><Skeleton class="h-10 w-3/4" /><Skeleton class="h-20 w-full" /><Skeleton class="h-10 w-40" /></div>
		</div>
	{:else}
		<!-- Hero -->
		<section class="grid grid-cols-1 items-center gap-10 md:grid-cols-2 lg:gap-14">
			<div class="order-last flex min-w-0 flex-col gap-5 md:order-first">
				<p class="rise flex items-center gap-2 text-xs font-bold tracking-[0.2em] uppercase">
					<span class="bh-stripe inline-block h-2 w-10"></span> Kelas framix
				</p>
				<h1 class="text-4xl leading-[1.02] font-bold tracking-tight text-balance md:text-5xl">
					{#each course.title.split(' ') as word, i (i)}<span class="word" style="--d:{80 + i * 70}ms">{word}</span>{' '}{/each}
				</h1>
				{#if course.description}
					<p class="rise text-muted-foreground text-lg" style="--d:300ms">{course.description}</p>
				{/if}
				{#if ownedTier === 0 && course.startingPrice !== null}
					<div class="rise flex flex-wrap items-baseline gap-x-2 gap-y-1" style="--d:380ms">
						<span class="text-muted-foreground">Mulai</span>
						<span
							class="font-display text-4xl font-bold tabular-nums"
							use:countUp={{ value: course.startingPrice, format: countRupiah, delay: 350 }}
						></span>
						{#if course.compareAtPrice && course.compareAtPrice > course.startingPrice}
							<span class="text-muted-foreground relative">
								{rupiah(course.compareAtPrice)}
								<span class="strike-line bg-bh-red absolute inset-x-0 top-1/2 h-0.5" aria-hidden="true"></span>
							</span>
							<span class="pop-in bg-bh-red px-1.5 py-0.5 text-xs font-bold text-white">
								-{Math.round((1 - course.startingPrice / course.compareAtPrice) * 100)}%
							</span>
						{/if}
					</div>
				{/if}
				<div class="rise flex flex-wrap gap-3" style="--d:460ms">
					{#if ownedTier > 0}
						<Button size="lg" href="/learn/{course.slug}" class="group/cta px-5">
							Buka kelas <ArrowRightIcon class="transition-transform group-hover/cta:translate-x-1" />
						</Button>
					{:else}
						<Button size="lg" href="#paket" class="group/cta px-5">
							Pilih paket <ArrowRightIcon class="transition-transform group-hover/cta:translate-x-1" />
						</Button>
					{/if}
					{#if firstPreview && ownedTier === 0}
						<Button size="lg" variant="outline" href={previewHref(firstPreview)} class="px-5">
							<span class="play relative grid place-items-center"><CirclePlayIcon /></span> Tonton gratis
						</Button>
					{/if}
				</div>
			</div>

			<!-- Cover with aura and orbiting shapes -->
			<div class="rise relative isolate min-w-0" style="--d:150ms">
				<Aura />
				<div use:tilt={5} class="relative">
					<div class="cover-wipe border-bh-edge bh-shadow-lg overflow-hidden border-2 dark:border-foreground/30">
						<CourseCover title={course.title} coverUrl={course.coverUrl} />
					</div>
					<span class="orbit-a bg-bh-red border-bh-ink absolute -top-5 -right-5 size-12 rounded-full border-2" aria-hidden="true"></span>
					<span
						class="orbit-b bg-bh-yellow absolute -bottom-6 -left-6 size-14 [clip-path:polygon(0_100%,100%_0,100%_100%)]"
						aria-hidden="true"
					></span>
				</div>
			</div>
		</section>

		<!-- Stats -->
		<section use:reveal class="border-bh-edge bh-shadow grid grid-cols-3 border-2 dark:border-foreground/30" aria-label="Isi kelas">
			{#each [{ v: course.moduleCount, l: 'modul', tone: 'bg-bh-blue text-white' }, { v: course.lessonCount, l: 'pelajaran', tone: 'bg-bh-red text-white' }, { v: minutes(course.totalDurationSec), l: 'menit materi', tone: 'bg-bh-yellow text-bh-ink' }] as s, i (s.l)}
				<div
					class="group/stat flex flex-col gap-1 p-4 sm:p-6 {s.tone} {i > 0 ? 'border-bh-edge border-l-2 dark:border-foreground/30' : ''}"
				>
					<span
						class="font-display text-4xl leading-none font-bold tabular-nums transition-transform duration-300 group-hover/stat:-translate-y-1 sm:text-5xl"
						use:countUp={{ value: s.v, delay: i * 120 }}
					></span>
					<span class="text-xs font-bold uppercase opacity-85 sm:text-sm">{s.l}</span>
				</div>
			{/each}
		</section>

		<!-- Plans -->
		{#if course.plans.length}
			<section id="paket" class="flex scroll-mt-24 flex-col gap-8">
				<div use:reveal>
					<h2 class="text-3xl font-bold tracking-tight md:text-4xl">Pilih <span class="hl">paket</span></h2>
					<p class="text-muted-foreground">Bayar sekali, akses materi sesuai paket.</p>
				</div>
				<div class={cn('grid items-stretch gap-8 md:grid-cols-2', course.plans.length > 2 && 'lg:grid-cols-3')}>
					{#each course.plans as plan, i (plan.code)}
						{@const included = lessonsFor(plan.tier)}
						{@const top = i === course.plans.length - 1 && course.plans.length > 1}
						<div use:reveal style="--d:{i * 120}ms" class="relative isolate flex">
							{#if top}<Aura strength={0.9} />{/if}
							<div use:tilt={4} class="flex flex-1">
								<!-- Featured plan: a tricolor ring spins around the card -->
								<div class={cn('relative flex flex-1', top && 'ring-wrap overflow-hidden p-1')}>
									{#if top}<span class="ring-spin" aria-hidden="true"></span>{/if}
									<Card.Root class={cn('relative flex-1', top ? 'border-0 shadow-none!' : 'hover:bh-shadow-lg')}>
										<Card.Header>
											<Card.Title class="flex items-center gap-2 text-xl">
												{plan.name}
												{#if top}<Badge class="badge-wiggle">Terlengkap</Badge>{/if}
											</Card.Title>
											<Card.Description class="flex items-baseline gap-2">
												<span class="text-foreground font-display text-3xl font-bold tabular-nums" use:countUp={{ value: plan.price, format: countRupiah, delay: 200 + i * 120 }}></span>
												{#if course.compareAtPrice && course.compareAtPrice > plan.price}
													<span class="line-through">{rupiah(course.compareAtPrice)}</span>
												{/if}
											</Card.Description>
										</Card.Header>
										<Card.Content class="checks flex flex-1 flex-col gap-2.5 text-sm">
											{#if course.lessonCount > 0}
												{@const secs = included.reduce((t, l) => t + (l.durationSec ?? 0), 0)}
												<p class="flex items-center gap-2" style="--c:0">
													<span class="tick"><CheckIcon class="size-3.5" strokeWidth={3.5} /></span>
													{included.length} dari {course.lessonCount} pelajaran
												</p>
												{#if secs}
													<p class="flex items-center gap-2" style="--c:1">
														<span class="tick"><CheckIcon class="size-3.5" strokeWidth={3.5} /></span>{duration(secs)} materi
													</p>
												{/if}
											{/if}
											<p class="flex items-center gap-2" style="--c:2">
												<span class="tick"><CheckIcon class="size-3.5" strokeWidth={3.5} /></span>Materi pendukung paket {plan.name}
											</p>
											<p class="flex items-center gap-2" style="--c:3">
												<span class="tick"><CheckIcon class="size-3.5" strokeWidth={3.5} /></span>Akses selamanya
											</p>
										</Card.Content>
										<Card.Footer>
											{#if ownedTier >= plan.tier}
												<Button variant="secondary" class="w-full" href="/learn/{course.slug}">Sudah kamu miliki · Buka</Button>
											{:else}
												<Button class="group/buy w-full" variant={top ? 'default' : 'outline'} href={checkoutHref(plan)}>
													{ownedTier > 0 ? `Upgrade ke ${plan.name}` : `Beli paket ${plan.name}`}
													<ArrowRightIcon class="transition-transform group-hover/buy:translate-x-1" />
												</Button>
											{/if}
										</Card.Footer>
									</Card.Root>
								</div>
							</div>
						</div>
					{/each}
				</div>
			</section>
		{/if}

		<!-- Curriculum -->
		<section class="flex flex-col gap-8">
			<div use:reveal>
				<h2 class="text-3xl font-bold tracking-tight md:text-4xl">Materi <span class="hl">kelas</span></h2>
				<p class="text-muted-foreground">{course.moduleCount} modul · {course.lessonCount} pelajaran</p>
			</div>
			<Accordion.Root type="multiple" value={course.curriculum.map((_, i) => String(i))} class="flex flex-col gap-4">
				{#each course.curriculum as mod, mi (mi)}
					<div use:reveal style="--d:{mi * 90}ms">
						<Accordion.Item
							value={String(mi)}
							class="bg-card border-bh-edge bh-shadow border-2 px-5 transition-shadow hover:bh-shadow-lg dark:border-foreground/25"
						>
							<Accordion.Trigger class="group/mod gap-4 hover:no-underline">
								<span
									class="font-display grid size-11 shrink-0 place-items-center text-xl font-bold transition-[rotate,scale] duration-300 group-hover/mod:-rotate-6 group-hover/mod:scale-110
									{['bg-bh-blue text-white', 'bg-bh-red text-white', 'bg-bh-yellow text-bh-ink'][mi % 3]}"
								>
									{String(mi + 1).padStart(2, '0')}
								</span>
								<div class="flex flex-1 flex-col gap-0.5 text-left">
									<span class="flex flex-wrap items-center gap-2 text-base font-semibold">
										{mod.title}
										{#if mod.minTier > lowestTier}<Badge variant="outline">Paket {planName(mod.minTier)}</Badge>{/if}
									</span>
									<span class="text-muted-foreground text-xs font-normal">
										{mod.lessons.length} pelajaran{#if mod.summary}&nbsp;· {mod.summary}{/if}
									</span>
								</div>
							</Accordion.Trigger>
							<Accordion.Content class="[&_a]:no-underline">
								<Item.Group class="gap-1">
									{#each mod.lessons as lesson, li (li)}
										<Item.Root
											size="sm"
											class="lesson group/lesson flex-nowrap transition-[background-color,translate] duration-200 hover:translate-x-1 hover:bg-accent/60"
										>
											<div class="overflow-hidden *:transition-transform *:duration-500 group-hover/lesson:*:scale-110">
												<LessonThumb
													url={lesson.thumbnailUrl}
													media={lesson.thumbnail}
													type={lesson.type}
													durationSec={lesson.durationSec}
													locked={!lesson.previewLessonId && Math.max(mod.minTier, lesson.minTier) > ownedTier}
												/>
											</div>
											<Item.Content class="min-w-0">
												<Item.Title class="line-clamp-2">{lesson.title}</Item.Title>
												<Item.Description class="text-xs">
													{lesson.type === 'VIDEO' ? 'Video' : 'Bacaan'}{#if lesson.previewLessonId}&nbsp;· gratis ditonton{/if}
												</Item.Description>
											</Item.Content>
											<Item.Actions>
												{#if lesson.previewLessonId}
													<Button size="sm" variant="outline" href={previewHref(lesson.previewLessonId)}>
														<CirclePlayIcon /> Tonton gratis
													</Button>
												{:else if Math.max(mod.minTier, lesson.minTier) > lowestTier}
													<Badge variant="outline">{planName(Math.max(mod.minTier, lesson.minTier))}</Badge>
												{/if}
											</Item.Actions>
										</Item.Root>
									{/each}
								</Item.Group>
							</Accordion.Content>
						</Accordion.Item>
					</div>
				{/each}
			</Accordion.Root>
		</section>
	{/if}
</SiteContainer>

<style>
	/* ── Hero entrance ── */
	.rise {
		animation: rise 700ms cubic-bezier(0.22, 1, 0.36, 1) var(--d, 0ms) both;
	}
	.word {
		display: inline-block;
		animation: word 650ms cubic-bezier(0.22, 1, 0.36, 1) var(--d) both;
	}
	.strike-line {
		transform-origin: left;
		transform: scaleX(0) rotate(-6deg);
		animation: strike 450ms cubic-bezier(0.65, 0, 0.35, 1) 1300ms forwards;
	}
	.pop-in {
		animation: pop 450ms cubic-bezier(0.34, 1.56, 0.64, 1) 1500ms both;
	}
	/* Cover is wiped in from the left, then shapes keep orbiting it */
	.cover-wipe {
		animation: wipe 900ms cubic-bezier(0.65, 0, 0.35, 1) 250ms both;
	}
	.orbit-a {
		animation:
			pop 500ms cubic-bezier(0.34, 1.56, 0.64, 1) 900ms both,
			float 4.5s ease-in-out 1.4s infinite;
	}
	.orbit-b {
		transform-origin: 0 100%;
		animation:
			pop 500ms cubic-bezier(0.34, 1.56, 0.64, 1) 1050ms both,
			swing 5s ease-in-out 1.6s infinite;
	}
	/* Pulsing ring on the free-preview play icon */
	.play::after {
		content: '';
		position: absolute;
		inset: -4px;
		border: 2px solid var(--bh-red);
		border-radius: 50%;
		animation: ping 1.8s cubic-bezier(0, 0, 0.2, 1) infinite;
	}

	/* ── Featured plan ring ── */
	.ring-spin {
		position: absolute;
		left: 50%;
		top: 50%;
		width: 200%;
		aspect-ratio: 1;
		translate: -50% -50%;
		background: conic-gradient(var(--bh-blue) 0 33%, var(--bh-red) 0 66%, var(--bh-yellow) 0 100%);
		animation: spin 6s linear infinite;
	}
	.ring-wrap {
		box-shadow: 6px 6px 0 0 var(--bh-edge);
		transition: box-shadow 250ms;
	}
	.ring-wrap:hover {
		box-shadow: 10px 10px 0 0 var(--bh-edge);
	}
	:global(.badge-wiggle) {
		animation: wiggle 2.8s ease-in-out 1.5s infinite;
	}
	/* Check marks pop in one after another when the plan card is revealed */
	.tick {
		display: grid;
		place-items: center;
		flex-shrink: 0;
		width: 1.25rem;
		height: 1.25rem;
		background: var(--bh-ink);
		color: var(--bh-yellow);
		transform: scale(0);
		transition: transform 450ms cubic-bezier(0.34, 1.56, 0.64, 1) calc(var(--d, 0ms) + 350ms + var(--c) * 110ms);
	}
	:global(.dark) .tick {
		background: var(--bh-yellow);
		color: var(--bh-ink);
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
	@keyframes word {
		from {
			opacity: 0;
			transform: translateY(0.6em) rotate(4deg);
		}
	}
	@keyframes strike {
		to {
			transform: scaleX(1) rotate(-6deg);
		}
	}
	@keyframes pop {
		from {
			opacity: 0;
			transform: scale(0.3);
		}
	}
	@keyframes wipe {
		from {
			clip-path: inset(0 100% 0 0);
		}
		to {
			clip-path: inset(0 0 0 0);
		}
	}
	@keyframes float {
		50% {
			transform: translateY(-12px);
		}
	}
	@keyframes swing {
		50% {
			transform: rotate(-14deg);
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
	@keyframes wiggle {
		0%,
		80%,
		100% {
			transform: rotate(0);
		}
		85% {
			transform: rotate(-8deg) scale(1.08);
		}
		90% {
			transform: rotate(6deg) scale(1.08);
		}
		95% {
			transform: rotate(-3deg);
		}
	}
</style>
