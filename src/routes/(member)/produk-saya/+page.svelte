<script lang="ts">
	import DownloadIcon from '@lucide/svelte/icons/download';
	import FileIcon from '@lucide/svelte/icons/file';
	import ShoppingBagIcon from '@lucide/svelte/icons/shopping-bag';
	import { toast } from 'svelte-sonner';
	import { Badge, type BadgeVariant } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import * as Empty from '$lib/components/ui/empty/index.js';
	import { Skeleton } from '$lib/components/ui/skeleton/index.js';
	import { Spinner } from '$lib/components/ui/spinner/index.js';
	import ErrorAlert from '$lib/components/error-alert.svelte';
	import PageHeader from '$lib/components/page-header.svelte';
	import { api } from '$lib/api.js';
	import { date, fileSize } from '$lib/format.js';
	import { inlineMarkdown } from '$lib/markdown.js';
	import type { MyProduct } from '$lib/types.js';

	/**
	 * Produk lain bought by this account (linked from the purchase email): downloads with their files
	 * (each download asks the API for a short-lived link), and service orders with the team's progress.
	 */
	let items = $state<MyProduct[] | null>(null);
	let error = $state<unknown>(null);
	api<MyProduct[]>('/auth/me/products').then(
		(r) => (items = r),
		(err) => (error = err)
	);

	const downloads = $derived(items?.filter((i) => i.product.kind === 'DOWNLOAD') ?? []);
	const services = $derived(items?.filter((i) => i.product.kind === 'SERVICE') ?? []);

	const STATUS: Record<'NEW' | 'IN_PROGRESS' | 'DONE', { label: string; text: string; variant: BadgeVariant }> = {
		NEW: { label: 'Diterima', text: 'Tim kami akan menghubungimu.', variant: 'secondary' },
		IN_PROGRESS: { label: 'Dikerjakan', text: 'Sedang dikerjakan tim framix.', variant: 'default' },
		DONE: { label: 'Selesai', text: 'Pesananmu sudah selesai.', variant: 'outline' }
	};

	let downloading = $state<string | null>(null);
	async function download(slug: string, file: MyProduct['files'][number]) {
		downloading = file.id;
		try {
			const { url } = await api<{ url: string; expiresAt: string; filename: string }>(
				`/auth/me/products/${encodeURIComponent(slug)}/files/${file.id}/download`
			);
			// The signed link carries Content-Disposition, so the browser saves it instead of navigating away
			const a = Object.assign(document.createElement('a'), { href: url, rel: 'noopener' });
			document.body.append(a);
			a.click();
			a.remove();
		} catch (err) {
			toast.error(err instanceof Error ? err.message : 'Gagal mengunduh.');
		} finally {
			downloading = null;
		}
	}
</script>

<div class="flex flex-col gap-6">
	<PageHeader title="Produk saya" description="Unduhan dan pesanan jasa yang kamu beli." />

	<ErrorAlert {error} />

	{#if !items && !error}
		<Skeleton class="h-40 w-full rounded-xl" />
	{:else if items && !items.length}
		<Empty.Root class="border border-dashed">
			<Empty.Header>
				<Empty.Media variant="icon"><ShoppingBagIcon /></Empty.Media>
				<Empty.Title>Belum ada produk</Empty.Title>
				<Empty.Description>Paket SFX, template, dan jasa edit yang kamu beli muncul di sini.</Empty.Description>
			</Empty.Header>
			<Empty.Content><Button href="/courses#produk-lain">Lihat produk</Button></Empty.Content>
		</Empty.Root>
	{:else if items}
		{#if downloads.length}
			<section class="flex flex-col gap-4" aria-labelledby="unduhan">
				<h2 id="unduhan" class="text-lg font-semibold">Unduhan</h2>
				{#each downloads as d (d.orderNo + d.product.slug)}
					<Card.Root>
						<Card.Header>
							<Card.Title>{d.product.title}</Card.Title>
							<Card.Description>Dibeli {date(d.purchasedAt)} · {d.files.length} file</Card.Description>
							<Card.Action><Button size="sm" variant="ghost" href="/produk/{d.product.slug}">Halaman produk</Button></Card.Action>
						</Card.Header>
						<Card.Content>
							{#if !d.files.length}
								<p class="text-muted-foreground text-sm">File sedang disiapkan. Kami kabari lewat email bila sudah tersedia.</p>
							{:else}
								<ul class="divide-border flex flex-col divide-y rounded-lg border">
									{#each d.files as f (f.id)}
										<li class="flex items-center gap-3 px-3 py-2.5">
											<FileIcon class="text-muted-foreground size-4 shrink-0" />
											<div class="min-w-0 flex-1">
												<p class="truncate text-sm font-medium">{f.title}</p>
												{#if f.sizeBytes}<p class="text-muted-foreground text-xs">{fileSize(f.sizeBytes)}</p>{/if}
											</div>
											<Button size="sm" variant="outline" disabled={downloading === f.id} onclick={() => download(d.product.slug, f)} aria-label="Unduh {f.title}">
												{#if downloading === f.id}<Spinner />{:else}<DownloadIcon />{/if} Unduh
											</Button>
										</li>
									{/each}
								</ul>
							{/if}
						</Card.Content>
					</Card.Root>
				{/each}
			</section>
		{/if}

		{#if services.length}
			<section class="flex flex-col gap-4" aria-labelledby="jasa">
				<h2 id="jasa" class="text-lg font-semibold">Pesanan jasa</h2>
				{#each services as s (s.orderNo)}
					{@const st = STATUS[s.service?.fulfillment ?? 'NEW']}
					<Card.Root>
						<Card.Header>
							<Card.Title class="flex flex-wrap items-center gap-2">
								{s.product.title}
								<Badge variant={st.variant}>{st.label}</Badge>
							</Card.Title>
							<Card.Description>Dipesan {date(s.purchasedAt)} · <span class="font-mono">{s.orderNo}</span></Card.Description>
						</Card.Header>
						<Card.Content class="flex flex-col gap-4 text-sm">
							<p>{st.text}</p>
							{#if s.service?.deliveryNote}
								<div class="bg-muted/50 rounded-lg p-3">
									<p class="text-muted-foreground mb-1 text-xs font-medium">Catatan dari tim</p>
									<p class="break-words whitespace-pre-line [&_a]:underline">{@html inlineMarkdown(s.service.deliveryNote)}</p>
								</div>
							{/if}
							{#if s.service?.brief}
								<details>
									<summary class="text-muted-foreground cursor-pointer text-xs">Brief kamu</summary>
									<p class="mt-2 whitespace-pre-line">{s.service.brief}</p>
								</details>
							{/if}
						</Card.Content>
					</Card.Root>
				{/each}
			</section>
		{/if}
	{/if}
</div>
