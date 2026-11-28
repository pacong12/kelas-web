<script lang="ts">
	import ArrowRightIcon from '@lucide/svelte/icons/arrow-right';
	import LibraryIcon from '@lucide/svelte/icons/library';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import * as Accordion from '$lib/components/ui/accordion/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Empty from '$lib/components/ui/empty/index.js';
	import { Skeleton } from '$lib/components/ui/skeleton/index.js';
	import EditorDemo from '$lib/components/home/editor-demo.svelte';
	import FlowHero from '$lib/components/home/flow-hero.svelte';
	import BigWordmark from '$lib/components/home/big-wordmark.svelte';
	import HighlightTitle from '$lib/components/highlight-title.svelte';
	import CourseCover from '$lib/components/learn/course-cover.svelte';
	import ErrorAlert from '$lib/components/error-alert.svelte';
	import { api } from '$lib/api.js';
	import { auth } from '$lib/auth.svelte.js';
	import { duration, rupiah } from '$lib/format.js';
	import { inview } from '$lib/inview.js';
	import { countUp, reveal } from '$lib/motion.js';
	import type { CatalogItem } from '$lib/types.js';

	const catalog = api<CatalogItem[]>('/catalog', { auth: false });

	const owned = (slug: string) => auth.user?.enrollments.some((e) => e.product.slug === slug) ?? false;

	const TICKER = ['Jeda dibuang', 'Caption per kata', 'B-roll & overlay', 'Sound effect', 'Render 60 fps', 'Tanpa CapCut', 'Tanpa After Effects', 'Tanpa coding'];

	const FEATURES = [
		{ id: 'cut', title: 'Jeda dibuang', body: 'Diam, "eee", dan napas panjang hilang tanpa potong manual satu per satu.' },
		{ id: 'caption', title: 'Caption per kata', body: 'Teks muncul kata demi kata mengikuti suara, gayanya diatur lewat prompt.' },
		{ id: 'sfx', title: 'Sound effect', body: 'Whoosh, pop, dan klik ditempatkan di momen yang pas.' },
		{ id: 'broll', title: 'B-roll & overlay', body: 'Klip pendukung, teks melayang, dan stiker muncul tepat waktu.' },
		{ id: 'render', title: 'Render siap upload', body: '60 fps, vertikal untuk Reels, TikTok, dan Shorts.' }
	] as const;

	const STEPS = [
		{ n: '01', title: 'Rekam seadanya.', body: 'Dari HP pun bisa. Salah ucap dan jeda panjang biarkan saja, nanti dibereskan.' },
		{ n: '02', title: 'Ngobrol sama Claude.', body: 'Pakai prompt dari kelas, jelaskan hasil yang kamu mau dengan bahasa sehari-hari.' },
		{ n: '03', title: 'Render, lalu upload.', body: 'Cek hasilnya, minta revisi lewat chat kalau perlu. Selesai tanpa membuka timeline.' }
	];
	// The step closest to the middle of the screen is the active one
	let activeStep = $state(0);
	function watchStep(node: HTMLElement, i: number) {
		const io = new IntersectionObserver(([e]) => e.isIntersecting && (activeStep = i), {
			rootMargin: '-45% 0px -45% 0px'
		});
		io.observe(node);
		return { destroy: () => io.disconnect() };
	}

	const FAQ = [
		{
			q: 'Aku pemula banget, bisa ikut?',
			a: 'Bisa. Materi dimulai dari nol: menyiapkan alat, menulis prompt, sampai render. Tidak perlu pengalaman ngedit maupun coding.'
		},
		{ q: 'Butuh perangkat apa saja?', a: 'Laptop atau PC untuk proses edit dan render, plus akun Claude. Merekam videonya boleh pakai HP.' },
		{
			q: 'Apa bedanya dengan ngedit di CapCut?',
			a: 'Kamu tidak menggeser klip satu per satu di timeline. Kamu menjelaskan hasil yang diinginkan, AI yang mengerjakan bagian berulangnya.'
		},
		{
			q: 'Bayarnya lewat apa? Setelah bayar gimana?',
			a: 'Pembayaran lewat DOKU (virtual account bank dan metode lain yang tersedia di halaman bayar). Setelah pembayaran terkonfirmasi, akses kelas langsung aktif di akunmu dan info masuknya dikirim ke email.'
		},
		{ q: 'Materinya bisa diulang?', a: 'Bisa. Video, prompt, dan file pendukung tersimpan di akunmu; buka lagi kapan saja selama aksesmu aktif.' }
	];

	function stats(items: CatalogItem[]) {
		return [
			{ value: items.length, label: 'Kelas tersedia' },
			{ value: items.reduce((n, i) => n + i.lessonCount, 0), label: 'Video materi' },
			{ value: Math.max(1, Math.round(items.reduce((n, i) => n + i.totalDurationSec, 0) / 60)), label: 'Menit materi' },
			{ value: 0, label: 'Baris kode ditulis' }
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

<div class="overflow-x-clip">
	<!-- ── Hero ── -->
	<section class="mx-auto max-w-6xl px-4 pt-14 md:pt-20">
		<p class="rise eyebrow">Kelas ngedit pakai AI</p>
		<HighlightTitle
			tag="h1"
			lines={[['Ngedit', 'video', 'cukup', 'ngobrol'], ['sama', 'Claude.']]}
			auto={false}
			roll={{ at: 3, words: ['ngobrol', 'chat', 'curhat', 'ngetik'], every: 2200 }}
			class="mt-5 text-[clamp(2.6rem,6.6vw,5rem)]"
		/>
		<div class="rise mt-8 flex flex-wrap items-center gap-3" style="--d:180ms">
			<Button size="lg" href="#katalog">Lihat kelasnya</Button>
			{#if auth.user}
				<Button size="lg" variant="outline" href="/learn">Lanjut belajar</Button>
			{:else}
				<Button size="lg" variant="outline" href="#cara-kerja">Cara kerjanya</Button>
			{/if}
		</div>
	</section>

	<section class="rise relative mx-auto mt-12 max-w-[1400px] px-4" style="--d:260ms" aria-label="Alur kerja">
		<FlowHero />
	</section>

	<!-- ── Stats + ticker ── -->
	{#await catalog then items}
		{#if items.length}
			<section class="border-border mt-16 border-y" aria-label="Isi katalog">
				<dl class="mx-auto grid max-w-6xl grid-cols-2 md:grid-cols-4">
					{#each stats(items) as s, i (s.label)}
						<div
							class="border-border flex flex-col gap-2 px-4 py-8 md:py-10 {i % 2 ? 'border-l' : ''} {i > 1 ? 'border-t md:border-t-0' : ''} {i === 2
								? 'md:border-l'
								: ''}"
						>
							<dd class="display text-5xl tabular-nums md:text-6xl" use:countUp={{ value: s.value, delay: i * 100 }}></dd>
							<dt class="text-muted-foreground order-last text-sm">{s.label}</dt>
						</div>
					{/each}
				</dl>
				<div use:inview class="ticker border-border overflow-hidden border-t py-3.5" aria-hidden="true">
					<div class="track flex w-max">
						{#each [0, 1] as copy (copy)}
							<div class="flex shrink-0 items-center">
								{#each TICKER as word (word)}
									<span class="text-muted-foreground px-6 text-sm whitespace-nowrap">{word}</span>
									<span class="text-hot">/</span>
								{/each}
							</div>
						{/each}
					</div>
				</div>
			</section>
		{/if}
	{/await}

	<!-- ── What the AI does ── -->
	<section use:inview class="features mx-auto max-w-6xl px-4 py-24 md:py-32" aria-labelledby="fitur">
		<div use:reveal>
			<p class="eyebrow">Yang kamu pelajari</p>
			<h2 id="fitur" class="display mt-5 text-[clamp(2.25rem,5.5vw,4rem)]">
				Bagian capeknya<br /><span class="dim">dikerjain AI.</span>
			</h2>
		</div>
		<div class="mt-14 grid gap-4 md:grid-cols-6">
			{#each FEATURES as f, i (f.id)}
				<article
					use:reveal
					style="--d:{i * 80}ms"
					class="group bg-card border-border hover:border-foreground/20 flex flex-col overflow-hidden rounded-2xl border transition-colors {i < 3
						? 'md:col-span-2'
						: 'md:col-span-3'}"
				>
					<div class="viz border-border relative grid h-40 place-items-center overflow-hidden border-b px-8" aria-hidden="true">
						{#if f.id === 'cut'}
							<div class="flex h-7 w-full max-w-64 gap-1">
								<span class="bg-primary flex-[3] rounded-sm"></span><span class="cut-gap rounded-sm"></span>
								<span class="bg-primary flex-[4] rounded-sm"></span><span class="cut-gap rounded-sm" style="animation-delay:.15s"></span>
								<span class="bg-primary flex-[2] rounded-sm"></span>
							</div>
						{:else if f.id === 'caption'}
							<div class="flex gap-1.5 text-lg font-semibold tracking-tight">
								{#each ['jadi', 'lebih', 'cepat'] as w, j (w)}
									<span class="cap-word rounded-md px-1.5" style="animation-delay:{j * 0.6}s">{w}</span>
								{/each}
							</div>
						{:else if f.id === 'sfx'}
							<div class="flex h-14 items-end gap-1">
								{#each [0.2, 0.5, 0.1, 0.7, 0.3, 0.6, 0.15, 0.45, 0.25, 0.55, 0.05] as d, j (j)}
									<span class="eq bg-bh-yellow w-1.5 origin-bottom rounded-full" style="animation-delay:-{d}s"></span>
								{/each}
							</div>
						{:else if f.id === 'broll'}
							<div class="relative h-20 w-36 overflow-hidden rounded-lg">
								<span class="broll bg-bh-blue absolute inset-0"></span>
								<span class="broll bg-bh-red absolute inset-0" style="animation-delay:1s"></span>
								<span class="broll bg-bh-yellow absolute inset-0" style="animation-delay:2s"></span>
							</div>
						{:else}
							<div class="flex w-full max-w-72 flex-col gap-2 font-mono text-xs">
								<div class="text-muted-foreground flex justify-between"><span>render</span><span class="text-hot">60 fps</span></div>
								<div class="bg-foreground/10 h-1.5 overflow-hidden rounded-full">
									<div class="bar bg-primary h-full origin-left rounded-full"></div>
								</div>
							</div>
						{/if}
					</div>
					<div class="flex flex-col gap-1.5 p-6">
						<p class="text-muted-foreground font-mono text-xs">0{i + 1}</p>
						<h3 class="text-lg font-semibold">{f.title}</h3>
						<p class="text-muted-foreground text-sm leading-relaxed">{f.body}</p>
					</div>
				</article>
			{/each}
		</div>
	</section>

	<!-- ── How it works: sticky demo + steps that light up on scroll ── -->
	<section id="cara-kerja" class="mx-auto max-w-6xl scroll-mt-20 px-4 pb-24 md:pb-32" aria-labelledby="alur">
		<div use:reveal>
			<p class="eyebrow">Cara kerja</p>
			<h2 id="alur" class="display mt-5 text-[clamp(2.25rem,5.5vw,4rem)]">
				Tiga langkah,<br /><span class="dim">satu obrolan.</span>
			</h2>
		</div>
		<div class="mt-14 grid gap-10 md:grid-cols-2 md:gap-16">
			<div class="md:sticky md:top-28 md:self-start">
				<EditorDemo />
			</div>
			<ol class="flex flex-col">
				{#each STEPS as s, i (s.n)}
					<li
						use:watchStep={i}
						class="step border-border flex min-h-[38vh] flex-col justify-center gap-4 border-t py-10 transition-opacity duration-500"
						class:on={activeStep === i}
						aria-current={activeStep === i ? 'step' : undefined}
					>
						<p class="text-muted-foreground font-mono text-xs">{s.n}</p>
						<h3 class="display text-4xl md:text-5xl">{s.title}</h3>
						<p class="text-muted-foreground max-w-md text-lg leading-relaxed">{s.body}</p>
					</li>
				{/each}
			</ol>
		</div>
	</section>

	<!-- ── Catalog ── -->
	<section id="katalog" class="border-border scroll-mt-20 border-t" aria-labelledby="katalog-judul">
		<div class="mx-auto max-w-6xl px-4 py-24 md:py-32">
			<div use:reveal>
				<p class="eyebrow">Kelas</p>
				<h2 id="katalog-judul" class="display mt-5 text-[clamp(2.25rem,5.5vw,4rem)]">
					Pilih kelasnya,<br /><span class="dim">mulai hari ini.</span>
				</h2>
			</div>

			{#await catalog}
				<div class="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
					{#each [1, 2, 3] as i (i)}<Skeleton class="h-96 rounded-2xl" />{/each}
				</div>
			{:then items}
				{#if items.length === 0}
					<Empty.Root class="border-border mt-14 rounded-2xl border border-dashed">
						<Empty.Header>
							<Empty.Media variant="icon"><LibraryIcon /></Empty.Media>
							<Empty.Title>Belum ada kelas</Empty.Title>
							<Empty.Description>Kelas baru akan segera hadir.</Empty.Description>
						</Empty.Header>
					</Empty.Root>
				{:else}
					<div class="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
						{#each items as item, i (item.slug)}
							{@const mine = owned(item.slug)}
							<article
								use:reveal
								style="--d:{i * 90}ms"
								class="group bg-card border-border hover:border-foreground/20 relative flex flex-col overflow-hidden rounded-2xl border transition-colors"
							>
								<div class="border-border overflow-hidden border-b">
									<CourseCover
										title={item.title}
										coverUrl={item.coverUrl}
										class="*:transition-transform *:duration-700 *:ease-[cubic-bezier(.22,1,.36,1)] group-hover:*:scale-[1.04]"
									/>
								</div>
								<div class="flex flex-1 flex-col gap-3 p-6">
									<p class="text-muted-foreground font-mono text-xs">
										{item.moduleCount} modul · {item.lessonCount} video{#if item.totalDurationSec}&nbsp;· {duration(item.totalDurationSec)}{/if}
									</p>
									<h3 class="text-xl leading-snug font-semibold">
										<a href="/courses/{item.slug}" class="after:absolute after:inset-0">{item.title}</a>
									</h3>
									{#if item.description}<p class="text-muted-foreground line-clamp-2 text-sm leading-relaxed">{item.description}</p>{/if}
									<div class="mt-auto flex items-end justify-between gap-3 pt-4">
										{#if mine}
											<span class="text-sm font-medium">Sudah kamu miliki</span>
										{:else if item.startingPrice !== null}
											<div>
												<p class="text-muted-foreground text-xs">Mulai</p>
												<p class="flex items-baseline gap-2">
													<span class="text-2xl font-semibold tracking-tight">{rupiah(item.startingPrice)}</span>
													{#if item.compareAtPrice && item.compareAtPrice > item.startingPrice}
														<span class="text-muted-foreground text-sm line-through">{rupiah(item.compareAtPrice)}</span>
													{/if}
												</p>
											</div>
										{/if}
										<span
											class="border-foreground/15 group-hover:bg-primary group-hover:text-primary-foreground grid size-10 shrink-0 place-items-center rounded-full border transition-[background-color,color,border-color]"
											aria-hidden="true"
										>
											<ArrowRightIcon class="size-4 transition-transform duration-300 group-hover:-rotate-45" />
										</span>
									</div>
								</div>
							</article>
						{/each}
					</div>
				{/if}
			{:catch err}
				<div class="mt-14"><ErrorAlert error={err} /></div>
			{/await}
		</div>
	</section>

	<!-- ── FAQ ── -->
	<section id="faq" class="border-border scroll-mt-20 border-t" aria-labelledby="faq-judul">
		<div class="mx-auto grid max-w-6xl gap-12 px-4 py-24 md:grid-cols-[1fr_1.5fr] md:py-32">
			<div use:reveal>
				<p class="eyebrow">FAQ</p>
				<h2 id="faq-judul" class="display mt-5 text-[clamp(2.25rem,5.5vw,4rem)]">
					Masih ragu?<br /><span class="dim">Baca ini dulu.</span>
				</h2>
			</div>
			<div use:reveal style="--d:120ms">
				<Accordion.Root type="single" class="border-border border-t">
					{#each FAQ as item, i (item.q)}
						<Accordion.Item value="q{i}" class="border-border border-b">
							<Accordion.Trigger class="group/q py-6 text-base font-medium hover:no-underline md:text-lg **:data-[slot=accordion-trigger-icon]:hidden!">
								<span class="flex-1 text-left">{item.q}</span>
								<PlusIcon
									class="text-muted-foreground size-5 shrink-0 transition-transform duration-300 group-aria-expanded/q:rotate-45"
								/>
							</Accordion.Trigger>
							<Accordion.Content class="text-muted-foreground pb-6 text-base leading-relaxed">{item.a}</Accordion.Content>
						</Accordion.Item>
					{/each}
				</Accordion.Root>
			</div>
		</div>
	</section>

	<!-- ── Closing ── -->
	<section class="border-border border-t">
		<div use:reveal class="mx-auto flex max-w-6xl flex-col items-center px-4 py-28 text-center md:py-40">
			<h2 class="display text-[clamp(3rem,10vw,8rem)]">
				Edit video<br /><span class="dim">sambil ngobrol.</span>
			</h2>
			<div class="mt-12 flex flex-wrap justify-center gap-3">
				<Button size="lg" href="#katalog">Pilih kelas</Button>
				{#if !auth.user}<Button size="lg" variant="outline" href="/register">Daftar gratis</Button>{/if}
			</div>
		</div>
	</section>

	<!-- Giant playable wordmark -->
	<BigWordmark />
</div>

<style>
	/* Entrance for the hero */
	.rise {
		animation: rise 800ms cubic-bezier(0.22, 1, 0.36, 1) var(--d, 0ms) both;
	}
	@keyframes rise {
		from {
			opacity: 0;
			transform: translateY(20px);
		}
	}

	/* Ticker: only runs while visible */
	.track {
		animation: marquee 40s linear infinite;
		animation-play-state: paused;
	}
	.ticker:global([data-inview]) .track {
		animation-play-state: running;
	}
	@keyframes marquee {
		to {
			transform: translateX(-50%);
		}
	}

	/* Steps: the active one is bright, the rest are dimmed */
	.step {
		opacity: 0.3;
	}
	.step.on {
		opacity: 1;
	}

	/* Mini visuals in the feature cards (paused off screen) */
	.features .viz :global(*) {
		animation-play-state: paused;
	}
	.features:global([data-inview]) .viz :global(*) {
		animation-play-state: running;
	}
	.cut-gap {
		flex: 1.4 1 0;
		background: repeating-linear-gradient(-45deg, var(--hot) 0 2px, transparent 2px 6px);
		animation: cut 3s cubic-bezier(0.65, 0, 0.35, 1) infinite;
	}
	.cap-word {
		color: var(--muted-foreground);
		animation: word 1.8s steps(1) infinite;
	}
	.broll {
		transform: translateX(110%);
		animation: slide 3s cubic-bezier(0.65, 0, 0.35, 1) infinite;
	}
	.eq {
		height: 100%;
		animation: eq 0.9s ease-in-out infinite alternate;
	}
	.bar {
		animation: render 2.6s cubic-bezier(0.65, 0, 0.35, 1) infinite;
	}
	@keyframes cut {
		0%,
		30% {
			flex-grow: 1.4;
			opacity: 1;
		}
		55%,
		85% {
			flex-grow: 0;
			opacity: 0;
		}
		100% {
			flex-grow: 1.4;
			opacity: 1;
		}
	}
	@keyframes word {
		0% {
			background: var(--bh-yellow);
			color: #141414;
		}
		33%,
		100% {
			background: transparent;
			color: var(--muted-foreground);
		}
	}
	@keyframes slide {
		0% {
			transform: translateX(110%);
		}
		15%,
		33% {
			transform: translateX(0);
		}
		48%,
		100% {
			transform: translateX(-110%);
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
</style>
