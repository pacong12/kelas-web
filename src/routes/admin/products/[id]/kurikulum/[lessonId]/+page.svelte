<script lang="ts">
	import ArrowLeftIcon from '@lucide/svelte/icons/arrow-left';
	import ExternalLinkIcon from '@lucide/svelte/icons/external-link';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import Trash2Icon from '@lucide/svelte/icons/trash-2';
	import { toast } from 'svelte-sonner';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import * as AlertDialog from '$lib/components/ui/alert-dialog/index.js';
	import TierSelect from '$lib/components/admin/tier-select.svelte';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import * as Field from '$lib/components/ui/field/index.js';
	import { Input } from '$lib/components/ui/input/index.js';
	import * as Select from '$lib/components/ui/select/index.js';
	import { Skeleton } from '$lib/components/ui/skeleton/index.js';
	import { Spinner } from '$lib/components/ui/spinner/index.js';
	import { Switch } from '$lib/components/ui/switch/index.js';
	import { Textarea } from '$lib/components/ui/textarea/index.js';
	import ErrorAlert from '$lib/components/error-alert.svelte';
	import BlockEditor from '$lib/components/admin/block-editor.svelte';
	import MediaPicker from '$lib/components/admin/media-picker.svelte';
	import { api } from '$lib/api.js';
	import { getProductState } from '$lib/admin/product-context.svelte.js';
	import { slugError } from '$lib/admin/slug.js';
	import type { AdminBlock, AdminLesson, AdminMedia, AdminModule } from '$lib/admin/types.js';

	const ps = getProductState();
	const lessonId = $derived(page.params.lessonId!);
	const back = $derived(`/admin/products/${ps.id}/kurikulum`);

	let lesson = $state<AdminLesson | null>(null);
	let error = $state<unknown>(null);
	let thumbnail = $state<AdminMedia | null>(null);
	/** Other lessons of the class, for "unlock after" */
	let otherLessons = $state<{ id: string; title: string }[]>([]);

	// ── form fields (filled from the lesson on load) ──
	let title = $state('');
	let slug = $state('');
	let summary = $state('');
	let type = $state<'VIDEO' | 'TEXT'>('VIDEO');
	let duration = $state('');
	let minTier = $state('1');
	let isPreview = $state(false);
	let isPublished = $state(false);
	let unlockAfter = $state('');
	let blocks = $state<AdminBlock[]>([]);
	let resources = $state<{ title: string; url: string }[]>([]);

	const NONE = 'none';
	const toClock = (s: number | null) => (s ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : '');
	/** "7:30", "450" (seconds) → seconds; '' → null; invalid → NaN */
	const fromClock = (s: string) => {
		const t = s.trim();
		if (!t) return null;
		const m = /^(\d+):([0-5]\d)$/.exec(t);
		return m ? Number(m[1]) * 60 + Number(m[2]) : /^\d+$/.test(t) ? Number(t) : NaN;
	};

	function fill(l: AdminLesson) {
		lesson = l;
		title = l.title;
		slug = l.slug;
		summary = l.summary ?? '';
		type = l.type;
		duration = toClock(l.durationSec);
		minTier = String(l.minTier);
		isPreview = l.isPreview;
		isPublished = l.isPublished;
		unlockAfter = l.unlockAfterLessonId ?? NONE;
		blocks = l.blocks.map((b) => ({ type: b.type, content: { ...b.content } }));
		resources = l.resources.map((r) => ({ title: r.title, url: r.url }));
	}

	$effect(() => {
		const id = lessonId;
		lesson = null;
		error = null;
		api<AdminLesson>(`/admin/lessons/${id}`).then(
			async (l) => {
				fill(l);
				// The lesson response has no thumbnail asset: find it among the recent media
				thumbnail = l.thumbnailAssetId
					? ((await api<AdminMedia[]>('/admin/media').catch(() => [])).find((m) => m.id === l.thumbnailAssetId) ?? null)
					: null;
			},
			(err) => (error = err)
		);
		api<AdminModule[]>(`/admin/products/${ps.id}/modules`).then(
			(mods) => (otherLessons = mods.flatMap((m) => m.lessons).filter((x) => x.id !== id)),
			() => {}
		);
	});

	// ── details ──
	let submitted = $state(false);
	let saving = $state(false);
	let saveError = $state<unknown>(null);
	const titleInvalid = $derived(submitted && !title.trim() ? 'Wajib diisi.' : null);
	const slugInvalid = $derived(submitted ? slugError(slug) : null);
	const durationInvalid = $derived(submitted && Number.isNaN(fromClock(duration)) ? 'Format menit:detik, mis. 7:30.' : null);
	const tierInvalid = $derived(submitted && !(Number.isInteger(Number(minTier)) && Number(minTier) >= 1) ? 'Angka bulat mulai 1.' : null);

	async function patch(body: Record<string, unknown>) {
		fill({ ...lesson!, ...(await api<AdminLesson>(`/admin/lessons/${lessonId}`, { method: 'PATCH', body })), blocks: lesson!.blocks, resources: lesson!.resources });
	}

	async function saveDetails(e: SubmitEvent) {
		e.preventDefault();
		submitted = true;
		if (titleInvalid || slugInvalid || durationInvalid || tierInvalid) return;
		saving = true;
		saveError = null;
		try {
			const keepBlocks = blocks;
			const keepResources = resources;
			await patch({
				title: title.trim(),
				slug,
				summary: summary.trim() || undefined,
				type,
				durationSec: fromClock(duration) ?? undefined,
				minTier: Number(minTier),
				isPreview,
				isPublished,
				unlockAfterLessonId: unlockAfter === NONE ? null : unlockAfter
			});
			// Unsaved edits in the content editors stay
			blocks = keepBlocks;
			resources = keepResources;
			toast.success('Pelajaran disimpan.');
		} catch (err) {
			saveError = err;
		} finally {
			saving = false;
		}
	}

	// ── video & thumbnail (saved as soon as they're chosen) ──
	async function setVideo(asset: AdminMedia | null) {
		try {
			const keepBlocks = blocks;
			const keepResources = resources;
			await patch({
				videoAssetId: asset?.id ?? null,
				// Take the video's length when the lesson has none yet
				...(asset?.durationSec && !lesson!.durationSec ? { durationSec: asset.durationSec } : {})
			});
			lesson!.videoAsset = asset;
			blocks = keepBlocks;
			resources = keepResources;
			toast.success(asset ? 'Video dipasang.' : 'Video dilepas.');
		} catch (err) {
			toast.error(err instanceof Error ? err.message : 'Gagal menyimpan video.');
		}
	}
	async function setThumbnail(asset: AdminMedia | null) {
		try {
			await api(`/admin/lessons/${lessonId}`, { method: 'PATCH', body: { thumbnailAssetId: asset?.id ?? null } });
			thumbnail = asset;
			toast.success(asset ? 'Thumbnail dipasang.' : 'Thumbnail dihapus.');
		} catch (err) {
			toast.error(err instanceof Error ? err.message : 'Gagal menyimpan thumbnail.');
		}
	}

	// ── content & attachments (each saved as a whole list) ──
	let savingBlocks = $state(false);
	async function saveBlocks() {
		savingBlocks = true;
		try {
			await api(`/admin/lessons/${lessonId}/blocks`, { method: 'PUT', body: { blocks } });
			toast.success('Isi pelajaran disimpan.');
		} catch (err) {
			toast.error(err instanceof Error ? err.message : 'Gagal menyimpan isi.');
		} finally {
			savingBlocks = false;
		}
	}

	let savingResources = $state(false);
	const resourcesInvalid = $derived(resources.some((r) => !r.title.trim() || !/^https?:\/\/\S+$/.test(r.url.trim())));
	async function saveResources() {
		if (resourcesInvalid) {
			toast.error('Setiap lampiran perlu judul dan URL http(s).');
			return;
		}
		savingResources = true;
		try {
			await api(`/admin/lessons/${lessonId}/resources`, {
				method: 'PUT',
				body: { resources: resources.map((r) => ({ title: r.title.trim(), url: r.url.trim(), type: 'link' })) }
			});
			toast.success('Lampiran disimpan.');
		} catch (err) {
			toast.error(err instanceof Error ? err.message : 'Gagal menyimpan lampiran.');
		} finally {
			savingResources = false;
		}
	}

	let deleting = $state(false);
	async function remove() {
		deleting = true;
		try {
			await api(`/admin/lessons/${lessonId}`, { method: 'DELETE' });
			toast.success('Pelajaran dihapus.');
			goto(back);
		} catch (err) {
			toast.error(err instanceof Error ? err.message : 'Gagal menghapus pelajaran.');
		} finally {
			deleting = false;
		}
	}
</script>

<div>
	<Button variant="ghost" size="sm" href={back} class="-ml-2"><ArrowLeftIcon /> Kurikulum</Button>
</div>

{#if error}
	<ErrorAlert {error} />
{:else if !lesson}
	<Skeleton class="h-96 w-full" />
{:else}
	<div class="flex flex-wrap items-center justify-between gap-3">
		<h2 class="text-xl font-semibold tracking-tight">{lesson.title}</h2>
		<Button variant="outline" size="sm" href="/learn/{ps.product?.slug}/{lesson.id}" target="_blank" rel="noopener">
			Lihat sebagai member <ExternalLinkIcon />
		</Button>
	</div>

	<div class="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_24rem]">
		<div class="flex min-w-0 flex-col gap-6">
			<Card.Root>
				<Card.Header><Card.Title>Detail</Card.Title></Card.Header>
				<Card.Content>
					<form id="lesson-details" novalidate onsubmit={saveDetails}>
						<Field.Group>
							<ErrorAlert error={saveError} />
							<div class="grid gap-4 md:grid-cols-2">
								<Field.Field data-invalid={!!titleInvalid || undefined}>
									<Field.Label for="l-title">Judul</Field.Label>
									<Input id="l-title" bind:value={title} maxlength={200} aria-invalid={!!titleInvalid || undefined} />
									{#if titleInvalid}<Field.Error>{titleInvalid}</Field.Error>{/if}
								</Field.Field>
								<Field.Field data-invalid={!!slugInvalid || undefined}>
									<Field.Label for="l-slug">Slug</Field.Label>
									<Input id="l-slug" bind:value={slug} maxlength={80} aria-invalid={!!slugInvalid || undefined} />
									{#if slugInvalid}<Field.Error>{slugInvalid}</Field.Error>{/if}
								</Field.Field>
							</div>
							<Field.Field>
								<Field.Label for="l-summary">Ringkasan</Field.Label>
								<Textarea id="l-summary" bind:value={summary} rows={2} />
							</Field.Field>
							<div class="grid gap-4 md:grid-cols-3">
								<Field.Field>
									<Field.Label for="l-type">Jenis</Field.Label>
									<Select.Root type="single" bind:value={type}>
										<Select.Trigger id="l-type">{type === 'VIDEO' ? 'Video' : 'Bacaan'}</Select.Trigger>
										<Select.Content>
											<Select.Item value="VIDEO" label="Video" />
											<Select.Item value="TEXT" label="Bacaan" />
										</Select.Content>
									</Select.Root>
								</Field.Field>
								<Field.Field data-invalid={!!durationInvalid || undefined}>
									<Field.Label for="l-duration">Durasi</Field.Label>
									<Input id="l-duration" bind:value={duration} placeholder="7:30" aria-invalid={!!durationInvalid || undefined} />
									{#if durationInvalid}<Field.Error>{durationInvalid}</Field.Error>{:else}<Field.Description>Isi manual untuk video YouTube.</Field.Description>{/if}
								</Field.Field>
								<Field.Field data-invalid={!!tierInvalid || undefined}>
									<Field.Label for="l-tier">Bisa dibuka oleh</Field.Label>
									<TierSelect id="l-tier" bind:value={minTier} />
									{#if tierInvalid}<Field.Error>{tierInvalid}</Field.Error>{/if}
								</Field.Field>
							</div>
							<Field.Field>
								<Field.Label for="l-unlock">Terbuka setelah</Field.Label>
								<Select.Root type="single" bind:value={unlockAfter}>
									<Select.Trigger id="l-unlock" class="w-full">
										<span class="truncate">{otherLessons.find((l) => l.id === unlockAfter)?.title ?? 'Langsung terbuka'}</span>
									</Select.Trigger>
									<Select.Content>
										<Select.Item value={NONE} label="Langsung terbuka" />
										{#each otherLessons as l (l.id)}<Select.Item value={l.id} label={l.title} />{/each}
									</Select.Content>
								</Select.Root>
								<Field.Description>Member harus menyelesaikan pelajaran ini dulu.</Field.Description>
							</Field.Field>
							<Field.Field orientation="horizontal">
								<Field.Content>
									<Field.Label for="l-preview">Preview gratis</Field.Label>
									<Field.Description>Bisa ditonton siapa pun yang login, tanpa membeli.</Field.Description>
								</Field.Content>
								<Switch id="l-preview" bind:checked={isPreview} />
							</Field.Field>
							<Field.Field orientation="horizontal">
								<Field.Content>
									<Field.Label for="l-pub">Terbit</Field.Label>
									<Field.Description>Pelajaran draf tidak terlihat oleh member.</Field.Description>
								</Field.Content>
								<Switch id="l-pub" bind:checked={isPublished} />
							</Field.Field>
						</Field.Group>
					</form>
				</Card.Content>
				<Card.Footer>
					<Button type="submit" form="lesson-details" disabled={saving}>{#if saving}<Spinner />{/if} Simpan detail</Button>
				</Card.Footer>
			</Card.Root>

			<Card.Root>
				<Card.Header>
					<Card.Title>Isi pelajaran</Card.Title>
					<Card.Description>Tampil di bawah video, berurutan.</Card.Description>
				</Card.Header>
				<Card.Content><BlockEditor bind:blocks /></Card.Content>
				<Card.Footer>
					<Button onclick={saveBlocks} disabled={savingBlocks}>{#if savingBlocks}<Spinner />{/if} Simpan isi</Button>
				</Card.Footer>
			</Card.Root>

			<Card.Root>
				<Card.Header><Card.Title>Lampiran</Card.Title><Card.Description>Tautan pendukung pelajaran.</Card.Description></Card.Header>
				<Card.Content class="flex flex-col gap-3">
					{#each resources as r, i (r)}
						<div class="flex gap-2">
							<Input bind:value={r.title} placeholder="Judul" aria-label="Judul lampiran" class="max-w-56" />
							<Input bind:value={r.url} placeholder="https://…" aria-label="URL lampiran" />
							<Button variant="ghost" size="icon" onclick={() => (resources = resources.filter((_, j) => j !== i))} aria-label="Hapus lampiran">
								<Trash2Icon />
							</Button>
						</div>
					{:else}
						<p class="text-muted-foreground text-sm">Belum ada lampiran.</p>
					{/each}
					<div>
						<Button variant="outline" size="sm" onclick={() => (resources = [...resources, { title: '', url: '' }])}>
							<PlusIcon /> Lampiran
						</Button>
					</div>
				</Card.Content>
				<Card.Footer>
					<Button onclick={saveResources} disabled={savingResources}>{#if savingResources}<Spinner />{/if} Simpan lampiran</Button>
				</Card.Footer>
			</Card.Root>
		</div>

		<div class="flex flex-col gap-6">
			{#if type === 'VIDEO'}
				<Card.Root>
					<Card.Header>
						<Card.Title>Video</Card.Title>
						<Card.Description>Langsung tersimpan saat dipilih.</Card.Description>
					</Card.Header>
					<Card.Content>
						<MediaPicker value={lesson.videoAsset} kinds={['VIDEO']} allowYouTube label="Video" onchange={setVideo} />
					</Card.Content>
				</Card.Root>
			{/if}
			<Card.Root>
				<Card.Header>
					<Card.Title>Thumbnail</Card.Title>
					<Card.Description>
						Gambar (boleh GIF/WebP animasi) atau video teaser ≤ 60 detik. Tanpa thumbnail, pelajaran video YouTube memakai
						gambar dari YouTube bila diizinkan.
					</Card.Description>
				</Card.Header>
				<Card.Content>
					<MediaPicker value={thumbnail} kinds={['IMAGE', 'VIDEO']} label="Thumbnail" onchange={setThumbnail} />
				</Card.Content>
			</Card.Root>
			<Card.Root class="ring-destructive/30">
				<Card.Header>
					<Card.Title>Hapus pelajaran</Card.Title>
					<Card.Description>Progres member di pelajaran ini ikut terhapus.</Card.Description>
				</Card.Header>
				<Card.Footer>
					<AlertDialog.Root>
						<AlertDialog.Trigger>
							{#snippet child({ props })}
								<Button {...props} variant="destructive" disabled={deleting}>{#if deleting}<Spinner />{/if} Hapus pelajaran</Button>
							{/snippet}
						</AlertDialog.Trigger>
						<AlertDialog.Content>
							<AlertDialog.Header>
								<AlertDialog.Title>Hapus {lesson.title}?</AlertDialog.Title>
								<AlertDialog.Description>Tidak bisa dibatalkan.</AlertDialog.Description>
							</AlertDialog.Header>
							<AlertDialog.Footer>
								<AlertDialog.Cancel>Batal</AlertDialog.Cancel>
								<AlertDialog.Action onclick={remove}>Hapus</AlertDialog.Action>
							</AlertDialog.Footer>
						</AlertDialog.Content>
					</AlertDialog.Root>
				</Card.Footer>
			</Card.Root>
		</div>
	</div>
{/if}
