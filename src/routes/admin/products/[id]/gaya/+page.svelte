<script lang="ts">
	import PaletteIcon from '@lucide/svelte/icons/palette';
	import PencilIcon from '@lucide/svelte/icons/pencil';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import { toast } from 'svelte-sonner';
	import { goto } from '$app/navigation';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { tierLabel } from '$lib/admin/tiers.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import * as Dialog from '$lib/components/ui/dialog/index.js';
	import * as Empty from '$lib/components/ui/empty/index.js';
	import * as Field from '$lib/components/ui/field/index.js';
	import { Input } from '$lib/components/ui/input/index.js';
	import { Skeleton } from '$lib/components/ui/skeleton/index.js';
	import { Spinner } from '$lib/components/ui/spinner/index.js';
	import { Switch } from '$lib/components/ui/switch/index.js';
	import * as Table from '$lib/components/ui/table/index.js';
	import { Textarea } from '$lib/components/ui/textarea/index.js';
	import ErrorAlert from '$lib/components/error-alert.svelte';
	import ConfirmDelete from '$lib/components/admin/confirm-delete.svelte';
	import MoveButtons from '$lib/components/admin/move-buttons.svelte';
	import NameDialog from '$lib/components/admin/name-dialog.svelte';
	import { api } from '$lib/api.js';
	import { fileSize } from '$lib/format.js';
	import { getProductState } from '$lib/admin/product-context.svelte.js';
	import { reorder } from '$lib/admin/reorder.js';
	import type { AdminStyleEntry, AdminStyleSheet } from '$lib/admin/types.js';

	/** Style library of this class: sheets ("Perpustakaan gaya"), each with styles edited on their own page. */
	const ps = getProductState();
	const base = $derived(`/admin/products/${ps.id}/gaya`);

	let sheets = $state<AdminStyleSheet[] | null>(null);
	let error = $state<unknown>(null);
	api<AdminStyleSheet[]>(`/admin/products/${ps.id}/style-sheets`).then(
		(s) => (sheets = s),
		(err) => (error = err)
	);

	// ── sheet dialog ──
	let sheetOpen = $state(false);
	let editingSheet = $state<AdminStyleSheet | null>(null);
	let sTitle = $state('');
	let sDesc = $state('');
	let sPub = $state(true);
	let sSaving = $state(false);
	let sError = $state<unknown>(null);
	let sSubmitted = $state(false);
	const sTitleInvalid = $derived(sSubmitted && !sTitle.trim() ? 'Wajib diisi.' : null);

	function openSheet(s: AdminStyleSheet | null) {
		editingSheet = s;
		sTitle = s?.title ?? '';
		sDesc = s?.description ?? '';
		sPub = s?.isPublished ?? true;
		sSubmitted = false;
		sError = null;
		sheetOpen = true;
	}
	async function saveSheet(e: SubmitEvent) {
		e.preventDefault();
		sSubmitted = true;
		if (sTitleInvalid) return;
		sSaving = true;
		sError = null;
		const body = { title: sTitle.trim(), description: sDesc.trim() || undefined, isPublished: sPub };
		try {
			if (editingSheet) {
				const s = await api<AdminStyleSheet>(`/admin/style-sheets/${editingSheet.id}`, { method: 'PATCH', body });
				Object.assign(editingSheet, { title: s.title, description: s.description, isPublished: s.isPublished });
			} else {
				const s = await api<AdminStyleSheet>(`/admin/products/${ps.id}/style-sheets`, { body });
				sheets = [...(sheets ?? []), { ...s, entries: [] }];
			}
			sheetOpen = false;
			toast.success('Lembar gaya disimpan.');
		} catch (err) {
			sError = err;
		} finally {
			sSaving = false;
		}
	}
	async function removeSheet(s: AdminStyleSheet) {
		try {
			await api(`/admin/style-sheets/${s.id}`, { method: 'DELETE' });
			sheets = sheets!.filter((x) => x.id !== s.id);
			toast.success('Lembar gaya dihapus.');
		} catch (err) {
			toast.error(err instanceof Error ? err.message : 'Gagal menghapus.');
		}
	}

	// ── styles ──
	let newFor = $state<AdminStyleSheet | null>(null);
	async function createEntry(name: string) {
		const e = await api<AdminStyleEntry>(`/admin/style-sheets/${newFor!.id}/entries`, { body: { name } });
		goto(`${base}/${e.id}`);
	}
	async function removeEntry(s: AdminStyleSheet, e: AdminStyleEntry) {
		try {
			await api(`/admin/style-entries/${e.id}`, { method: 'DELETE' });
			s.entries = s.entries.filter((x) => x.id !== e.id);
			toast.success('Gaya dihapus.');
		} catch (err) {
			toast.error(err instanceof Error ? err.message : 'Gagal menghapus gaya.');
		}
	}
</script>

<div class="flex flex-wrap items-center justify-between gap-3">
	<p class="text-muted-foreground text-sm">Setiap gaya punya contoh video, file resep (.md) untuk diunduh, dan prompt revisi.</p>
	<Button onclick={() => openSheet(null)}><PlusIcon /> Lembar gaya</Button>
</div>

{#if error}
	<ErrorAlert {error} />
{:else if !sheets}
	<Skeleton class="h-64 w-full" />
{:else if sheets.length === 0}
	<Empty.Root class="border border-dashed">
		<Empty.Header>
			<Empty.Media variant="icon"><PaletteIcon /></Empty.Media>
			<Empty.Title>Belum ada gaya</Empty.Title>
			<Empty.Description>Buat lembar gaya dulu (mis. Perpustakaan gaya), lalu tambahkan gaya-gayanya.</Empty.Description>
		</Empty.Header>
	</Empty.Root>
{:else}
	{#each sheets as s, si (s.id)}
		<Card.Root class="gap-4">
			<Card.Header>
				<Card.Title class="flex flex-wrap items-center gap-2">
					{s.title} <span class="text-muted-foreground font-normal">· {s.entries.length}</span>
					{#if !s.isPublished}<Badge variant="secondary">Draf</Badge>{/if}
				</Card.Title>
				{#if s.description}<Card.Description>{s.description}</Card.Description>{/if}
				<Card.Action class="flex">
					<MoveButtons
						index={si}
						count={sheets.length}
						label="lembar {s.title}"
						onmove={(by) => reorder(sheets!, si, by, `/admin/products/${ps.id}/style-sheets/order`, (l) => (sheets = l))}
					/>
					<Button variant="ghost" size="icon-sm" onclick={() => openSheet(s)} aria-label="Ubah {s.title}"><PencilIcon /></Button>
					<ConfirmDelete icon title="Hapus lembar {s.title}" description="Semua gaya di lembar ini ikut terhapus." ondelete={() => removeSheet(s)} />
				</Card.Action>
			</Card.Header>
			<Card.Content class="flex flex-col gap-3">
				{#if s.entries.length}
					<Table.Root>
						<Table.Body>
							{#each s.entries as e, ei (e.id)}
								<Table.Row>
									<Table.Cell class="w-20">
										<MoveButtons
											index={ei}
											count={s.entries.length}
											label={e.name}
											onmove={(by) => reorder(s.entries, ei, by, `/admin/style-sheets/${s.id}/entries/order`, (l) => (s.entries = l))}
										/>
									</Table.Cell>
									<Table.Cell class="whitespace-normal">
										<a href="{base}/{e.id}" class="font-medium hover:underline">{e.name}</a>
										{#if e.tagline}<div class="text-muted-foreground line-clamp-1 text-xs">{e.tagline}</div>{/if}
									</Table.Cell>
									<Table.Cell>
										<div class="flex flex-wrap gap-1">
											{#if e.group}<Badge variant="secondary">{e.group}</Badge>{/if}
											{#if e.hasFile}<Badge variant="outline">.md {e.fileSize ? fileSize(e.fileSize) : ''}</Badge>{:else}<Badge variant="destructive">Tanpa file</Badge>{/if}
											{#if e.videoAsset}<Badge variant="outline">Video</Badge>{/if}
											{#if e.minTier > 1}<Badge variant="outline">{tierLabel(ps.product?.plans ?? [], e.minTier)}</Badge>{/if}
										</div>
									</Table.Cell>
									<Table.Cell class="text-right">
										<div class="flex justify-end gap-1">
											<Button size="sm" variant="ghost" href="{base}/{e.id}">Ubah</Button>
											<ConfirmDelete title="Hapus gaya {e.name}" ondelete={() => removeEntry(s, e)} />
										</div>
									</Table.Cell>
								</Table.Row>
							{/each}
						</Table.Body>
					</Table.Root>
				{:else}
					<p class="text-muted-foreground text-sm">Belum ada gaya.</p>
				{/if}
				<div><Button variant="outline" size="sm" onclick={() => (newFor = s)}><PlusIcon /> Gaya</Button></div>
			</Card.Content>
		</Card.Root>
	{/each}
{/if}

<NameDialog
	bind:open={() => !!newFor, (v) => void (!v && (newFor = null))}
	title="Gaya baru"
	label="Nama gaya"
	onsave={createEntry}
/>

<Dialog.Root bind:open={sheetOpen}>
	<Dialog.Content class="sm:max-w-lg">
		<Dialog.Header><Dialog.Title>{editingSheet ? 'Ubah lembar gaya' : 'Lembar gaya baru'}</Dialog.Title></Dialog.Header>
		<form id="sheet-form" novalidate onsubmit={saveSheet}>
			<Field.Group>
				<ErrorAlert error={sError} />
				<Field.Field data-invalid={!!sTitleInvalid || undefined}>
					<Field.Label for="sheet-title">Judul</Field.Label>
					<Input id="sheet-title" bind:value={sTitle} aria-invalid={!!sTitleInvalid || undefined} placeholder="Perpustakaan gaya" />
					{#if sTitleInvalid}<Field.Error>{sTitleInvalid}</Field.Error>{/if}
				</Field.Field>
				<Field.Field>
					<Field.Label for="sheet-desc">Keterangan</Field.Label>
					<Textarea id="sheet-desc" bind:value={sDesc} rows={2} />
				</Field.Field>
				<Field.Field orientation="horizontal">
					<Field.Content><Field.Label for="sheet-pub">Terbit</Field.Label></Field.Content>
					<Switch id="sheet-pub" bind:checked={sPub} />
				</Field.Field>
			</Field.Group>
		</form>
		<Dialog.Footer>
			<Dialog.Close>{#snippet child({ props })}<Button variant="outline" {...props}>Batal</Button>{/snippet}</Dialog.Close>
			<Button type="submit" form="sheet-form" disabled={sSaving}>{#if sSaving}<Spinner />{/if} Simpan</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>
