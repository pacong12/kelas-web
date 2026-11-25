<script lang="ts">
	import ArrowRightIcon from '@lucide/svelte/icons/arrow-right';
	import LibraryIcon from '@lucide/svelte/icons/library';
	import * as Accordion from '$lib/components/ui/accordion/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Empty from '$lib/components/ui/empty/index.js';
	import { Skeleton } from '$lib/components/ui/skeleton/index.js';
	import CatalogGrid from '$lib/components/catalog-grid.svelte';
	import ErrorAlert from '$lib/components/error-alert.svelte';
	import Logo from '$lib/components/logo.svelte';
	import HeroArt from '$lib/components/landing/hero-art.svelte';
	import { api } from '$lib/api.js';
	import type { CatalogItem } from '$lib/types.js';

	/** Home page for visitors, in the logo's palette. Signed-in members get the plain catalog instead. */
	const catalog = api<CatalogItem[]>('/catalog', { auth: false });

	const VALUES = [
		{
			shape: 'circle',
			color: 'bg-brand-red',
			title: 'Video berurutan',
			text: 'Materi disusun dari persiapan sampai praktik. Tonton, tandai selesai, lanjut ke berikutnya.'
		},
		{
			shape: 'square',
			color: 'bg-brand-blue',
			title: 'Prompt & gaya siap pakai',
			text: 'Salin prompt, unduh file gaya, dan pakai kamus istilah supaya AI langsung paham maksudmu.'
		},
		{
			shape: 'triangle',
			color: 'bg-brand-yellow',
			title: 'Akses selamanya',
			text: 'Bayar sekali per paket. Materi tetap bisa dibuka kapan saja, termasuk pembaruannya.'
		}
	] as const;

	const STEPS = [
		{ title: 'Pilih kelas & paket', text: 'Lihat isi materinya dulu; beberapa pelajaran bisa ditonton gratis.' },
		{ title: 'Bayar sesukamu', text: 'Virtual account bank, e-wallet, gerai retail, atau kartu. Akses aktif otomatis.' },
		{ title: 'Belajar kapan saja', text: 'Dari laptop atau HP. Progres dan checklist tersimpan di akunmu.' }
	];

	const FAQ = [
		{
			q: 'Berapa lama aksesnya?',
			a: 'Selamanya untuk paket yang kamu beli, termasuk pembaruan materi di paket itu.'
		},
		{
			q: 'Metode pembayaran apa saja?',
			a: 'Virtual account (BCA, Mandiri, BRI, BNI, dan lainnya), e-wallet (OVO, ShopeePay, DANA, LinkAja), Alfamart/Indomaret, dan kartu kredit/debit. Pembayaran diproses oleh DOKU.'
		},
		{
			q: 'Belum punya akun, bisa langsung beli?',
			a: 'Bisa. Akun dibuat otomatis dari email yang kamu isi saat membeli, dan tautan untuk mengatur password dikirim ke email itu.'
		},
		{
			q: 'Bisa upgrade paket nanti?',
			a: 'Bisa. Beli paket yang lebih tinggi kapan saja dari halaman kelas; materi tambahannya langsung terbuka.'
		},
		{
			q: 'Apakah ada invoice?',
			a: 'Ada. Setiap pembelian yang lunas punya invoice yang bisa diunduh sebagai PDF dari Riwayat pembelian.'
		}
	];
</script>

<svelte:head>
	<title>framix · Kelas online bikin video dengan AI</title>
	<meta name="description" content="Belajar bikin video dengan AI: video berurutan, prompt siap salin, dan file gaya siap pakai. Sekali bayar, akses selamanya." />
</svelte:head>

{#snippet shape(kind: string, color: string)}
	{#if kind === 'circle'}
		<span class="{color} block size-10 rounded-full" aria-hidden="true"></span>
	{:else if kind === 'square'}
		<span class="{color} block size-10" aria-hidden="true"></span>
	{:else}
		<span class="{color} block size-10 [clip-path:polygon(100%_0,100%_100%,0_100%)]" aria-hidden="true"></span>
	{/if}
{/snippet}

<!-- Hero -->
<section class="bg-brand-cream">
	<div class="mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 md:grid-cols-[1.1fr_1fr] md:py-20">
		<div class="flex flex-col gap-6">
			<span class="flex items-center gap-2 text-sm font-semibold tracking-wide uppercase">
				<span class="bg-brand-red size-2.5 rounded-full" aria-hidden="true"></span>
				Kelas online framix
			</span>
			<h1 class="text-4xl font-bold tracking-tight text-balance md:text-6xl">
				Bikin video yang <span class="text-brand-blue dark:text-brand-yellow">rapi</span>, dibantu
				<span class="decoration-brand-yellow underline decoration-8 underline-offset-4">AI</span>.
			</h1>
			<p class="text-muted-foreground max-w-xl text-lg">
				Belajar langkah demi langkah lewat video, prompt siap salin, dan file gaya yang tinggal dipakai. Sekali bayar,
				akses selamanya.
			</p>
			<div class="flex flex-wrap gap-3">
				<Button size="lg" href="#kelas" class="bg-brand-blue hover:bg-brand-blue/90 text-white">
					Lihat kelas <ArrowRightIcon />
				</Button>
				<Button size="lg" variant="outline" href="/login" class="bg-transparent">Sudah punya akun? Masuk</Button>
			</div>
		</div>
		<div class="mx-auto w-full max-w-md md:max-w-none">
			<HeroArt class="shadow-[12px_12px_0_0_var(--color-brand-ink)] dark:shadow-[12px_12px_0_0_var(--color-brand-yellow)]" />
		</div>
	</div>
	<!-- the logo's color strip -->
	<div class="grid h-2 grid-cols-4" aria-hidden="true">
		<span class="bg-brand-blue"></span><span class="bg-brand-red"></span><span class="bg-brand-yellow"></span><span class="bg-brand-ink dark:bg-foreground"></span>
	</div>
</section>

<!-- Values -->
<section class="mx-auto max-w-6xl px-4 py-16">
	<div class="grid gap-10 md:grid-cols-3">
		{#each VALUES as v (v.title)}
			<div class="flex flex-col gap-3">
				{@render shape(v.shape, v.color)}
				<h2 class="text-xl font-semibold tracking-tight">{v.title}</h2>
				<p class="text-muted-foreground">{v.text}</p>
			</div>
		{/each}
	</div>
</section>

<!-- Classes -->
<section id="kelas" class="bg-muted/40 scroll-mt-14 border-y">
	<div class="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-16">
		<div class="flex flex-col gap-2">
			<h2 class="text-3xl font-bold tracking-tight">Kelas</h2>
			<p class="text-muted-foreground">Lihat isi materinya, tonton pelajaran gratis, lalu pilih paket.</p>
		</div>
		{#await catalog}
			<div class="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
				{#each [1, 2, 3] as i (i)}<Skeleton class="h-96 rounded-xl" />{/each}
			</div>
		{:then items}
			{#if items.length}
				<CatalogGrid {items} />
			{:else}
				<Empty.Root class="border border-dashed">
					<Empty.Header>
						<Empty.Media variant="icon"><LibraryIcon /></Empty.Media>
						<Empty.Title>Kelas baru segera hadir</Empty.Title>
					</Empty.Header>
				</Empty.Root>
			{/if}
		{:catch err}
			<ErrorAlert error={err} />
		{/await}
	</div>
</section>

<!-- How it works -->
<section class="mx-auto max-w-6xl px-4 py-16">
	<h2 class="mb-10 text-3xl font-bold tracking-tight">Cara belajarnya</h2>
	<ol class="grid gap-6 md:grid-cols-3">
		{#each STEPS as s, i (s.title)}
			<li class="border-brand-ink dark:border-border flex flex-col gap-3 border-2 p-6">
				<span
					class="grid size-10 place-items-center text-lg font-bold text-white {['bg-brand-blue', 'bg-brand-red', 'bg-brand-ink dark:bg-foreground dark:text-background'][i]}"
					aria-hidden="true">{i + 1}</span
				>
				<h3 class="text-lg font-semibold">{s.title}</h3>
				<p class="text-muted-foreground">{s.text}</p>
			</li>
		{/each}
	</ol>
</section>

<!-- FAQ -->
<section class="mx-auto max-w-3xl px-4 pb-16">
	<h2 class="mb-6 text-3xl font-bold tracking-tight">Pertanyaan umum</h2>
	<Accordion.Root type="single">
		{#each FAQ as f, i (i)}
			<Accordion.Item value={String(i)}>
				<Accordion.Trigger class="text-base">{f.q}</Accordion.Trigger>
				<Accordion.Content class="text-muted-foreground text-base">{f.a}</Accordion.Content>
			</Accordion.Item>
		{/each}
	</Accordion.Root>
</section>

<!-- Call to action -->
<section class="bg-brand-blue text-white">
	<div class="mx-auto flex max-w-6xl flex-col items-start gap-6 px-4 py-14 md:flex-row md:items-center md:justify-between">
		<div class="flex flex-col gap-2">
			<h2 class="text-3xl font-bold tracking-tight">Mulai bikin video pertamamu.</h2>
			<p class="text-white/80">Pilih kelas, tonton pelajaran gratisnya dulu kalau mau.</p>
		</div>
		<Button size="lg" href="#kelas" class="bg-brand-yellow text-brand-ink hover:bg-brand-yellow/90">
			Lihat kelas <ArrowRightIcon />
		</Button>
	</div>
</section>

<footer class="border-t">
	<div class="text-muted-foreground mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 text-sm sm:flex-row sm:items-center sm:justify-between">
		<span class="flex items-center gap-2">
			<Logo class="size-6" />
			<span class="text-foreground font-bold tracking-tight">framix</span>
			<span>© {new Date().getFullYear()}</span>
		</span>
		<nav class="flex gap-4" aria-label="Tautan footer">
			<a href="#kelas" class="hover:text-foreground">Kelas</a>
			<a href="/login" class="hover:text-foreground">Masuk</a>
			<a href="/register" class="hover:text-foreground">Daftar</a>
		</nav>
	</div>
</footer>
