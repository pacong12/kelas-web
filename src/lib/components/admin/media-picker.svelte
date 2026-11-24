<script lang="ts">
	import FileIcon from '@lucide/svelte/icons/file';
	import FilmIcon from '@lucide/svelte/icons/film';
	import ImageIcon from '@lucide/svelte/icons/image';
	import UploadIcon from '@lucide/svelte/icons/upload';
	import LinkIcon from '@lucide/svelte/icons/link';
	import { toast } from 'svelte-sonner';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Dialog from '$lib/components/ui/dialog/index.js';
	import * as Field from '$lib/components/ui/field/index.js';
	import { Input } from '$lib/components/ui/input/index.js';
	import * as Item from '$lib/components/ui/item/index.js';
	import { Progress } from '$lib/components/ui/progress/index.js';
	import { Skeleton } from '$lib/components/ui/skeleton/index.js';
	import { Spinner } from '$lib/components/ui/spinner/index.js';
	import ErrorAlert from '$lib/components/error-alert.svelte';
	import { api } from '$lib/api.js';
	import { clock, fileSize } from '$lib/format.js';
	import { youTubeId } from '$lib/youtube.js';
	import { addYouTube, kindOf, uploadMedia } from '$lib/admin/media.js';
	import type { AdminMedia } from '$lib/admin/types.js';

	type Kind = AdminMedia['kind'];

	/**
	 * Choose a media asset: a YouTube link (videos), an upload to R2, or one already in the library.
	 * `kinds` limits what can be chosen (a lesson thumbnail takes an image or a short video).
	 */
	let {
		value,
		kinds,
		onchange,
		allowYouTube = false,
		label
	}: {
		value: AdminMedia | null;
		kinds: Kind[];
		onchange: (asset: AdminMedia | null) => Promise<void> | void;
		allowYouTube?: boolean;
		label: string;
	} = $props();

	const accept = $derived(
		kinds.map((k) => (k === 'VIDEO' ? 'video/*' : k === 'IMAGE' ? 'image/*' : '*/*')).join(',')
	);

	let busy = $state(false);
	async function choose(asset: AdminMedia | null) {
		busy = true;
		try {
			await onchange(asset);
		} finally {
			busy = false;
		}
	}

	// ── YouTube ──
	let ytOpen = $state(false);
	let ytLink = $state('');
	let ytError = $state<unknown>(null);
	async function submitYouTube(e: SubmitEvent) {
		e.preventDefault();
		const id = youTubeId(ytLink);
		if (!id) {
			ytError = 'Bukan link YouTube yang valid.';
			return;
		}
		ytError = null;
		busy = true;
		try {
			const asset = await addYouTube(ytLink);
			ytOpen = false;
			ytLink = '';
			await onchange(asset);
		} catch (err) {
			ytError = err;
		} finally {
			busy = false;
		}
	}

	// ── upload (R2) ──
	let fileInput = $state<HTMLInputElement | null>(null);
	let progress = $state<number | null>(null);

	async function upload(file: File) {
		if (!kinds.includes(kindOf(file))) {
			toast.error(`Jenis file ini tidak bisa dipakai untuk ${label.toLowerCase()}.`);
			return;
		}
		busy = true;
		progress = 0;
		try {
			await onchange(await uploadMedia(file, (p) => (progress = p)));
		} catch (err) {
			toast.error(err instanceof Error ? err.message : 'Upload gagal.');
		} finally {
			busy = false;
			progress = null;
			if (fileInput) fileInput.value = '';
		}
	}

	// ── library ──
	let libraryOpen = $state(false);
	let library = $state<AdminMedia[] | null>(null);
	let libraryError = $state<unknown>(null);
	function openLibrary() {
		libraryOpen = true;
		library = null;
		api<AdminMedia[]>('/admin/media').then(
			(list) => (library = list.filter((m) => kinds.includes(m.kind))),
			(err) => (libraryError = err)
		);
	}

	const describe = (m: AdminMedia) =>
		[
			m.provider === 'YOUTUBE' ? 'YouTube' : m.provider,
			m.durationSec ? clock(m.durationSec) : null,
			m.sizeBytes ? fileSize(m.sizeBytes) : null
		]
			.filter(Boolean)
			.join(' · ');
	const nameOf = (m: AdminMedia) => m.filename ?? m.ref;
	const thumbOf = (m: AdminMedia) => (m.provider === 'YOUTUBE' ? `https://i.ytimg.com/vi/${youTubeId(m.ref) ?? m.ref}/default.jpg` : null);
</script>

{#snippet assetRow(m: AdminMedia)}
	<Item.Media variant={thumbOf(m) ? 'image' : 'icon'}>
		{#if thumbOf(m)}<img src={thumbOf(m)} alt="" />{:else if m.kind === 'VIDEO'}<FilmIcon />{:else if m.kind === 'IMAGE'}<ImageIcon />{:else}<FileIcon />{/if}
	</Item.Media>
	<Item.Content class="min-w-0">
		<Item.Title class="truncate">{nameOf(m)}</Item.Title>
		<Item.Description class="text-xs">{describe(m)}</Item.Description>
	</Item.Content>
{/snippet}

<div class="flex flex-col gap-3">
	{#if value}
		<Item.Root variant="outline" size="sm">
			{@render assetRow(value)}
			<Item.Actions>
				<Button size="sm" variant="ghost" disabled={busy} onclick={() => choose(null)}>Lepas</Button>
			</Item.Actions>
		</Item.Root>
	{:else}
		<p class="text-muted-foreground text-sm">Belum ada {label.toLowerCase()}.</p>
	{/if}

	{#if progress !== null}<Progress value={progress * 100} aria-label="Progres upload" />{/if}

	<div class="flex flex-wrap gap-2">
		{#if allowYouTube}
			<Button size="sm" variant="outline" disabled={busy} onclick={() => ((ytOpen = true), (ytError = null))}>
				<LinkIcon /> Link YouTube
			</Button>
		{/if}
		<Button size="sm" variant="outline" disabled={busy} onclick={() => fileInput?.click()}>
			{#if busy && progress !== null}<Spinner />{:else}<UploadIcon />{/if} Unggah file
		</Button>
		<Button size="sm" variant="outline" disabled={busy} onclick={openLibrary}>Pilih dari media</Button>
		<input
			bind:this={fileInput}
			type="file"
			{accept}
			class="hidden"
			onchange={(e) => e.currentTarget.files?.[0] && upload(e.currentTarget.files[0])}
		/>
	</div>
</div>

<Dialog.Root bind:open={ytOpen}>
	<Dialog.Content class="sm:max-w-md">
		<Dialog.Header>
			<Dialog.Title>Link YouTube</Dialog.Title>
			<Dialog.Description>Tempel link video (watch, youtu.be, shorts) atau ID-nya.</Dialog.Description>
		</Dialog.Header>
		<form id="yt-form" novalidate onsubmit={submitYouTube}>
			<Field.Group>
				<ErrorAlert error={ytError} />
				<Field.Field>
					<Field.Label for="yt-link">Link</Field.Label>
					<Input id="yt-link" bind:value={ytLink} placeholder="https://www.youtube.com/watch?v=…" />
				</Field.Field>
			</Field.Group>
		</form>
		<Dialog.Footer>
			<Dialog.Close>{#snippet child({ props })}<Button variant="outline" {...props}>Batal</Button>{/snippet}</Dialog.Close>
			<Button type="submit" form="yt-form" disabled={busy}>{#if busy}<Spinner />{/if} Pakai</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>

<Dialog.Root bind:open={libraryOpen}>
	<Dialog.Content class="max-h-[85svh] overflow-y-auto sm:max-w-xl">
		<Dialog.Header>
			<Dialog.Title>Pilih {label.toLowerCase()}</Dialog.Title>
			<Dialog.Description>Media yang sudah pernah diunggah atau didaftarkan.</Dialog.Description>
		</Dialog.Header>
		<ErrorAlert error={libraryError} />
		{#if !library && !libraryError}
			<Skeleton class="h-40 w-full" />
		{:else if library?.length === 0}
			<p class="text-muted-foreground text-sm">Belum ada media yang cocok.</p>
		{:else if library}
			<Item.Group class="gap-2">
				{#each library as m (m.id)}
					<Item.Root variant="outline" size="sm">
						{@render assetRow(m)}
						<Item.Actions>
							<Button
								size="sm"
								variant={value?.id === m.id ? 'secondary' : 'outline'}
								disabled={busy || value?.id === m.id}
								onclick={async () => {
									await choose(m);
									libraryOpen = false;
								}}
							>
								{value?.id === m.id ? 'Dipakai' : 'Pilih'}
							</Button>
						</Item.Actions>
					</Item.Root>
				{/each}
			</Item.Group>
		{/if}
	</Dialog.Content>
</Dialog.Root>
