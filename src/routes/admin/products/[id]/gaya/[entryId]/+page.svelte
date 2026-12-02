<script lang="ts">
	import ArrowLeftIcon from '@lucide/svelte/icons/arrow-left';
	import UploadIcon from '@lucide/svelte/icons/upload';
	import { toast } from 'svelte-sonner';
	import { page } from '$app/state';
	import { Button } from '$lib/components/ui/button/index.js';
	import TierSelect from '$lib/components/admin/tier-select.svelte';
	import * as Card from '$lib/components/ui/card/index.js';
	import * as Field from '$lib/components/ui/field/index.js';
	import { Input } from '$lib/components/ui/input/index.js';
	import { Skeleton } from '$lib/components/ui/skeleton/index.js';
	import { Spinner } from '$lib/components/ui/spinner/index.js';
	import { Textarea } from '$lib/components/ui/textarea/index.js';
	import ErrorAlert from '$lib/components/error-alert.svelte';
	import MediaPicker from '$lib/components/admin/media-picker.svelte';
	import { api, ApiError, apiText } from '$lib/api.js';
	import { fileSize } from '$lib/format.js';
	import { getProductState } from '$lib/admin/product-context.svelte.js';
	import type { AdminMedia, AdminStyleEntry, AdminStyleSheet } from '$lib/admin/types.js';

	/** One style: what members see on its card, its example video, and the recipe file (.md) they download. */
	const ps = getProductState();
	const entryId = $derived(page.params.entryId!);
	const back = $derived(`/admin/products/${ps.id}/gaya`);

	let entry = $state<AdminStyleEntry | null>(null);
	let error = $state<unknown>(null);
	let groups = $state<string[]>([]);

	let name = $state('');
	let tagline = $state('');
	let group = $state('');
	let description = $state('');
	let suitedFor = $state('');
	let tags = $state('');
	let promptText = $state('');
	let revisionPrompt = $state('');
	let minTier = $state('1');
	let file = $state('');
	let fileLoaded = $state(false);

	function fill(e: AdminStyleEntry) {
		entry = e;
		name = e.name;
		tagline = e.tagline ?? '';
		group = e.group ?? '';
		description = e.description ?? '';
		suitedFor = e.suitedFor ?? '';
		tags = e.tags.join(', ');
		promptText = e.promptText ?? '';
		revisionPrompt = e.revisionPrompt ?? '';
		minTier = String(e.minTier);
	}

	// No single-entry endpoint: find it in the class's sheets
	$effect(() => {
		const id = entryId;
		api<AdminStyleSheet[]>(`/admin/products/${ps.id}/style-sheets`).then(
			(sheets) => {
				const e = sheets.flatMap((s) => s.entries).find((x) => x.id === id);
				groups = [...new Set(sheets.flatMap((s) => s.entries.map((x) => x.group).filter((g): g is string => !!g)))];
				if (!e) {
					error = new ApiError(404, 'Gaya tidak ditemukan.');
					return;
				}
				fill(e);
				if (e.hasFile)
					apiText(`/admin/style-entries/${id}/file`).then(
						(t) => ((file = t), (fileLoaded = true)),
						() => (fileLoaded = true)
					);
				else fileLoaded = true;
			},
			(err) => (error = err)
		);
	});

	// ── card fields ──
	let submitted = $state(false);
	let saving = $state(false);
	let saveError = $state<unknown>(null);
	const nameInvalid = $derived(submitted && !name.trim() ? 'Wajib diisi.' : null);
	const tierInvalid = $derived(submitted && !(Number.isInteger(Number(minTier)) && Number(minTier) >= 1) ? 'Angka bulat mulai 1.' : null);

	async function patch(body: Record<string, unknown>) {
		const saved = await api<AdminStyleEntry>(`/admin/style-entries/${entryId}`, { method: 'PATCH', body });
		return saved;
	}

	async function save(e: SubmitEvent) {
		e.preventDefault();
		submitted = true;
		if (nameInvalid || tierInvalid) return;
		saving = true;
		saveError = null;
		try {
			await patch({
				name: name.trim(),
				tagline: tagline.trim() || undefined,
				group: group.trim() || undefined,
				description: description.trim() || undefined,
				suitedFor: suitedFor.trim() || undefined,
				tags: [...new Set(tags.split(',').map((t) => t.trim()).filter(Boolean))],
				promptText: promptText.trim() || undefined,
				revisionPrompt: revisionPrompt.trim() || undefined,
				minTier: Number(minTier)
			});
			toast.success('Gaya disimpan.');
		} catch (err) {
			saveError = err;
		} finally {
			saving = false;
		}
	}

	// ── media (saved as soon as chosen) ──
	async function setMedia(key: 'videoAssetId' | 'previewAssetId', asset: AdminMedia | null) {
		try {
			await patch({ [key]: asset?.id ?? null });
			if (key === 'videoAssetId') entry!.videoAsset = asset;
			else entry!.previewAsset = asset;
			toast.success(asset ? 'Dipasang.' : 'Dilepas.');
		} catch (err) {
			toast.error(err instanceof Error ? err.message : 'Gagal menyimpan.');
		}
	}

	// ── recipe file ──
	let fileInput = $state<HTMLInputElement | null>(null);
	let savingFile = $state(false);
	const MAX_FILE = 200_000;
	async function pickFile(f: File) {
		if (f.size > MAX_FILE) {
			toast.error('File maksimal 200 KB.');
			return;
		}
		file = await f.text();
		toast.info(`${f.name} dimuat. Klik "Simpan file" untuk menyimpan.`);
	}
	async function saveFile() {
		if (file.length > MAX_FILE) {
			toast.error('File maksimal 200 KB.');
			return;
		}
		savingFile = true;
		try {
			await patch({ fileContent: file });
			entry!.hasFile = !!file;
			toast.success('File gaya disimpan.');
		} catch (err) {
			toast.error(err instanceof Error ? err.message : 'Gagal menyimpan file.');
		} finally {
			savingFile = false;
		}
	}
</script>

<div>
	<Button variant="ghost" size="sm" href={back} class="-ml-2"><ArrowLeftIcon /> Gaya edit</Button>
</div>

{#if error}
	<ErrorAlert {error} />
{:else if !entry}
	<Skeleton class="h-96 w-full" />
{:else}
	<h2 class="text-xl font-semibold tracking-tight">{entry.name}</h2>
	<div class="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_24rem]">
		<div class="flex min-w-0 flex-col gap-6">
			<Card.Root>
				<Card.Header><Card.Title>Kartu gaya</Card.Title><Card.Description>Yang dilihat member di Perpustakaan gaya.</Card.Description></Card.Header>
				<Card.Content>
					<form id="entry-form" novalidate onsubmit={save}>
						<Field.Group>
							<ErrorAlert error={saveError} />
							<div class="grid gap-4 md:grid-cols-2">
								<Field.Field data-invalid={!!nameInvalid || undefined}>
									<Field.Label for="e-name">Nama</Field.Label>
									<Input id="e-name" bind:value={name} maxlength={120} aria-invalid={!!nameInvalid || undefined} />
									{#if nameInvalid}<Field.Error>{nameInvalid}</Field.Error>{/if}
								</Field.Field>
								<Field.Field>
									<Field.Label for="e-group">Kelompok</Field.Label>
									<Input id="e-group" bind:value={group} maxlength={40} list="e-groups" placeholder="Terang, Berani, Gelap…" />
									<datalist id="e-groups">{#each groups as g (g)}<option value={g}></option>{/each}</datalist>
								</Field.Field>
							</div>
							<Field.Field>
								<Field.Label for="e-tagline">Tagline</Field.Label>
								<Input id="e-tagline" bind:value={tagline} maxlength={160} placeholder="Bersih, terang, terasa mahal" />
							</Field.Field>
							<Field.Field>
								<Field.Label for="e-desc">Deskripsi</Field.Label>
								<Textarea id="e-desc" bind:value={description} rows={4} maxlength={2000} />
							</Field.Field>
							<Field.Field>
								<Field.Label for="e-suited">Cocok untuk</Field.Label>
								<Input id="e-suited" bind:value={suitedFor} maxlength={500} placeholder="Edukasi, jualan produk, personal brand" />
							</Field.Field>
							<div class="grid gap-4 md:grid-cols-2">
								<Field.Field>
									<Field.Label for="e-tags">Tag</Field.Label>
									<Input id="e-tags" bind:value={tags} placeholder="Pisahkan dengan koma" />
								</Field.Field>
								<Field.Field data-invalid={!!tierInvalid || undefined}>
									<Field.Label for="e-tier">Bisa dibuka oleh</Field.Label>
									<TierSelect id="e-tier" bind:value={minTier} />
									{#if tierInvalid}<Field.Error>{tierInvalid}</Field.Error>{/if}
								</Field.Field>
							</div>
							<Field.Field>
								<Field.Label for="e-rev">Prompt revisi ("Salin prompt")</Field.Label>
								<Textarea id="e-rev" bind:value={revisionPrompt} rows={3} maxlength={2000} />
								<Field.Description>Kosongkan untuk teks otomatis: "Revisi video ini pakai gaya {name || '…'}. Baca file … sampai habis…"</Field.Description>
							</Field.Field>
							<Field.Field>
								<Field.Label for="e-prompt">Detail gaya (opsional)</Field.Label>
								<Textarea id="e-prompt" bind:value={promptText} rows={3} />
								<Field.Description>Tampil di bagian "Detail gaya" pada kartu.</Field.Description>
							</Field.Field>
						</Field.Group>
					</form>
				</Card.Content>
				<Card.Footer>
					<Button type="submit" form="entry-form" disabled={saving}>{#if saving}<Spinner />{/if} Simpan</Button>
				</Card.Footer>
			</Card.Root>

			<Card.Root>
				<Card.Header>
					<Card.Title>File resep (.md)</Card.Title>
					<Card.Description>
						Diunduh member lewat "Unduh gaya". Muat dari komputer atau ubah langsung. {file.length ? fileSize(new Blob([file]).size) : ''}
					</Card.Description>
					<Card.Action>
						<Button variant="outline" size="sm" onclick={() => fileInput?.click()}><UploadIcon /> Muat file</Button>
						<input
							bind:this={fileInput}
							type="file"
							accept=".md,text/markdown,text/plain"
							class="hidden"
							onchange={(e) => e.currentTarget.files?.[0] && pickFile(e.currentTarget.files[0])}
						/>
					</Card.Action>
				</Card.Header>
				<Card.Content>
					{#if !fileLoaded}
						<Skeleton class="h-64 w-full" />
					{:else}
						<Textarea bind:value={file} rows={16} class="max-h-[32rem] overflow-y-auto font-mono text-xs field-sizing-fixed" placeholder="# Gaya edit: …" aria-label="Isi file gaya" />
					{/if}
				</Card.Content>
				<Card.Footer>
					<Button onclick={saveFile} disabled={savingFile || !fileLoaded}>{#if savingFile}<Spinner />{/if} Simpan file</Button>
				</Card.Footer>
			</Card.Root>
		</div>

		<div class="flex flex-col gap-6">
			<Card.Root>
				<Card.Header><Card.Title>Contoh video</Card.Title><Card.Description>Langsung tersimpan saat dipilih.</Card.Description></Card.Header>
				<Card.Content>
					<MediaPicker value={entry.videoAsset} kinds={['VIDEO']} allowYouTube label="Video" onchange={(a) => setMedia('videoAssetId', a)} />
				</Card.Content>
			</Card.Root>
			<Card.Root>
				<Card.Header><Card.Title>Gambar pratinjau</Card.Title><Card.Description>Dipakai bila tidak ada video.</Card.Description></Card.Header>
				<Card.Content>
					<MediaPicker value={entry.previewAsset} kinds={['IMAGE']} label="Gambar" onchange={(a) => setMedia('previewAssetId', a)} />
				</Card.Content>
			</Card.Root>
		</div>
	</div>
{/if}
