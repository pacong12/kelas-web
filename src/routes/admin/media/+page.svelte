<script lang="ts">
	import FileIcon from '@lucide/svelte/icons/file';
	import FilmIcon from '@lucide/svelte/icons/film';
	import ImageIcon from '@lucide/svelte/icons/image';
	import LinkIcon from '@lucide/svelte/icons/link';
	import SearchIcon from '@lucide/svelte/icons/search';
	import UploadIcon from '@lucide/svelte/icons/upload';
	import { toast } from 'svelte-sonner';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import * as Dialog from '$lib/components/ui/dialog/index.js';
	import * as Empty from '$lib/components/ui/empty/index.js';
	import * as Field from '$lib/components/ui/field/index.js';
	import { Input } from '$lib/components/ui/input/index.js';
	import * as InputGroup from '$lib/components/ui/input-group/index.js';
	import { Progress } from '$lib/components/ui/progress/index.js';
	import { Skeleton } from '$lib/components/ui/skeleton/index.js';
	import { Spinner } from '$lib/components/ui/spinner/index.js';
	import * as Table from '$lib/components/ui/table/index.js';
	import CopyButton from '$lib/components/copy-button.svelte';
	import ErrorAlert from '$lib/components/error-alert.svelte';
	import FilterChips from '$lib/components/filter-chips.svelte';
	import PageHeader from '$lib/components/page-header.svelte';
	import ConfirmDelete from '$lib/components/admin/confirm-delete.svelte';
	import { api, ApiError } from '$lib/api.js';
	import { clock, dateTime, fileSize } from '$lib/format.js';
	import { youTubeId } from '$lib/youtube.js';
	import { addYouTube, uploadMedia } from '$lib/admin/media.js';
	import type { AdminMedia } from '$lib/admin/types.js';

	/** The 200 newest media assets: uploads on R2 and registered YouTube/Bunny videos. */
	const KINDS = [
		{ value: 'VIDEO', label: 'Video' },
		{ value: 'IMAGE', label: 'Gambar' },
		{ value: 'FILE', label: 'File' }
	];
	const PROVIDER: Record<string, string> = { R2: 'Unggahan', YOUTUBE: 'YouTube', BUNNY: 'Bunny', VIMEO: 'Vimeo' };

	let media = $state<AdminMedia[] | null>(null);
	let error = $state<unknown>(null);
	function load() {
		api<AdminMedia[]>('/admin/media').then(
			(m) => (media = m),
			(err) => (error = err)
		);
	}
	load();

	let kind = $state('');
	let query = $state('');
	const shown = $derived(
		(media ?? []).filter(
			(m) => (!kind || m.kind === kind) && (!query.trim() || nameOf(m).toLowerCase().includes(query.trim().toLowerCase()))
		)
	);
	const nameOf = (m: AdminMedia) => m.filename ?? m.ref;
	const ytThumb = (m: AdminMedia) => (m.provider === 'YOUTUBE' ? `https://i.ytimg.com/vi/${youTubeId(m.ref) ?? m.ref}/default.jpg` : null);

	// ── upload (several files at once, one after another) ──
	let fileInput = $state<HTMLInputElement | null>(null);
	let uploading = $state<{ name: string; progress: number } | null>(null);
	async function upload(files: FileList) {
		for (const file of Array.from(files)) {
			uploading = { name: file.name, progress: 0 };
			try {
				const asset = await uploadMedia(file, (p) => uploading && (uploading.progress = p));
				media = [asset, ...(media ?? [])];
				toast.success(`${file.name} diunggah.`);
			} catch (err) {
				toast.error(`${file.name}: ${err instanceof Error ? err.message : 'gagal diunggah.'}`);
			}
		}
		uploading = null;
		if (fileInput) fileInput.value = '';
	}

	// ── YouTube ──
	let ytOpen = $state(false);
	let ytLink = $state('');
	let ytDuration = $state('');
	let ytSaving = $state(false);
	let ytError = $state<unknown>(null);
	async function saveYouTube(e: SubmitEvent) {
		e.preventDefault();
		if (!youTubeId(ytLink)) {
			ytError = 'Bukan link YouTube yang valid.';
			return;
		}
		const m = /^(\d+):([0-5]\d)$/.exec(ytDuration.trim());
		ytSaving = true;
		ytError = null;
		try {
			const asset = await addYouTube(ytLink, m ? Number(m[1]) * 60 + Number(m[2]) : undefined);
			media = [asset, ...(media ?? [])];
			ytOpen = false;
			ytLink = '';
			ytDuration = '';
			toast.success('Video YouTube ditambahkan.');
		} catch (err) {
			ytError = err;
		} finally {
			ytSaving = false;
		}
	}

	// ── preview: R2 gets a signed URL (1 hour); embeds come back as provider + id ──
	let previewOf = $state<AdminMedia | null>(null);
	let previewUrl = $state<string | null>(null);
	let previewError = $state<unknown>(null);
	/** The stored object couldn't be loaded (e.g. the record exists but the file was never uploaded) */
	let previewBroken = $state(false);
	async function preview(m: AdminMedia) {
		previewOf = m;
		previewUrl = null;
		previewError = null;
		previewBroken = false;
		if (m.provider === 'YOUTUBE') return;
		try {
			previewUrl = (await api<{ url?: string }>(`/admin/media/${m.id}/url`)).url ?? null;
		} catch (err) {
			previewError = err;
		}
	}

	async function remove(m: AdminMedia) {
		try {
			await api(`/admin/media/${m.id}`, { method: 'DELETE' });
			media = media!.filter((x) => x.id !== m.id);
			toast.success('Media dihapus.');
		} catch (err) {
			toast.error(
				err instanceof ApiError && err.status === 409
					? 'Media ini masih dipakai (pelajaran, thumbnail, gaya, atau unduhan). Lepaskan dulu dari sana.'
					: err instanceof Error
						? err.message
						: 'Gagal menghapus media.'
			);
		}
	}
</script>

<PageHeader title="Media" description="Video, gambar, dan file yang dipakai di kelas. Menampilkan 200 terbaru.">
	{#snippet actions()}
		<Button variant="outline" onclick={() => ((ytOpen = true), (ytError = null))}><LinkIcon /> Link YouTube</Button>
		<Button onclick={() => fileInput?.click()} disabled={!!uploading}><UploadIcon /> Unggah</Button>
		<input bind:this={fileInput} type="file" multiple class="hidden" onchange={(e) => e.currentTarget.files?.length && upload(e.currentTarget.files)} />
	{/snippet}
</PageHeader>

{#if uploading}
	<Card.Root size="sm">
		<Card.Content class="flex flex-col gap-2 text-sm">
			<span class="flex items-center gap-2"><Spinner /> Mengunggah {uploading.name}…</span>
			<Progress value={uploading.progress * 100} aria-label="Progres upload" />
		</Card.Content>
	</Card.Root>
{/if}

<div class="flex flex-col gap-3 md:flex-row md:items-center">
	<InputGroup.Root class="md:w-72">
		<InputGroup.Input placeholder="Cari nama file" bind:value={query} aria-label="Cari media" />
		<InputGroup.Addon><SearchIcon /></InputGroup.Addon>
	</InputGroup.Root>
	<FilterChips label="Jenis media" options={KINDS} bind:value={kind} />
</div>

{#if error}
	<ErrorAlert {error} />
{:else if !media}
	<Skeleton class="h-96 w-full" />
{:else if shown.length === 0}
	<Empty.Root class="border border-dashed">
		<Empty.Header>
			<Empty.Media variant="icon"><FilmIcon /></Empty.Media>
			<Empty.Title>{media.length ? 'Tidak ada media yang cocok' : 'Belum ada media'}</Empty.Title>
		</Empty.Header>
	</Empty.Root>
{:else}
	<Card.Root class="py-0">
		<Table.Root>
			<Table.Header>
				<Table.Row>
					<Table.Head>Media</Table.Head>
					<Table.Head>Sumber</Table.Head>
					<Table.Head class="text-right">Ukuran</Table.Head>
					<Table.Head>Ditambahkan</Table.Head>
					<Table.Head></Table.Head>
				</Table.Row>
			</Table.Header>
			<Table.Body>
				{#each shown as m (m.id)}
					<Table.Row>
						<Table.Cell>
							<div class="flex items-center gap-3">
								<div class="bg-muted text-muted-foreground grid aspect-video w-16 shrink-0 place-items-center overflow-hidden rounded">
									{#if ytThumb(m)}
										<img src={ytThumb(m)} alt="" class="size-full object-cover" loading="lazy" />
									{:else if m.kind === 'VIDEO'}<FilmIcon class="size-4" />{:else if m.kind === 'IMAGE'}<ImageIcon class="size-4" />{:else}<FileIcon class="size-4" />{/if}
								</div>
								<div class="min-w-0">
									<div class="max-w-72 truncate font-medium">{nameOf(m)}</div>
									<div class="text-muted-foreground text-xs">{KINDS.find((k) => k.value === m.kind)?.label ?? m.kind}{m.mimeType ? ` · ${m.mimeType}` : ''}</div>
								</div>
							</div>
						</Table.Cell>
						<Table.Cell><Badge variant="secondary">{PROVIDER[m.provider] ?? m.provider}</Badge></Table.Cell>
						<Table.Cell class="text-right tabular-nums">
							{m.sizeBytes ? fileSize(m.sizeBytes) : ''}{#if m.durationSec}<div class="text-muted-foreground text-xs">{clock(m.durationSec)}</div>{/if}
						</Table.Cell>
						<Table.Cell class="text-muted-foreground text-xs">{dateTime(m.createdAt)}</Table.Cell>
						<Table.Cell class="text-right">
							<div class="flex justify-end gap-1">
								<Button size="sm" variant="ghost" onclick={() => preview(m)}>Lihat</Button>
								<ConfirmDelete title="Hapus {nameOf(m)}" description="Media yang masih dipakai tidak bisa dihapus." ondelete={() => remove(m)} />
							</div>
						</Table.Cell>
					</Table.Row>
				{/each}
			</Table.Body>
		</Table.Root>
	</Card.Root>
{/if}

<Dialog.Root open={!!previewOf} onOpenChange={(o) => !o && (previewOf = null)}>
	<Dialog.Content class="sm:max-w-2xl">
		{#if previewOf}
			<Dialog.Header>
				<Dialog.Title class="truncate pr-6">{nameOf(previewOf)}</Dialog.Title>
				<Dialog.Description class="flex items-center gap-2">
					ID {previewOf.id}
					<CopyButton value={previewOf.id} variant="ghost" size="xs" label="" />
				</Dialog.Description>
			</Dialog.Header>
			<ErrorAlert error={previewError} />
			{#if previewOf.provider === 'YOUTUBE'}
				<div class="aspect-video overflow-hidden rounded-lg border">
					<iframe
						title={nameOf(previewOf)}
						src="https://www.youtube-nocookie.com/embed/{youTubeId(previewOf.ref) ?? previewOf.ref}"
						class="size-full"
						allow="encrypted-media; picture-in-picture; fullscreen"
					></iframe>
				</div>
			{:else if previewBroken}
				<ErrorAlert error="File tidak ditemukan di penyimpanan. Unggah ulang lalu pasang media yang baru." />
			{:else if previewUrl && previewOf.kind === 'IMAGE'}
				<img
					src={previewUrl}
					alt={nameOf(previewOf)}
					class="max-h-[60svh] w-full rounded-lg border object-contain"
					onerror={() => (previewBroken = true)}
				/>
			{:else if previewUrl && previewOf.kind === 'VIDEO'}
				<!-- svelte-ignore a11y_media_has_caption -->
				<video src={previewUrl} controls class="max-h-[60svh] w-full rounded-lg border" onerror={() => (previewBroken = true)}></video>
			{:else if previewUrl}
				<Button href={previewUrl} target="_blank" rel="noopener noreferrer">Unduh file</Button>
			{:else if !previewError && previewOf.provider === 'R2'}
				<Skeleton class="aspect-video w-full" />
			{:else if !previewError}
				<p class="text-muted-foreground text-sm">Pratinjau tidak tersedia untuk {previewOf.provider}. Ref: {previewOf.ref}</p>
			{/if}
		{/if}
	</Dialog.Content>
</Dialog.Root>

<Dialog.Root bind:open={ytOpen}>
	<Dialog.Content class="sm:max-w-md">
		<Dialog.Header>
			<Dialog.Title>Tambah video YouTube</Dialog.Title>
			<Dialog.Description>Link watch, youtu.be, shorts, atau ID-nya.</Dialog.Description>
		</Dialog.Header>
		<form id="media-yt-form" novalidate onsubmit={saveYouTube}>
			<Field.Group>
				<ErrorAlert error={ytError} />
				<Field.Field>
					<Field.Label for="media-yt-link">Link</Field.Label>
					<Input id="media-yt-link" bind:value={ytLink} placeholder="https://www.youtube.com/watch?v=…" />
				</Field.Field>
				<Field.Field>
					<Field.Label for="media-yt-dur">Durasi</Field.Label>
					<Input id="media-yt-dur" bind:value={ytDuration} placeholder="7:30" class="w-28" />
					<Field.Description>Opsional; durasi YouTube tidak bisa dibaca otomatis.</Field.Description>
				</Field.Field>
			</Field.Group>
		</form>
		<Dialog.Footer>
			<Dialog.Close>{#snippet child({ props })}<Button variant="outline" {...props}>Batal</Button>{/snippet}</Dialog.Close>
			<Button type="submit" form="media-yt-form" disabled={ytSaving}>{#if ytSaving}<Spinner />{/if} Tambah</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>
