<script lang="ts">
	import ArrowLeftIcon from '@lucide/svelte/icons/arrow-left';
	import ArrowRightIcon from '@lucide/svelte/icons/arrow-right';
	import CheckIcon from '@lucide/svelte/icons/check';
	import FileIcon from '@lucide/svelte/icons/file';
	import SearchXIcon from '@lucide/svelte/icons/search-x';
	import { page } from '$app/state';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Empty from '$lib/components/ui/empty/index.js';
	import { Skeleton } from '$lib/components/ui/skeleton/index.js';
	import Aura from '$lib/components/aura.svelte';
	import ErrorAlert from '$lib/components/error-alert.svelte';
	import { api, ApiError } from '$lib/api.js';
	import { fileSize, rupiah } from '$lib/format.js';
	import { markdown } from '$lib/markdown.js';
	import { reveal } from '$lib/motion.js';
	import { KIND_LABEL, otherProductIcon, type OtherProductDetail } from '$lib/other-products.js';

	/**
	 * Sales page of a produk lain sold here: a download (what files you get) or a service (how it works).
	 * Buying goes to the normal checkout with ?product=slug; a service asks for a brief there.
	 */
	const slug = $derived(page.params.slug!);

	let product = $state<OtherProductDetail | null>(null);
	let error = $state<unknown>(null);
	$effect(() => {
		const s = slug;
		product = null;
		error = null;
		api<OtherProductDetail>(`/other-products/${encodeURIComponent(s)}`, { auth: false }).then(
			(p) => (product = p),
			(err) => (error = err)
		);
	});

	const notFound = $derived(error instanceof ApiError && error.status === 404);
	const Icon = $derived(otherProductIcon(product?.icon ?? 'package'));
	const buyHref = $derived(`/checkout?product=${encodeURIComponent(slug)}`);
	const save = $derived(
		product?.compareAtPrice && product.compareAtPrice > product.price ? Math.round((1 - product.price / product.compareAtPrice) * 100) : 0
	);
	const totalSize = $derived(product?.files.reduce((t, f) => t + (f.sizeBytes ?? 0), 0) ?? 0);
	const SERVICE_STEPS = [
		{ title: 'Bayar & isi brief', body: 'Ceritakan video yang mau diedit, gaya yang kamu suka, dan tautan bahan mentahnya.' },
		{ title: 'Tim kami menghubungimu', body: 'Kami cek brief-nya dan mengabari lewat email atau WhatsApp bila perlu detail tambahan.' },
		{ title: 'Terima hasilnya', body: 'Status dan tautan hasil tampil di halaman Produk saya.' }
	];
</script>

<svelte:head><title>{product?.title ?? 'Produk'} · framix</title></svelte:head>

<div class="mx-auto w-full max-w-6xl overflow-x-clip px-4 pt-8 pb-24">
	<Button variant="ghost" size="sm" href="/courses#produk-lain" class="group/back -ml-3">
		<ArrowLeftIcon class="transition-transform group-hover/back:-translate-x-1" /> Katalog
	</Button>

	{#if notFound}
		<Empty.Root class="border-border mt-10 rounded-2xl border border-dashed">
			<Empty.Header>
				<Empty.Media variant="icon"><SearchXIcon /></Empty.Media>
				<Empty.Title>Produk tidak ditemukan</Empty.Title>
				<Empty.Description>Produk ini mungkin sudah tidak dijual.</Empty.Description>
			</Empty.Header>
			<Empty.Content><Button href="/courses">Lihat katalog</Button></Empty.Content>
		</Empty.Root>
	{:else if error}
		<div class="mt-10"><ErrorAlert {error} /></div>
	{:else if !product}
		<div class="mt-10 grid gap-10 md:grid-cols-2">
			<div class="flex flex-col gap-4"><Skeleton class="h-14 w-3/4" /><Skeleton class="h-20 w-full" /><Skeleton class="h-11 w-48 rounded-full" /></div>
			<Skeleton class="aspect-video w-full rounded-2xl" />
		</div>
	{:else}
		<section class="mt-8 grid grid-cols-1 items-center gap-12 md:grid-cols-2 lg:gap-16">
			<div class="order-last flex min-w-0 flex-col gap-6 md:order-first">
				<p class="eyebrow">{product.kind === 'SERVICE' ? 'Jasa framix' : 'Produk framix'}</p>
				<h1 class="display text-[clamp(2.5rem,5.2vw,4.25rem)] leading-[0.95]">{product.title}</h1>
				<p class="text-muted-foreground max-w-lg text-lg leading-relaxed">{product.description}</p>
				<div class="flex flex-wrap items-baseline gap-x-3 gap-y-1">
					{#if product.startsFrom}<span class="text-muted-foreground text-sm">Mulai</span>{/if}
					<span class="text-4xl font-semibold tracking-tight tabular-nums">{product.price ? rupiah(product.price) : 'Gratis'}</span>
					{#if save}
						<span class="text-muted-foreground line-through">{rupiah(product.compareAtPrice)}</span>
						<span class="border-foreground/15 rounded-full border px-2.5 py-0.5 text-xs font-medium">Hemat {save}%</span>
					{/if}
				</div>
				<div class="flex flex-wrap gap-3">
					<Button size="lg" href={buyHref} class="group/cta">
						{product.kind === 'SERVICE' ? 'Pesan jasa ini' : 'Beli sekarang'}
						<ArrowRightIcon class="transition-transform group-hover/cta:translate-x-1" />
					</Button>
				</div>
				<p class="text-muted-foreground text-sm">
					{product.kind === 'SERVICE'
						? 'Isi brief saat checkout. Status pesanan tampil di Produk saya.'
						: 'Sekali bayar. File langsung bisa diunduh di Produk saya.'}
				</p>
			</div>

			<div class="relative isolate min-w-0">
				<Aura strength={0.45} />
				<div class="border-border bg-primary relative grid aspect-video place-items-center overflow-hidden rounded-2xl border">
					{#if product.coverUrl}
						<img src={product.coverUrl} alt="" class="absolute inset-0 size-full object-cover" />
					{:else}
						<span class="grid size-24 place-items-center rounded-3xl bg-white/15 text-white"><Icon class="size-10" /></span>
					{/if}
					<Badge class="absolute top-4 left-4" variant="secondary">{KIND_LABEL[product.kind ?? 'DOWNLOAD']}</Badge>
				</div>
			</div>
		</section>

		<div class="mt-20 grid items-start gap-12 md:mt-28 md:grid-cols-[1.4fr_1fr]">
			<section use:reveal class="min-w-0">
				{#if product.longDescription}
					<div class="prose prose-neutral dark:prose-invert max-w-none">{@html markdown(product.longDescription)}</div>
				{:else if product.kind === 'SERVICE'}
					<p class="text-muted-foreground">{product.description}</p>
				{/if}
			</section>

			<aside use:reveal class="flex flex-col gap-4">
				{#if product.kind === 'DOWNLOAD' && product.files.length}
					<div class="border-border rounded-2xl border p-6">
						<p class="font-semibold">Yang kamu dapat</p>
						<p class="text-muted-foreground text-sm">{product.files.length} file{totalSize ? ` · ${fileSize(totalSize)}` : ''}</p>
						<ul class="mt-4 flex flex-col gap-2.5 text-sm">
							{#each product.files as f (f.id)}
								<li class="flex items-center gap-3">
									<FileIcon class="text-muted-foreground size-4 shrink-0" />
									<span class="min-w-0 flex-1 truncate">{f.title}</span>
									{#if f.sizeBytes}<span class="text-muted-foreground shrink-0 text-xs tabular-nums">{fileSize(f.sizeBytes)}</span>{/if}
								</li>
							{/each}
						</ul>
					</div>
				{:else if product.kind === 'SERVICE'}
					<div class="border-border rounded-2xl border p-6">
						<p class="font-semibold">Cara kerjanya</p>
						<ol class="mt-4 flex flex-col gap-4">
							{#each SERVICE_STEPS as step, i (step.title)}
								<li class="flex gap-3">
									<span class="bg-primary text-primary-foreground grid size-7 shrink-0 place-items-center rounded-full text-xs font-semibold">{i + 1}</span>
									<div>
										<p class="text-sm font-medium">{step.title}</p>
										<p class="text-muted-foreground text-sm">{step.body}</p>
									</div>
								</li>
							{/each}
						</ol>
					</div>
				{/if}
				<div class="border-border flex flex-col gap-2 rounded-2xl border p-6 text-sm">
					{#each ['Bayar lewat VA, e-wallet, atau QRIS (DOKU)', 'Invoice otomatis di akunmu', product.kind === 'SERVICE' ? 'Brief bisa diperjelas setelah bayar' : 'Unduh ulang kapan saja'] as point (point)}
						<p class="flex items-center gap-2"><CheckIcon class="text-primary size-4 shrink-0" />{point}</p>
					{/each}
				</div>
			</aside>
		</div>
	{/if}
</div>
