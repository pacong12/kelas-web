<script lang="ts">
	import ArrowLeftIcon from '@lucide/svelte/icons/arrow-left';
	import CheckIcon from '@lucide/svelte/icons/check';
	import CirclePlayIcon from '@lucide/svelte/icons/circle-play';
	import FileTextIcon from '@lucide/svelte/icons/file-text';
	import SearchXIcon from '@lucide/svelte/icons/search-x';
	import { page } from '$app/state';
	import * as Accordion from '$lib/components/ui/accordion/index.js';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import * as Empty from '$lib/components/ui/empty/index.js';
	import * as Item from '$lib/components/ui/item/index.js';
	import { Skeleton } from '$lib/components/ui/skeleton/index.js';
	import CourseCover from '$lib/components/learn/course-cover.svelte';
	import LessonThumb from '$lib/components/learn/lesson-thumb.svelte';
	import ErrorAlert from '$lib/components/error-alert.svelte';
	import SiteContainer from '$lib/components/site-container.svelte';
	import { api, ApiError } from '$lib/api.js';
	import { auth } from '$lib/auth.svelte.js';
	import { duration, rupiah } from '$lib/format.js';
	import { lessonHref } from '$lib/learn.js';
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
</script>

<svelte:head><title>{course?.title ?? 'Kelas'} · framix</title></svelte:head>

<SiteContainer class="gap-10">
	<div class="-mb-6">
		<Button variant="ghost" size="sm" href="/" class="-ml-2"><ArrowLeftIcon /> Katalog</Button>
	</div>

	{#if notFound}
		<Empty.Root class="border border-dashed">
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
			<Skeleton class="aspect-video w-full rounded-xl" />
			<div class="flex flex-col gap-3"><Skeleton class="h-10 w-3/4" /><Skeleton class="h-20 w-full" /><Skeleton class="h-10 w-40" /></div>
		</div>
	{:else}
		<!-- Hero -->
		<section class="grid items-center gap-8 md:grid-cols-2">
			<div class="order-last flex flex-col gap-4 md:order-first">
				<div class="text-muted-foreground flex flex-wrap gap-2 text-sm">
					<Badge variant="secondary">{course.moduleCount} modul</Badge>
					<Badge variant="secondary">{course.lessonCount} pelajaran</Badge>
					{#if course.totalDurationSec}<Badge variant="secondary">{duration(course.totalDurationSec)}</Badge>{/if}
				</div>
				<h1 class="text-3xl font-semibold tracking-tight md:text-4xl">{course.title}</h1>
				{#if course.description}<p class="text-muted-foreground text-lg">{course.description}</p>{/if}
				{#if ownedTier === 0 && course.startingPrice !== null}
					<div class="flex items-baseline gap-2">
						<span class="text-muted-foreground">Mulai</span>
						<span class="text-2xl font-semibold">{rupiah(course.startingPrice)}</span>
						{#if course.compareAtPrice && course.compareAtPrice > course.startingPrice}
							<span class="text-muted-foreground line-through">{rupiah(course.compareAtPrice)}</span>
						{/if}
					</div>
				{/if}
				<div class="flex flex-wrap gap-3">
					{#if ownedTier > 0}
						<Button href="/learn/{course.slug}">Buka kelas</Button>
					{:else}
						<Button href="#paket">Pilih paket</Button>
					{/if}
					{#if firstPreview && ownedTier === 0}
						<Button variant="outline" href={previewHref(firstPreview)}><CirclePlayIcon /> Tonton gratis</Button>
					{/if}
				</div>
			</div>
			<div class="overflow-hidden rounded-xl border">
				<CourseCover title={course.title} coverUrl={course.coverUrl} />
			</div>
		</section>

		<!-- Plans -->
		{#if course.plans.length}
			<section id="paket" class="flex scroll-mt-20 flex-col gap-4">
				<div>
					<h2 class="text-2xl font-semibold tracking-tight">Pilih paket</h2>
					<p class="text-muted-foreground">Bayar sekali, akses materi sesuai paket.</p>
				</div>
				<div class={cn('grid gap-6 md:grid-cols-2', course.plans.length > 2 && 'lg:grid-cols-3')}>
					{#each course.plans as plan, i (plan.code)}
						{@const included = lessonsFor(plan.tier)}
						{@const top = i === course.plans.length - 1 && course.plans.length > 1}
						<Card.Root class={top ? 'ring-primary ring-2' : ''}>
							<Card.Header>
								<Card.Title class="flex items-center gap-2">
									{plan.name}
									{#if top}<Badge>Terlengkap</Badge>{/if}
								</Card.Title>
								<Card.Description>
									<span class="text-foreground text-2xl font-semibold">{rupiah(plan.price)}</span>
									{#if course.compareAtPrice && course.compareAtPrice > plan.price}
										<span class="ml-1 line-through">{rupiah(course.compareAtPrice)}</span>
									{/if}
								</Card.Description>
							</Card.Header>
							<Card.Content class="flex flex-1 flex-col gap-2 text-sm">
								{#if course.lessonCount > 0}
									{@const minutes = included.reduce((t, l) => t + (l.durationSec ?? 0), 0)}
									<p class="flex items-center gap-2"><CheckIcon class="size-4 shrink-0" /> {included.length} dari {course.lessonCount} pelajaran</p>
									{#if minutes}<p class="flex items-center gap-2"><CheckIcon class="size-4 shrink-0" /> {duration(minutes)} materi</p>{/if}
								{/if}
								<p class="flex items-center gap-2"><CheckIcon class="size-4 shrink-0" /> Materi pendukung paket {plan.name}</p>
								<p class="flex items-center gap-2"><CheckIcon class="size-4 shrink-0" /> Akses selamanya</p>
							</Card.Content>
							<Card.Footer>
								{#if ownedTier >= plan.tier}
									<Button variant="secondary" class="w-full" href="/learn/{course.slug}">Sudah kamu miliki · Buka</Button>
								{:else}
									<Button class="w-full" variant={top ? 'default' : 'outline'} href={checkoutHref(plan)}>
										{ownedTier > 0 ? `Upgrade ke ${plan.name}` : `Beli paket ${plan.name}`}
									</Button>
								{/if}
							</Card.Footer>
						</Card.Root>
					{/each}
				</div>
			</section>
		{/if}

		<!-- Curriculum -->
		<section class="flex flex-col gap-4">
			<div>
				<h2 class="text-2xl font-semibold tracking-tight">Materi kelas</h2>
				<p class="text-muted-foreground">{course.moduleCount} modul · {course.lessonCount} pelajaran</p>
			</div>
			<Accordion.Root type="multiple" value={course.curriculum.map((_, i) => String(i))}>
				{#each course.curriculum as mod, mi (mi)}
					<Accordion.Item value={String(mi)}>
						<Accordion.Trigger class="hover:no-underline">
							<div class="flex flex-1 flex-col gap-0.5 text-left">
								<span class="flex flex-wrap items-center gap-2 font-medium">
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
									<Item.Root size="sm" class="flex-nowrap">
										<LessonThumb
											url={lesson.thumbnailUrl}
										media={lesson.thumbnail}
											type={lesson.type}
											durationSec={lesson.durationSec}
											locked={!lesson.previewLessonId && Math.max(mod.minTier, lesson.minTier) > ownedTier}
										/>
										<Item.Content class="min-w-0">
											<Item.Title class="line-clamp-2">{lesson.title}</Item.Title>
											<Item.Description class="text-xs">
												{lesson.type === 'VIDEO' ? 'Video' : 'Bacaan'}{#if lesson.previewLessonId}&nbsp;· gratis ditonton{/if}
											</Item.Description>
										</Item.Content>
										<Item.Actions>
											{#if lesson.previewLessonId}
												<Button size="sm" variant="outline" href={previewHref(lesson.previewLessonId)}>Tonton gratis</Button>
											{:else if Math.max(mod.minTier, lesson.minTier) > lowestTier}
												<Badge variant="outline">{planName(Math.max(mod.minTier, lesson.minTier))}</Badge>
											{/if}
										</Item.Actions>
									</Item.Root>
								{/each}
							</Item.Group>
						</Accordion.Content>
					</Accordion.Item>
				{/each}
			</Accordion.Root>
		</section>
	{/if}
</SiteContainer>
