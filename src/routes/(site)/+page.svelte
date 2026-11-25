<script lang="ts">
	import ArrowDownIcon from '@lucide/svelte/icons/arrow-down';
	import ArrowRightIcon from '@lucide/svelte/icons/arrow-right';
	import LibraryIcon from '@lucide/svelte/icons/library';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import * as Empty from '$lib/components/ui/empty/index.js';
	import { Skeleton } from '$lib/components/ui/skeleton/index.js';
	import BhTile from '$lib/components/bauhaus/tile.svelte';
	import Composer from '$lib/components/bauhaus/composer.svelte';
	import CourseCover from '$lib/components/learn/course-cover.svelte';
	import ErrorAlert from '$lib/components/error-alert.svelte';
	import SiteContainer from '$lib/components/site-container.svelte';
	import { api } from '$lib/api.js';
	import { auth } from '$lib/auth.svelte.js';
	import type { Tile } from '$lib/bauhaus.js';
	import { duration, rupiah } from '$lib/format.js';
	import type { CatalogItem } from '$lib/types.js';

	const catalog = api<CatalogItem[]>('/catalog', { auth: false });

	const owned = (slug: string) => auth.user?.enrollments.some((e) => e.product.slug === slug) ?? false;

	const MARQUEE = ['Materi video', 'Prompt siap pakai', 'Lembar gaya', 'File pendukung', 'Checklist', 'Kamus istilah'];
	const MARQUEE_TILES: Tile[] = [
		{ shape: 'circle', turns: 0, bg: 'ink', fg: 'red' },
		{ shape: 'triangle', turns: 0, bg: 'ink', fg: 'yellow' },
		{ shape: 'square', turns: 0, bg: 'ink', fg: 'paper' },
		{ shape: 'half', turns: 0, bg: 'ink', fg: 'blue' }
	];

	const FEATURES: { title: string; body: string; tile: Tile; tone: string }[] = [
		{
			title: 'Video yang runtut',
			body: 'Modul demi modul, dari dasar sampai mahir. Lanjutkan tepat dari pelajaran terakhir.',
			tile: { shape: 'circle', turns: 0, bg: 'blue', fg: 'red' },
			tone: 'bg-bh-blue text-white'
		},
		{
			title: 'Prompt & gaya siap pakai',
			body: 'Salin prompt, pakai lembar gaya, dan simpan identitas brand-mu di satu perpustakaan.',
			tile: { shape: 'quarter', turns: 1, bg: 'red', fg: 'yellow' },
			tone: 'bg-bh-red text-white'
		},
		{
			title: 'File pendukung',
			body: 'Preset, template, dan contekan siap unduh untuk langsung dipraktikkan.',
			tile: { shape: 'triangle', turns: 0, bg: 'yellow', fg: 'blue' },
			tone: 'bg-bh-yellow text-bh-ink'
		}
	];

	function stats(items: CatalogItem[]) {
		const lessons = items.reduce((n, i) => n + i.lessonCount, 0);
		const hours = Math.round(items.reduce((n, i) => n + i.totalDurationSec, 0) / 3600);
		return [
			{ value: items.length, label: 'kelas' },
			{ value: lessons, label: 'pelajaran' },
			{ value: hours, label: 'jam materi' }
		];
	}
</script>

<svelte:head><title>framix · kelas visual</title></svelte:head>

<SiteContainer class="gap-16 md:gap-24">
	<!-- Hero -->
	<section class="relative isolate grid items-center gap-12 lg:grid-cols-[1.1fr_1fr]">
		<!-- Decorative shapes -->
		<div aria-hidden="true" class="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
			<!-- Sun behind the board: only its rim shows around the edges -->
			<div
				class="bg-bh-yellow bh-motion absolute top-1/2 -right-40 hidden size-[30rem] -translate-y-1/2 rounded-full opacity-30 [animation:bh-bob_7s_ease-in-out_infinite] lg:block"
			></div>
		</div>

		<div class="flex flex-col gap-6">
			<p class="flex items-center gap-2 text-sm font-semibold tracking-[0.2em] uppercase">
				<span class="bh-stripe inline-block h-2 w-12"></span> Kelas visual framix
			</p>
			<h1 class="text-5xl leading-[0.95] font-bold tracking-tight text-balance sm:text-6xl xl:text-7xl">
				Belajar
				<span class="bg-bh-blue inline-block -rotate-2 px-3 pb-1 text-white">berkarya</span>
				visual, satu
				<span class="relative isolate inline-block">
					bentuk
					<span class="bg-bh-yellow absolute inset-x-0 bottom-1 -z-10 h-4" aria-hidden="true"></span>
				</span>
				demi satu bentuk<span
					class="bg-bh-red ml-1 inline-block size-4 rounded-full align-baseline sm:size-5"
					aria-hidden="true"
				></span>
			</h1>
			<p class="text-muted-foreground max-w-xl text-lg">
				Materi video, prompt siap pakai, lembar gaya, dan file pendukung, disusun rapi seperti grid yang
				baik: jelas, berani, dan langsung bisa dipraktikkan.
			</p>
			<div class="flex flex-wrap gap-3">
				<Button size="lg" href="#katalog" class="px-5">Lihat kelas <ArrowDownIcon /></Button>
				{#if auth.user}
					<Button size="lg" variant="secondary" href="/learn" class="px-5">Kelas saya <ArrowRightIcon /></Button>
				{:else}
					<Button size="lg" variant="secondary" href="/register" class="px-5">Daftar gratis</Button>
				{/if}
			</div>

			{#await catalog then items}
				{#if items.length}
					<dl class="border-bh-edge dark:border-foreground/30 mt-2 grid max-w-md grid-cols-3 border-2">
						{#each stats(items) as s, i (s.label)}
							<div class={['flex flex-col px-4 py-3', i > 0 && 'border-bh-edge dark:border-foreground/30 border-l-2']}>
								<dt class="text-muted-foreground order-2 text-xs font-semibold uppercase">{s.label}</dt>
								<dd class="font-display order-1 text-3xl font-bold">{s.value}</dd>
							</div>
						{/each}
					</dl>
				{/if}
			{/await}
		</div>

		<div class="flex justify-center lg:justify-end">
			<Composer />
		</div>
	</section>
</SiteContainer>

<!-- Marquee (full bleed) -->
<div class="bg-bh-ink text-bh-paper dark:bg-bh-blue my-16 overflow-hidden border-y-4 border-bh-ink py-3 md:my-24" aria-hidden="true">
	<div class="bh-motion flex w-max [animation:bh-marquee_30s_linear_infinite] hover:[animation-play-state:paused]">
		{#each [0, 1] as copy (copy)}
			<div class="flex shrink-0 items-center">
				{#each MARQUEE as word, i (word)}
					<span class="font-display px-6 text-2xl font-semibold whitespace-nowrap uppercase md:text-3xl">{word}</span>
					<span class="size-7 shrink-0"><BhTile tile={MARQUEE_TILES[i % MARQUEE_TILES.length]} /></span>
				{/each}
			</div>
		{/each}
	</div>
</div>

<SiteContainer class="gap-16 pt-0 md:gap-24">
	<!-- Features -->
	<section aria-labelledby="fitur" class="flex flex-col gap-8">
		<h2 id="fitur" class="text-3xl font-bold tracking-tight md:text-4xl">Semua yang kamu butuhkan, di satu grid.</h2>
		<div class="grid gap-6 md:grid-cols-3">
			{#each FEATURES as f, i (f.title)}
				<article
					class="group bh-shadow border-bh-edge bh-motion flex flex-col gap-4 border-2 p-6 transition-transform hover:-translate-y-1 {f.tone}"
				>
					<div class="flex items-start justify-between">
						<div
							class="border-bh-ink bh-motion size-14 border-2 transition-transform duration-500 group-hover:rotate-90"
						>
							<BhTile tile={f.tile} />
						</div>
						<span class="font-display text-5xl leading-none font-bold opacity-40">0{i + 1}</span>
					</div>
					<h3 class="text-xl font-bold">{f.title}</h3>
					<p class="opacity-90">{f.body}</p>
				</article>
			{/each}
		</div>
	</section>

	<!-- Catalog -->
	<section id="katalog" aria-labelledby="katalog-judul" class="flex scroll-mt-20 flex-col gap-8">
		<div class="flex flex-wrap items-end justify-between gap-4">
			<div>
				<h2 id="katalog-judul" class="text-3xl font-bold tracking-tight md:text-4xl">Katalog kelas</h2>
				<p class="text-muted-foreground">Belajar dari materi video, prompt siap pakai, dan file pendukung.</p>
			</div>
			<div class="flex gap-1" aria-hidden="true">
				<span class="bg-bh-blue size-4"></span><span class="bg-bh-red size-4 rounded-full"></span>
				<span class="size-4 bg-bh-yellow [clip-path:polygon(0_100%,100%_0,100%_100%)]"></span>
			</div>
		</div>

		{#await catalog}
			<div class="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
				{#each [1, 2, 3] as i (i)}<Skeleton class="h-96" />{/each}
			</div>
		{:then items}
			{#if items.length === 0}
				<Empty.Root class="border-2 border-dashed">
					<Empty.Header>
						<Empty.Media variant="icon"><LibraryIcon /></Empty.Media>
						<Empty.Title>Belum ada kelas</Empty.Title>
						<Empty.Description>Kelas baru akan segera hadir.</Empty.Description>
					</Empty.Header>
				</Empty.Root>
			{:else}
				<div class="grid gap-8 sm:grid-cols-2 xl:grid-cols-3">
					{#each items as item (item.slug)}
						{@const mine = owned(item.slug)}
						<Card.Root
							class="group/course bh-motion pt-0 transition-[translate,box-shadow] hover:-translate-x-1 hover:-translate-y-1 hover:bh-shadow-lg"
						>
							<a href="/courses/{item.slug}" tabindex="-1" aria-hidden="true" class="border-bh-edge border-b-2 dark:border-foreground/25">
								<CourseCover title={item.title} coverUrl={item.coverUrl} />
							</a>
							<Card.Header>
								<Card.Title class="line-clamp-2 text-lg leading-snug">
									<a href="/courses/{item.slug}" class="decoration-bh-yellow decoration-4 underline-offset-4 hover:underline"
										>{item.title}</a
									>
								</Card.Title>
								{#if item.description}<Card.Description class="line-clamp-2">{item.description}</Card.Description>{/if}
							</Card.Header>
							<Card.Content class="mt-auto flex flex-col gap-3">
								<p class="text-muted-foreground text-sm">
									{item.moduleCount} modul · {item.lessonCount} pelajaran{#if item.totalDurationSec}&nbsp;· {duration(
											item.totalDurationSec
										)}{/if}
								</p>
								{#if mine}
									<Badge variant="secondary" class="w-fit">Sudah kamu miliki</Badge>
								{:else if item.startingPrice !== null}
									<div class="flex items-baseline gap-2">
										<span class="text-muted-foreground text-sm">Mulai</span>
										<span class="font-display text-2xl font-bold">{rupiah(item.startingPrice)}</span>
										{#if item.compareAtPrice && item.compareAtPrice > item.startingPrice}
											<span class="text-muted-foreground text-sm line-through">{rupiah(item.compareAtPrice)}</span>
										{/if}
									</div>
								{/if}
							</Card.Content>
							<Card.Footer class="gap-2">
								{#if mine}
									<Button href="/learn/{item.slug}" class="flex-1">Buka kelas</Button>
									<Button href="/courses/{item.slug}" variant="outline">Detail</Button>
								{:else}
									<Button href="/courses/{item.slug}" class="w-full">
										Lihat kelas <ArrowRightIcon class="transition-transform group-hover/course:translate-x-1" />
									</Button>
								{/if}
							</Card.Footer>
						</Card.Root>
					{/each}
				</div>
			{/if}
		{:catch err}
			<ErrorAlert error={err} />
		{/await}
	</section>

	<!-- Closing band (guests) -->
	{#if !auth.user}
		<section
			class="bg-bh-blue border-bh-edge bh-shadow-lg relative grid overflow-hidden border-2 text-white md:grid-cols-[1fr_auto]"
		>
			<div class="relative z-10 flex flex-col gap-4 p-8 md:p-12">
				<h2 class="text-3xl font-bold tracking-tight md:text-4xl">Siap menyusun karya pertamamu?</h2>
				<p class="max-w-lg text-white/85">Buat akun gratis, lalu pilih kelas yang cocok. Aksesnya tersimpan di akunmu.</p>
				<div class="flex flex-wrap gap-3">
					<Button size="lg" variant="secondary" href="/register" class="px-5">Daftar gratis</Button>
					<Button size="lg" variant="ghost" href="/login" class="px-5 text-white hover:bg-white/10 hover:text-white"
						>Sudah punya akun? Masuk</Button
					>
				</div>
			</div>
			<div class="hidden grid-cols-2 md:grid" aria-hidden="true">
				<div class="size-28"><BhTile tile={{ shape: 'circle', turns: 0, bg: 'blue', fg: 'red' }} /></div>
				<div class="size-28"><BhTile tile={{ shape: 'quarter', turns: 1, bg: 'yellow', fg: 'ink' }} /></div>
				<div class="size-28"><BhTile tile={{ shape: 'half', turns: 2, bg: 'paper', fg: 'blue' }} /></div>
				<div class="size-28"><BhTile tile={{ shape: 'triangle', turns: 0, bg: 'blue', fg: 'yellow' }} /></div>
			</div>
		</section>
	{/if}
</SiteContainer>
