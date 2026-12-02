<script lang="ts">
	import ArrowLeftIcon from '@lucide/svelte/icons/arrow-left';
	import ExternalLinkIcon from '@lucide/svelte/icons/external-link';
	import FileIcon from '@lucide/svelte/icons/file';
	import UploadIcon from '@lucide/svelte/icons/upload';
	import { toast } from 'svelte-sonner';
	import { page } from '$app/state';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import * as Empty from '$lib/components/ui/empty/index.js';
	import * as Field from '$lib/components/ui/field/index.js';
	import { Input } from '$lib/components/ui/input/index.js';
	import { Progress } from '$lib/components/ui/progress/index.js';
	import { Skeleton } from '$lib/components/ui/skeleton/index.js';
	import { Spinner } from '$lib/components/ui/spinner/index.js';
	import { Textarea } from '$lib/components/ui/textarea/index.js';
	import ErrorAlert from '$lib/components/error-alert.svelte';
	import PageHeader from '$lib/components/page-header.svelte';
	import ConfirmDelete from '$lib/components/admin/confirm-delete.svelte';
	import MoveButtons from '$lib/components/admin/move-buttons.svelte';
	import { uploadMedia } from '$lib/admin/media.js';
	import { reorder } from '$lib/admin/reorder.js';
	import { api } from '$lib/api.js';
	import { fileSize, rupiah } from '$lib/format.js';
	import { markdown } from '$lib/markdown.js';
	import { KIND_LABEL } from '$lib/other-products.js';
	import type { AdminOtherProductDetail, AdminOtherProductFile } from '$lib/admin/types.js';

	/**
	 * One produk lain sold here: the long description for its product page and, for a download, the files
	 * buyers get (uploaded to R2, then attached; order = order on "Produk saya"). Basic fields (name,
	 * price, slug, cover) are edited from the list.
	 */
	const id = $derived(page.params.id!);

	let product = $state<AdminOtherProductDetail | null>(null);
	let error = $state<unknown>(null);
	let longDescription = $state('');
	$effect(() => {
		const pid = id;
		product = null;
		error = null;
		api<AdminOtherProductDetail>(`/admin/other-products/${pid}`).then(
			(p) => {
				product = p;
				longDescription = p.longDescription ?? '';
			},
			(err) => (error = err)
		);
	});

	// ── description ──
	let savingDesc = $state(false);
	let preview = $state(false);
	async function saveDescription() {
		if (!product) return;
		savingDesc = true;
		try {
			await api(`/admin/other-products/${product.id}`, { method: 'PATCH', body: { longDescription: longDescription.trim() || null } });
			product.longDescription = longDescription.trim() || null;
			toast.success('Deskripsi disimpan.');
		} catch (err) {
			toast.error(err instanceof Error ? err.message : 'Gagal menyimpan deskripsi.');
		} finally {
			savingDesc = false;
		}
	}

	// ── files (DOWNLOAD) ──
	let fileInput = $state<HTMLInputElement | null>(null);
	let progress = $state<number | null>(null);
	let uploadingName = $state('');
	async function upload(files: FileList) {
		if (!product) return;
		for (const file of Array.from(files)) {
			uploadingName = file.name;
			progress = 0;
			try {
				const asset = await uploadMedia(file, (p) => (progress = p));
				const title = file.name.replace(/\.[^.]+$/, '');
				const saved = await api<AdminOtherProductFile>(`/admin/other-products/${product.id}/files`, { body: { assetId: asset.id, title } });
				product.files = [...product.files, saved];
			} catch (err) {
				toast.error(`${file.name}: ${err instanceof Error ? err.message : 'gagal diunggah.'}`);
			}
		}
		progress = null;
		uploadingName = '';
		if (fileInput) fileInput.value = '';
	}

	let renaming = $state<string | null>(null);
	let renameTo = $state('');
	async function rename(f: AdminOtherProductFile) {
		const title = renameTo.trim();
		if (!product || !title || title === f.title) return void (renaming = null);
		try {
			const saved = await api<AdminOtherProductFile>(`/admin/other-products/${product.id}/files/${f.id}`, { method: 'PATCH', body: { title } });
			product.files = product.files.map((x) => (x.id === f.id ? { ...x, ...saved } : x));
			renaming = null;
		} catch (err) {
			toast.error(err instanceof Error ? err.message : 'Gagal mengganti nama.');
		}
	}

	async function removeFile(f: AdminOtherProductFile) {
		if (!product) return;
		try {
			await api(`/admin/other-products/${product.id}/files/${f.id}`, { method: 'DELETE' });
			product.files = product.files.filter((x) => x.id !== f.id);
			toast.success('File dilepas. Filenya tetap ada di Media.');
		} catch (err) {
			toast.error(err instanceof Error ? err.message : 'Gagal melepas file.');
		}
	}

	const totalSize = $derived(product?.files.reduce((t, f) => t + (f.sizeBytes ?? f.asset.sizeBytes ?? 0), 0) ?? 0);
</script>

<div class="flex flex-col gap-6">
	<div>
		<Button variant="ghost" size="sm" href="/admin/other-products" class="-ml-2"><ArrowLeftIcon /> Produk lain</Button>
	</div>

	<ErrorAlert {error} />

	{#if !product && !error}
		<Skeleton class="h-10 w-72" />
		<Skeleton class="h-64 w-full" />
	{:else if product}
		<PageHeader title={product.title} description={product.description}>
			{#snippet actions()}
				{#if product?.slug && product.isActive}
					<Button variant="outline" href="/produk/{product.slug}" target="_blank" rel="noopener"><ExternalLinkIcon /> Lihat halaman</Button>
				{/if}
			{/snippet}
		</PageHeader>
		<div class="flex flex-wrap gap-2 text-sm">
			<Badge variant="outline">{KIND_LABEL[product.kind ?? 'LINK']}</Badge>
			<Badge variant={product.isActive ? 'default' : 'secondary'}>{product.isActive ? 'Tampil' : 'Disembunyikan'}</Badge>
			<Badge variant="outline">{product.startsFrom ? 'mulai ' : ''}{rupiah(product.price)}</Badge>
			{#if product._count?.purchases}<Badge variant="outline">{product._count.purchases} pembeli</Badge>{/if}
		</div>

		<div class="grid items-start gap-6 xl:grid-cols-2">
			<Card.Root>
				<Card.Header>
					<Card.Title>Deskripsi halaman produk</Card.Title>
					<Card.Description>Markdown: judul (##), daftar (-), tebal (**…**). Tampil di /produk/{product.slug}.</Card.Description>
					<Card.Action>
						<Button size="sm" variant="ghost" onclick={() => (preview = !preview)}>{preview ? 'Ubah' : 'Pratinjau'}</Button>
					</Card.Action>
				</Card.Header>
				<Card.Content>
					{#if preview}
						<div class="prose prose-sm prose-neutral dark:prose-invert max-w-none">
							{#if longDescription.trim()}{@html markdown(longDescription)}{:else}<p class="text-muted-foreground">Belum ada deskripsi.</p>{/if}
						</div>
					{:else}
						<Textarea bind:value={longDescription} rows={14} maxlength={20000} aria-label="Deskripsi halaman produk" placeholder={'## Yang kamu dapat\n- 1.824 SFX transisi, whoosh, glitch\n- 32 musik latar bebas royalti'} />
					{/if}
				</Card.Content>
				<Card.Footer>
					<Button onclick={saveDescription} disabled={savingDesc || longDescription === (product.longDescription ?? '')}>
						{#if savingDesc}<Spinner />{/if} Simpan deskripsi
					</Button>
				</Card.Footer>
			</Card.Root>

			{#if product.kind === 'DOWNLOAD'}
				<Card.Root>
					<Card.Header>
						<Card.Title>File unduhan</Card.Title>
						<Card.Description>
							Pembeli mengunduhnya di "Produk saya" (tautan berlaku 10 menit). {product.files.length} file{totalSize ? ` · ${fileSize(totalSize)}` : ''}
						</Card.Description>
						<Card.Action>
							<Button size="sm" variant="outline" disabled={progress !== null} onclick={() => fileInput?.click()}>
								{#if progress !== null}<Spinner />{:else}<UploadIcon />{/if} Unggah
							</Button>
							<input bind:this={fileInput} type="file" multiple class="hidden" onchange={(e) => e.currentTarget.files?.length && upload(e.currentTarget.files)} />
						</Card.Action>
					</Card.Header>
					<Card.Content class="flex flex-col gap-3">
						{#if progress !== null}
							<div class="flex flex-col gap-1.5">
								<p class="text-muted-foreground truncate text-xs">Mengunggah {uploadingName}…</p>
								<Progress value={progress * 100} aria-label="Progres unggah" />
							</div>
						{/if}
						{#if !product.files.length}
							<Empty.Root class="border border-dashed">
								<Empty.Header>
									<Empty.Media variant="icon"><FileIcon /></Empty.Media>
									<Empty.Title>Belum ada file</Empty.Title>
									<Empty.Description>Unggah ZIP, PDF, atau file lain yang didapat pembeli.</Empty.Description>
								</Empty.Header>
							</Empty.Root>
						{:else}
							<ul class="divide-border flex flex-col divide-y rounded-lg border">
								{#each product.files as f, i (f.id)}
									<li class="flex items-center gap-2 px-2 py-2">
										<MoveButtons
											index={i}
											count={product.files.length}
											label={f.title}
											onmove={(by) => reorder(product!.files, i, by, `/admin/other-products/${product!.id}/files/order`, (l) => (product!.files = l))}
										/>
										<div class="min-w-0 flex-1">
											{#if renaming === f.id}
												<form class="flex gap-2" onsubmit={(e) => (e.preventDefault(), rename(f))}>
													<Input bind:value={renameTo} maxlength={200} class="h-8" aria-label="Nama file" />
													<Button type="submit" size="sm">Simpan</Button>
												</form>
											{:else}
												<p class="truncate text-sm font-medium">{f.title}</p>
												<p class="text-muted-foreground truncate text-xs">
													{f.asset.filename ?? '-'}{#if f.sizeBytes ?? f.asset.sizeBytes}&nbsp;· {fileSize(f.sizeBytes ?? f.asset.sizeBytes)}{/if}
												</p>
											{/if}
										</div>
										{#if renaming !== f.id}
											<Button size="sm" variant="ghost" onclick={() => ((renaming = f.id), (renameTo = f.title))}>Ganti nama</Button>
										{/if}
										<ConfirmDelete
											icon
											title="Lepas {f.title}"
											description="Pembeli tidak bisa mengunduhnya lagi. Filenya tetap tersimpan di Media."
											ondelete={() => removeFile(f)}
										/>
									</li>
								{/each}
							</ul>
						{/if}
					</Card.Content>
				</Card.Root>
			{:else if product.kind === 'SERVICE'}
				<Card.Root>
					<Card.Header>
						<Card.Title>Pesanan jasa</Card.Title>
						<Card.Description>Pembeli mengisi brief saat checkout. Pesanan yang sudah dibayar dikerjakan dari halaman Pesanan jasa.</Card.Description>
					</Card.Header>
					<Card.Footer><Button variant="outline" href="/admin/service-orders">Buka Pesanan jasa</Button></Card.Footer>
				</Card.Root>
			{/if}
		</div>
	{/if}
</div>
