<script lang="ts">
	import { onMount } from 'svelte';
	import ArrowDownIcon from '@lucide/svelte/icons/arrow-down';
	import ArrowRightIcon from '@lucide/svelte/icons/arrow-right';
	import LibraryIcon from '@lucide/svelte/icons/library';
	import * as Accordion from '$lib/components/ui/accordion/index.js';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import * as Empty from '$lib/components/ui/empty/index.js';
	import { Skeleton } from '$lib/components/ui/skeleton/index.js';
	import EditorDemo from '$lib/components/home/editor-demo.svelte';
	import CourseCover from '$lib/components/learn/course-cover.svelte';
	import ErrorAlert from '$lib/components/error-alert.svelte';
	import Logo from '$lib/components/logo.svelte';
	import SiteContainer from '$lib/components/site-container.svelte';
	import { api } from '$lib/api.js';
	import { auth } from '$lib/auth.svelte.js';
	import { duration, rupiah } from '$lib/format.js';
	import { inview } from '$lib/inview.js';
	import type { CatalogItem } from '$lib/types.js';

	const catalog = api<CatalogItem[]>('/catalog', { auth: false });

	const owned = (slug: string) => auth.user?.enrollments.some((e) => e.product.slug === slug) ?? false;

	const MARQUEE = ['Jeda dibuang', 'Caption per kata', 'B-roll', 'Sound effect', 'Render 60 fps', 'Tanpa CapCut', 'Tanpa After Effects'];

	// Hero verb in the blue block: swaps every few seconds (only while the tab is visible)
	const VERBS = ['ngobrol', 'chat', 'curhat'];
	let verb = $state(0);
	let prevVerb = $state(-1);
	// Measured word widths, so the blue block resizes to the current word
	let verbWidths = $state<number[]>([]);
	onMount(() => {
		const id = setInterval(() => {
			if (document.hidden) return;
			prevVerb = verb;
			verb = (verb + 1) % VERBS.length;
		}, 2600);
		return () => clearInterval(id);
	});

	const FEATURES = [
		{ id: 'cut', title: 'Jeda dibuang', body: 'Diam, "eee", dan napas panjang hilang. Videomu jadi padat tanpa potong manual satu per satu.' },
		{ id: 'caption', title: 'Caption per kata', body: 'Teks muncul kata demi kata mengikuti suara, dengan gaya yang bisa kamu atur lewat prompt.' },
		{ id: 'broll', title: 'B-roll & overlay', body: 'Sisipkan klip pendukung, teks melayang, dan stiker di momen yang pas.' },
		{ id: 'sfx', title: 'Sound effect', body: 'Whoosh, pop, dan klik ditempatkan otomatis supaya video terasa hidup.' },
		{ id: 'render', title: 'Render siap upload', body: 'Hasil akhir 60 fps, rasio vertikal untuk Reels, TikTok, dan Shorts.' }
	] as const;

	const STEPS = [
		{ n: '01', title: 'Rekam', body: 'Rekam seperti biasa, dari HP pun bisa. Tidak perlu take sempurna.', tone: 'bg-bh-blue text-white' },
		{ n: '02', title: 'Ngobrol sama Claude', body: 'Pakai prompt dari kelas, jelaskan hasil yang kamu mau dengan bahasa sehari-hari.', tone: 'bg-bh-red text-white' },
		{ n: '03', title: 'Render & upload', body: 'Cek hasilnya, minta revisi lewat chat kalau perlu, lalu upload.', tone: 'bg-bh-yellow text-bh-ink' }
	];

	const FAQ = [
		{
			q: 'Aku pemula banget, bisa ikut?',
			a: 'Bisa. Materi dimulai dari nol: menyiapkan alat, menulis prompt, sampai render. Tidak perlu pengalaman ngedit maupun coding.'
		},
		{
			q: 'Butuh perangkat apa saja?',
			a: 'Laptop atau PC untuk proses edit dan render, plus akun Claude. Merekam videonya boleh pakai HP.'
		},
		{
			q: 'Apa bedanya dengan ngedit di CapCut?',
			a: 'Kamu tidak menggeser klip satu per satu di timeline. Kamu menjelaskan hasil yang diinginkan, AI yang mengerjakan bagian berulangnya.'
		},
		{
			q: 'Bayarnya lewat apa? Setelah bayar gimana?',
			a: 'Pembayaran lewat DOKU (virtual account bank dan metode lain yang tersedia di halaman bayar). Setelah pembayaran terkonfirmasi, akses kelas langsung aktif di akunmu dan info masuknya dikirim ke email.'
		},
		{
			q: 'Materinya bisa diulang?',
			a: 'Bisa. Video, prompt, dan file pendukung tersimpan di akunmu; buka lagi kapan saja selama aksesmu aktif.'
		}
	];

	function stats(items: CatalogItem[]) {
		const lessons = items.reduce((n, i) => n + i.lessonCount, 0);
		const minutes = Math.round(items.reduce((n, i) => n + i.totalDurationSec, 0) / 60);
		return [
			{ value: items.length, label: 'kelas' },
			{ value: lessons, label: 'video materi' },
			{ value: minutes >= 120 ? `${Math.round(minutes / 60)}j` : `${minutes}m`, label: 'durasi' }
		];
	}
</script>

<svelte:head>
	<title>framix · Kelas ngedit video pakai AI</title>
	<meta
		name="description"
		content="Belajar ngedit video cukup dengan ngobrol sama Claude: jeda dibuang, caption per kata, B-roll, SFX, sampai render siap upload."
	/>
</svelte:head>

<SiteContainer class="gap-16 md:gap-24">
	<!-- Hero -->
	<section class="relative isolate grid items-center gap-10 lg:grid-cols-[1fr_1.05fr] lg:gap-12">
		<div aria-hidden="true" class="pointer-events-none absolute inset-0 -z-10 hidden overflow-hidden lg:block">
			<div class="bg-bh-yellow absolute top-1/2 -right-32 size-[26rem] -translate-y-1/2 rounded-full opacity-25"></div>
		</div>

		<div class="flex flex-col gap-6">
			<p class="rise flex items-center gap-2 text-xs font-bold tracking-[0.2em] uppercase sm:text-sm">
				<span class="bh-stripe inline-block h-2 w-10"></span> Kelas ngedit pakai AI
			</p>
			<h1 class="rise text-5xl leading-[0.95] font-bold tracking-tight text-balance sm:text-6xl xl:text-7xl" style="--d:80ms">
				Ngedit video cukup
				<span class="sr-only">ngobrol</span>
				<span
					class="verb-box bg-bh-blue inline-grid overflow-hidden px-3 pb-1 text-white"
					style="rotate:{verb % 2 ? '1.5deg' : '-2deg'}; {verbWidths[verb] ? `width:calc(${verbWidths[verb]}px + 1.5rem)` : ''}"
					aria-hidden="true"
				>
					{#each VERBS as v, i (v)}
						<span
							class="verb col-start-1 row-start-1 justify-self-start"
							class:on={i === verb}
							class:out={i === prevVerb}
							bind:offsetWidth={verbWidths[i]}>{v}</span
						>
					{/each}
				</span>
				sama
				<span class="relative isolate inline-block">
					Claude
					{#key verb}<span class="marker bg-bh-yellow absolute inset-x-0 bottom-1 -z-10 h-4" aria-hidden="true"></span>{/key}
				</span>
			</h1>
			<p class="rise text-muted-foreground max-w-xl text-lg" style="--d:160ms">
				Dari video mentah sampai siap upload: jeda dibuang, caption per kata, B-roll, dan SFX. Kamu tinggal
				arahin lewat chat.
			</p>
			<p class="rise flex flex-wrap items-baseline gap-x-4 gap-y-1 text-sm font-bold uppercase" style="--d:240ms">
				<span class="text-muted-foreground">Tanpa</span>
				{#each ['CapCut', 'After Effects', 'coding'] as w, i (w)}
					<span class="strike relative" style="--s:{900 + i * 300}ms">{w}</span>
				{/each}
			</p>
			<div class="rise flex flex-wrap gap-3" style="--d:320ms">
				<Button size="lg" href="#katalog" class="px-5">Lihat kelasnya <ArrowDownIcon /></Button>
				{#if auth.user}
					<Button size="lg" variant="secondary" href="/learn" class="px-5">Lanjut belajar <ArrowRightIcon /></Button>
				{:else}
					<Button size="lg" variant="secondary" href="/login" class="px-5">Sudah ikut kelas? Masuk</Button>
				{/if}
			</div>

			{#await catalog then items}
				{#if items.length}
					<dl class="rise border-bh-edge dark:border-foreground/30 grid max-w-md grid-cols-3 border-2" style="--d:400ms">
						{#each stats(items) as s, i (s.label)}
							<div class={['flex flex-col px-4 py-2.5', i > 0 && 'border-bh-edge dark:border-foreground/30 border-l-2']}>
								<dt class="text-muted-foreground order-2 text-[11px] font-bold uppercase">{s.label}</dt>
								<dd class="font-display order-1 text-2xl font-bold">{s.value}</dd>
							</div>
						{/each}
					</dl>
				{/if}
			{/await}
		</div>

		<div class="rise flex justify-center lg:justify-end" style="--d:200ms">
			<EditorDemo />
		</div>
	</section>
</SiteContainer>

<!-- Marquee: runs only while visible -->
<div use:inview class="marquee bg-bh-ink text-bh-paper dark:bg-bh-blue my-16 overflow-hidden py-3 md:my-24" aria-hidden="true">
	<div class="track flex w-max">
		{#each [0, 1] as copy (copy)}
			<div class="flex shrink-0 items-center">
				{#each MARQUEE as word (word)}
					<span class="font-display px-6 text-2xl font-semibold whitespace-nowrap uppercase md:text-3xl">{word}</span>
					<Logo class="size-6" title="" />
				{/each}
			</div>
		{/each}
	</div>
</div>

<SiteContainer class="gap-16 pt-0 md:gap-24">
	<!-- What the AI does -->
	<section use:inview aria-labelledby="fitur" class="features flex flex-col gap-8">
		<div class="flex max-w-2xl flex-col gap-2">
			<h2 id="fitur" class="text-3xl font-bold tracking-tight md:text-4xl">Bagian capeknya dikerjain AI.</h2>
			<p class="text-muted-foreground">Kamu fokus ke cerita dan arahan. Ini yang kamu pelajari cara menyuruhnya:</p>
		</div>
		<div class="grid gap-5 sm:grid-cols-2 lg:grid-cols-6">
			{#each FEATURES as f, i (f.id)}
				<article
					class="bg-card border-bh-edge bh-shadow flex flex-col border-2 dark:border-foreground/25 {i < 2 ? 'lg:col-span-3' : 'lg:col-span-2'}"
				>
					<!-- Mini motion illustration -->
					<div class="viz bg-bh-ink relative flex h-28 items-center justify-center overflow-hidden px-5" aria-hidden="true">
						{#if f.id === 'cut'}
							<div class="flex h-8 w-full gap-1">
								<span class="bg-bh-blue flex-[3]"></span><span class="cut-gap"></span>
								<span class="bg-bh-blue flex-[4]"></span><span class="cut-gap" style="animation-delay:.15s"></span>
								<span class="bg-bh-blue flex-[2]"></span>
							</div>
						{:else if f.id === 'caption'}
							<div class="font-display flex gap-1.5 text-lg font-extrabold uppercase sm:text-xl">
								{#each ['jadi', 'lebih', 'cepat', 'banget'] as w, j (w)}
									<span class="cap-word px-1" style="animation-delay:{j * 0.5}s">{w}</span>
								{/each}
							</div>
						{:else if f.id === 'broll'}
							<div class="relative h-16 w-24 overflow-hidden">
								<span class="broll bg-bh-blue absolute inset-0"></span>
								<span class="broll bg-bh-red absolute inset-0" style="animation-delay:1s"></span>
								<span class="broll bg-bh-yellow absolute inset-0" style="animation-delay:2s"></span>
							</div>
						{:else if f.id === 'sfx'}
							<div class="flex h-14 items-end gap-1">
								{#each [0.2, 0.5, 0.1, 0.7, 0.3, 0.6, 0.15, 0.45, 0.25] as d, j (j)}
									<span class="eq bg-bh-yellow w-2 origin-bottom" style="animation-delay:-{d}s"></span>
								{/each}
							</div>
						{:else}
							<div class="flex w-full flex-col gap-2">
								<div class="flex justify-between font-mono text-xs font-bold text-white/80">
									<span>render</span><span class="text-bh-yellow">60 FPS</span>
								</div>
								<div class="h-2 bg-white/15"><div class="bar bg-bh-red h-full origin-left"></div></div>
							</div>
						{/if}
					</div>
					<div class="flex flex-col gap-1.5 p-5">
						<h3 class="text-lg font-bold">{f.title}</h3>
						<p class="text-muted-foreground text-sm">{f.body}</p>
					</div>
				</article>
			{/each}
		</div>
	</section>

	<!-- How it works -->
	<section aria-labelledby="alur" class="flex flex-col gap-8">
		<h2 id="alur" class="text-3xl font-bold tracking-tight md:text-4xl">Alurnya cuma tiga langkah.</h2>
		<ol class="border-bh-edge bh-shadow grid border-2 md:grid-cols-3 dark:border-foreground/25">
			{#each STEPS as s, i (s.n)}
				<li
					class="flex flex-col gap-3 p-6 {s.tone} {i > 0
						? 'border-bh-edge border-t-2 md:border-t-0 md:border-l-2 dark:border-foreground/25'
						: ''}"
				>
					<span class="font-display text-5xl leading-none font-bold opacity-50">{s.n}</span>
					<h3 class="text-xl font-bold">{s.title}</h3>
					<p class="opacity-90">{s.body}</p>
				</li>
			{/each}
		</ol>
	</section>

	<!-- Catalog -->
	<section id="katalog" aria-labelledby="katalog-judul" class="flex scroll-mt-20 flex-col gap-8">
		<div class="flex flex-col gap-2">
			<h2 id="katalog-judul" class="text-3xl font-bold tracking-tight md:text-4xl">Pilih kelasnya</h2>
			<p class="text-muted-foreground">Video materi, prompt siap salin, dan file pendukung dalam satu akses.</p>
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
							class="group/course pt-0 transition-[translate,box-shadow] hover:-translate-x-1 hover:-translate-y-1 hover:bh-shadow-lg motion-reduce:transition-none"
						>
							<a
								href="/courses/{item.slug}"
								tabindex="-1"
								aria-hidden="true"
								class="border-bh-edge border-b-2 dark:border-foreground/25"
							>
								<CourseCover title={item.title} coverUrl={item.coverUrl} />
							</a>
							<Card.Header>
								<Card.Title class="line-clamp-2 text-lg leading-snug">
									<a
										href="/courses/{item.slug}"
										class="decoration-bh-yellow decoration-4 underline-offset-4 hover:underline">{item.title}</a
									>
								</Card.Title>
								{#if item.description}<Card.Description class="line-clamp-2">{item.description}</Card.Description>{/if}
							</Card.Header>
							<Card.Content class="mt-auto flex flex-col gap-3">
								<p class="text-muted-foreground text-sm">
									{item.moduleCount} modul · {item.lessonCount} video{#if item.totalDurationSec}&nbsp;· {duration(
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
										Lihat kelasnya <ArrowRightIcon class="transition-transform group-hover/course:translate-x-1" />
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

	<!-- FAQ -->
	<section aria-labelledby="faq" class="grid gap-8 lg:grid-cols-[1fr_1.6fr]">
		<div class="flex flex-col gap-2">
			<h2 id="faq" class="text-3xl font-bold tracking-tight md:text-4xl">Masih ragu?</h2>
			<p class="text-muted-foreground">Pertanyaan yang paling sering ditanyakan sebelum ikut kelas.</p>
		</div>
		<Accordion.Root type="single" class="border-bh-edge bg-card bh-shadow border-2 dark:border-foreground/25">
			{#each FAQ as item, i (item.q)}
				<Accordion.Item value="q{i}" class="px-5">
					<Accordion.Trigger class="text-base font-semibold">{item.q}</Accordion.Trigger>
					<Accordion.Content class="text-muted-foreground">{item.a}</Accordion.Content>
				</Accordion.Item>
			{/each}
		</Accordion.Root>
	</section>

	<!-- Closing band (guests) -->
	{#if !auth.user}
		<section class="bg-bh-blue border-bh-edge bh-shadow-lg relative isolate overflow-hidden border-2 text-white">
			<div aria-hidden="true" class="absolute inset-y-0 right-0 -z-10 hidden w-64 md:block">
				<div class="bg-bh-red absolute top-6 right-28 size-24 rounded-full"></div>
				<div class="bg-bh-yellow absolute right-0 bottom-0 size-40 [clip-path:polygon(0_100%,100%_0,100%_100%)]"></div>
			</div>
			<div class="flex flex-col gap-4 p-8 md:p-12">
				<h2 class="max-w-xl text-3xl font-bold tracking-tight md:text-4xl">Video berikutnya, kamu edit sambil ngobrol.</h2>
				<p class="max-w-lg text-white/85">Buat akun gratis, pilih kelasnya, dan mulai dari video pertama hari ini.</p>
				<div class="flex flex-wrap gap-3">
					<Button size="lg" variant="secondary" href="#katalog" class="px-5">Pilih kelas</Button>
					<Button size="lg" variant="ghost" href="/register" class="px-5 text-white hover:bg-white/10 hover:text-white"
						>Daftar gratis</Button
					>
				</div>
			</div>
		</section>
	{/if}
</SiteContainer>

<style>
	/* Looping illustrations run only while their section is on screen (data-inview, see inview.ts) */
	.marquee .track,
	.features .viz * {
		animation-play-state: paused !important;
	}
	.marquee:global([data-inview]) .track,
	.features:global([data-inview]) .viz * {
		animation-play-state: running !important;
	}

	.track {
		animation: marquee 32s linear infinite;
	}

	/* Hero entrance: lines rise in one after another */
	.rise {
		animation: rise 700ms cubic-bezier(0.22, 1, 0.36, 1) var(--d, 0ms) both;
	}
	/* Rotating verb: the new word slides up into the block, the old one leaves through the top */
	.verb-box {
		transition:
			rotate 600ms cubic-bezier(0.34, 1.56, 0.64, 1),
			width 550ms cubic-bezier(0.65, 0, 0.35, 1);
	}
	.verb {
		transform: translateY(110%);
	}
	.verb.on,
	.verb.out {
		transition: transform 550ms cubic-bezier(0.65, 0, 0.35, 1);
	}
	.verb.on {
		transform: translateY(0);
	}
	.verb.out:not(.on) {
		transform: translateY(-110%);
	}
	/* Highlighter under "Claude", redrawn whenever the verb changes */
	.marker {
		transform-origin: left;
		animation: draw 700ms cubic-bezier(0.65, 0, 0.35, 1) 150ms both;
	}
	/* "Tanpa CapCut / After Effects / coding": each word gets struck through in turn */
	.strike::after {
		content: '';
		position: absolute;
		inset-inline: -3px;
		top: 50%;
		height: 3px;
		background: var(--bh-red);
		transform-origin: left;
		transform: scaleX(0) rotate(-4deg);
		animation: strike 450ms cubic-bezier(0.65, 0, 0.35, 1) var(--s) forwards;
	}
	.cut-gap {
		flex: 1.5 1 0;
		background: repeating-linear-gradient(-45deg, var(--bh-red) 0 3px, transparent 3px 7px);
		animation: cut 3s cubic-bezier(0.65, 0, 0.35, 1) infinite;
	}
	.cap-word {
		color: rgb(242 233 220 / 0.3);
		animation: word 2s steps(1) infinite;
	}
	.broll {
		transform: translateX(140%);
		animation: slide 3s cubic-bezier(0.65, 0, 0.35, 1) infinite;
	}
	.eq {
		height: 100%;
		animation: eq 0.9s ease-in-out infinite alternate;
	}
	.bar {
		animation: render 2.6s cubic-bezier(0.65, 0, 0.35, 1) infinite;
	}

	@keyframes rise {
		from {
			opacity: 0;
			transform: translateY(18px);
		}
	}
	@keyframes draw {
		from {
			transform: scaleX(0);
		}
	}
	@keyframes strike {
		to {
			transform: scaleX(1) rotate(-4deg);
		}
	}
	@keyframes marquee {
		to {
			transform: translateX(-50%);
		}
	}
	@keyframes cut {
		0%,
		30% {
			flex-grow: 1.5;
			opacity: 1;
		}
		55%,
		85% {
			flex-grow: 0;
			opacity: 0;
		}
		100% {
			flex-grow: 1.5;
			opacity: 1;
		}
	}
	@keyframes word {
		0% {
			background: var(--bh-yellow);
			color: var(--bh-ink);
		}
		25%,
		100% {
			background: transparent;
			color: rgb(242 233 220 / 0.3);
		}
	}
	@keyframes slide {
		0% {
			transform: translateX(140%);
		}
		15%,
		33% {
			transform: translateX(0);
		}
		48%,
		100% {
			transform: translateX(-140%);
		}
	}
	@keyframes eq {
		from {
			transform: scaleY(0.15);
		}
		to {
			transform: scaleY(1);
		}
	}
	@keyframes render {
		from {
			transform: scaleX(0);
		}
		80%,
		to {
			transform: scaleX(1);
		}
	}

	/* Reduced motion: keep things alive but gentle. No sliding panels, and a slow marquee. */
	@media (prefers-reduced-motion: reduce) {
		.track {
			animation-duration: 90s;
		}
		.broll {
			transform: none;
			animation-name: swap;
		}
	}
	@keyframes swap {
		0%,
		100% {
			opacity: 0;
		}
		12%,
		33% {
			opacity: 1;
		}
		45% {
			opacity: 0;
		}
	}
</style>
