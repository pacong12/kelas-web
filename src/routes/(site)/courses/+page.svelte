<script lang="ts">
	import LibraryIcon from '@lucide/svelte/icons/library';
	import SearchIcon from '@lucide/svelte/icons/search';
	import SearchXIcon from '@lucide/svelte/icons/search-x';
	import LayersIcon from '@lucide/svelte/icons/layers';
	import LockIcon from '@lucide/svelte/icons/lock';
	import PackageIcon from '@lucide/svelte/icons/package';
	import { replaceState } from '$app/navigation';
	import { page } from '$app/state';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Empty from '$lib/components/ui/empty/index.js';
	import { Skeleton } from '$lib/components/ui/skeleton/index.js';
	import CourseCard from '$lib/components/catalog/course-card.svelte';
	import BundleCard from '$lib/components/catalog/bundle-card.svelte';
	import OtherProducts from '$lib/components/catalog/other-products.svelte';
	import HighlightTitle from '$lib/components/highlight-title.svelte';
	import ErrorAlert from '$lib/components/error-alert.svelte';
	import { api } from '$lib/api.js';
	import { auth } from '$lib/auth.svelte.js';
	import { classPlan } from '$lib/learn.js';
	import { reveal } from '$lib/motion.js';
	import type { OtherProduct } from '$lib/other-products.js';
	import type { CatalogBundle, CatalogItem } from '$lib/types.js';

	/**
	 * The catalog: every class with its price, a search and a sort kept in the URL (?q=&urut=) so a
	 * filtered link can be shared, promo bundles, how buying works, then other products.
	 */
	const SORTS = [
		{ id: 'pilihan', label: 'Pilihan kami' },
		{ id: 'termurah', label: 'Termurah' },
		{ id: 'terlengkap', label: 'Materi terbanyak' }
	] as const;
	type SortId = (typeof SORTS)[number]['id'];

	let items = $state<CatalogItem[] | null>(null);
	let error = $state<unknown>(null);
	api<CatalogItem[]>('/catalog', { auth: false }).then(
		(r) => (items = r),
		(e) => (error = e)
	);

	let bundles = $state<CatalogBundle[]>([]);
	api<CatalogBundle[]>('/catalog/bundles', { auth: false }).then(
		(r) => (bundles = r),
		() => {} // promos are optional; the classes still show
	);

	let others = $state<OtherProduct[]>([]);
	api<OtherProduct[]>('/other-products', { auth: false }).then(
		(r) => (others = r),
		() => {}
	);

	let q = $state(page.url.searchParams.get('q') ?? '');
	let sort = $state<SortId>((SORTS.find((s) => s.id === page.url.searchParams.get('urut'))?.id ?? 'pilihan') as SortId);
	let mineOnly = $state(false);

	// Keep the filters in the URL without adding history entries
	function updateFilters(query: string, order: SortId) {
		q = query;
		sort = order;
		const url = new URL(window.location.href);
		q.trim() ? url.searchParams.set('q', q.trim()) : url.searchParams.delete('q');
		sort !== 'pilihan' ? url.searchParams.set('urut', sort) : url.searchParams.delete('urut');
		if (url.search !== window.location.search) replaceState(url, page.state);
	}

	const owns = (slug: string) => auth.user?.enrollments.some((e) => e.product.slug === slug) ?? false;

	const shown = $derived.by(() => {
		if (!items) return [];
		const needle = q.trim().toLowerCase();
		const list = items.filter(
			(c) => (!needle || `${c.title} ${c.description ?? ''}`.toLowerCase().includes(needle)) && (!mineOnly || owns(c.slug))
		);
		if (sort === 'termurah') list.sort((a, b) => (a.startingPrice ?? classPlan(a.plans)?.price ?? Infinity) - (b.startingPrice ?? classPlan(b.plans)?.price ?? Infinity));
		if (sort === 'terlengkap') list.sort((a, b) => b.lessonCount - a.lessonCount);
		return list;
	});

	const totals = $derived({
		classes: items?.length ?? 0,
		modules: items?.reduce((t, c) => t + c.moduleCount, 0) ?? 0,
		lessons: items?.reduce((t, c) => t + c.lessonCount, 0) ?? 0
	});

	const HOW = [
		{ icon: LayersIcon, title: 'Satu kelas, satu harga', body: 'Sekali beli, semua modul di kelas itu langsung terbuka. Akses selamanya.' },
		{ icon: LockIcon, title: 'Kelas lain tetap terkunci', body: 'Akunmu hanya membuka kelas yang kamu beli. Mau kelas lain? Tinggal beli kelasnya.' },
		{ icon: PackageIcon, title: 'Bundel lebih hemat', body: 'Ambil beberapa kelas sekaligus lewat promo bundel, bayar sekali dengan harga lebih murah.' }
	];
</script>

<svelte:head>
	<title>Semua kelas · framix</title>
	<meta name="description" content="Kelas ngedit video dengan AI dari framix. Sekali beli, semua modul terbuka. Ambil bundel biar lebih hemat." />
</svelte:head>

<div class="mx-auto w-full max-w-6xl px-4 pt-14 pb-24 md:pt-20">
	<!-- ── Header ── -->
	<header class="grid items-end gap-8 md:grid-cols-[1.4fr_1fr]">
		<div>
			<p class="eyebrow">Katalog</p>
			<HighlightTitle
				tag="h1"
				lines={[['Semua', 'kelas', 'framix.'], ['Pilih', 'kelasmu.']]}
				stops={[1, 4]}
				class="mt-5 text-[clamp(2.6rem,6vw,4.75rem)]"
			/>
		</div>
		<dl class="border-border grid grid-cols-3 border-y md:border-y-0 md:border-l" aria-label="Isi katalog">
			{#each [{ v: totals.classes, l: 'Kelas' }, { v: totals.modules, l: 'Modul' }, { v: totals.lessons, l: 'Video' }] as s, i (s.l)}
				<div class="flex flex-col gap-1 py-5 {i > 0 ? 'border-border border-l' : ''} pl-5">
					<dd class="display text-3xl tabular-nums">{items ? s.v : '–'}</dd>
					<dt class="text-muted-foreground text-xs">{s.l}</dt>
				</div>
			{/each}
		</dl>
	</header>

	<!-- ── Filters ── -->
	<div class="border-border mt-12 flex flex-col gap-3 border-t pt-6 sm:flex-row sm:items-center sm:justify-between">
		<label class="border-border focus-within:border-foreground/40 flex h-11 items-center gap-2 rounded-full border px-4 transition-colors sm:w-80">
			<SearchIcon class="text-muted-foreground size-4 shrink-0" />
			<span class="sr-only">Cari kelas</span>
			<input value={q} oninput={(event) => updateFilters(event.currentTarget.value, sort)} type="search" placeholder="Cari kelas…" class="placeholder:text-muted-foreground h-full w-full bg-transparent text-sm outline-none" />
		</label>
		<div class="flex flex-wrap gap-2" role="group" aria-label="Urutkan">
			{#each SORTS as s (s.id)}
				<button
					type="button"
					aria-pressed={sort === s.id}
					onclick={() => updateFilters(q, s.id)}
					class="border-border hover:border-foreground/30 aria-pressed:bg-foreground aria-pressed:text-background aria-pressed:border-foreground h-9 rounded-full border px-4 text-sm transition-colors active:scale-95"
				>
					{s.label}
				</button>
			{/each}
			{#if auth.user?.enrollments.length}
				<button
					type="button"
					aria-pressed={mineOnly}
					onclick={() => (mineOnly = !mineOnly)}
					class="border-border hover:border-foreground/30 aria-pressed:bg-primary aria-pressed:text-primary-foreground aria-pressed:border-primary h-9 rounded-full border px-4 text-sm transition-colors active:scale-95"
				>
					Punyaku
				</button>
			{/if}
		</div>
	</div>

	<!-- ── Classes ── -->
	<section class="mt-8" aria-label="Daftar kelas">
		{#if error}
			<ErrorAlert {error} />
		{:else if !items}
			<div class="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
				{#each [1, 2, 3] as i (i)}<Skeleton class="h-[28rem] rounded-2xl" />{/each}
			</div>
		{:else if items.length === 0}
			<Empty.Root class="border-border rounded-2xl border border-dashed">
				<Empty.Header>
					<Empty.Media variant="icon"><LibraryIcon /></Empty.Media>
					<Empty.Title>Belum ada kelas</Empty.Title>
					<Empty.Description>Kelas baru akan segera hadir.</Empty.Description>
				</Empty.Header>
			</Empty.Root>
		{:else if shown.length === 0}
			<Empty.Root class="border-border rounded-2xl border border-dashed">
				<Empty.Header>
					<Empty.Media variant="icon"><SearchXIcon /></Empty.Media>
					<Empty.Title>Tidak ada yang cocok</Empty.Title>
					<Empty.Description>Coba kata kunci lain.</Empty.Description>
				</Empty.Header>
				<Empty.Content>
					<Button variant="outline" onclick={() => { mineOnly = false; updateFilters('', sort); }}>Hapus filter</Button>
				</Empty.Content>
			</Empty.Root>
		{:else if shown.length === 1}
			<!-- A single class gets a wide card instead of a lonely grid cell -->
			<CourseCard item={shown[0]} wide />
		{:else}
			<div class="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
				{#each shown as item, i (item.slug)}<CourseCard {item} index={i} />{/each}
			</div>
		{/if}
	</section>

	<!-- ── Promo bundles ── -->
	{#if bundles.length}
		<section id="bundel" class="mt-24 scroll-mt-24" aria-labelledby="bundel-judul">
			<div use:reveal>
				<p class="eyebrow">Promo bundel</p>
				<h2 id="bundel-judul" class="display mt-4 text-[clamp(2rem,4.5vw,3.25rem)]">
					Ambil sekaligus,<br /><span class="dim">bayar lebih hemat.</span>
				</h2>
			</div>
			<div class="mt-10 flex flex-col gap-6">
				{#each bundles as b, i (b.slug)}<BundleCard bundle={b} index={i} />{/each}
			</div>
		</section>
	{/if}

	<!-- ── How buying works ── -->
	<section class="mt-24" aria-labelledby="cara-beli">
		<h2 id="cara-beli" class="sr-only">Cara beli kelas</h2>
		<ol class="border-border grid border-y md:grid-cols-3">
			{#each HOW as h, i (h.title)}
				<li use:reveal style="--d:{i * 90}ms" class="flex gap-4 py-8 md:px-8 {i > 0 ? 'border-border border-t md:border-t-0 md:border-l' : 'md:pl-0'}">
					<span class="text-hot font-mono text-xs">{String(i + 1).padStart(2, '0')}</span>
					<div class="flex flex-col gap-2">
						<h3 class="flex items-center gap-2 font-semibold"><h.icon class="text-dim size-4" />{h.title}</h3>
						<p class="text-muted-foreground text-sm leading-relaxed">{h.body}</p>
					</div>
				</li>
			{/each}
		</ol>
	</section>

	<!-- ── Other products ── -->
	{#if others.length}
		<section class="mt-24" aria-labelledby="produk-lain">
			<div use:reveal class="flex flex-wrap items-end justify-between gap-4">
				<div>
					<p class="eyebrow">Produk lain</p>
					<h2 id="produk-lain" class="display mt-4 text-[clamp(2rem,4.5vw,3.25rem)]">
						Pelengkap ngedit<br /><span class="dim">biar makin ngebut.</span>
					</h2>
				</div>
			</div>
			<div class="mt-10"><OtherProducts items={others} /></div>
		</section>
	{/if}
</div>
