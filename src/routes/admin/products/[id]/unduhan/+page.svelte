<script lang="ts">
	import FolderDownIcon from '@lucide/svelte/icons/folder-down';
	import PencilIcon from '@lucide/svelte/icons/pencil';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import { toast } from 'svelte-sonner';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { tierLabel } from '$lib/admin/tiers.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import * as Dialog from '$lib/components/ui/dialog/index.js';
	import * as Empty from '$lib/components/ui/empty/index.js';
	import { Skeleton } from '$lib/components/ui/skeleton/index.js';
	import { Spinner } from '$lib/components/ui/spinner/index.js';
	import * as Table from '$lib/components/ui/table/index.js';
	import ErrorAlert from '$lib/components/error-alert.svelte';
	import ConfirmDelete from '$lib/components/admin/confirm-delete.svelte';
	import DownloadForm from '$lib/components/admin/download-form.svelte';
	import MoveButtons from '$lib/components/admin/move-buttons.svelte';
	import NameDialog from '$lib/components/admin/name-dialog.svelte';
	import { api } from '$lib/api.js';
	import { fileSize } from '$lib/format.js';
	import { getProductState } from '$lib/admin/product-context.svelte.js';
	import { reorder } from '$lib/admin/reorder.js';
	import type { AdminDownload, AdminDownloadGroup } from '$lib/admin/types.js';

	/** Downloads of this class, in groups (e.g. Aset, Bahan latihan). */
	const ps = getProductState();

	let groups = $state<AdminDownloadGroup[] | null>(null);
	let error = $state<unknown>(null);
	api<AdminDownloadGroup[]>(`/admin/products/${ps.id}/download-groups`).then(
		(g) => (groups = g),
		(err) => (error = err)
	);

	let nameOpen = $state(false);
	let renaming = $state<AdminDownloadGroup | null>(null);
	async function saveGroup(name: string) {
		if (renaming) {
			await api(`/admin/download-groups/${renaming.id}`, { method: 'PATCH', body: { name } });
			renaming.name = name;
		} else {
			const g = await api<AdminDownloadGroup>(`/admin/products/${ps.id}/download-groups`, { body: { name } });
			groups = [...(groups ?? []), { ...g, downloads: [] }];
		}
		toast.success('Grup disimpan.');
	}
	async function removeGroup(g: AdminDownloadGroup) {
		try {
			await api(`/admin/download-groups/${g.id}`, { method: 'DELETE' });
			groups = groups!.filter((x) => x.id !== g.id);
			toast.success('Grup dihapus.');
		} catch (err) {
			toast.error(err instanceof Error ? err.message : 'Gagal menghapus grup.');
		}
	}

	let formFor = $state<AdminDownloadGroup | null>(null);
	let editing = $state<AdminDownload | null>(null);
	let saving = $state(false);
	function saved(d: AdminDownload) {
		const g = formFor!;
		g.downloads = editing ? g.downloads.map((x) => (x.id === d.id ? d : x)) : [...g.downloads, d];
		formFor = null;
		toast.success('Unduhan disimpan.');
	}
	async function removeDownload(g: AdminDownloadGroup, d: AdminDownload) {
		try {
			await api(`/admin/downloads/${d.id}`, { method: 'DELETE' });
			g.downloads = g.downloads.filter((x) => x.id !== d.id);
			toast.success('Unduhan dihapus. File-nya tetap ada di Media.');
		} catch (err) {
			toast.error(err instanceof Error ? err.message : 'Gagal menghapus unduhan.');
		}
	}
</script>

<div class="flex flex-wrap items-center justify-between gap-3">
	<p class="text-muted-foreground text-sm">File diunduh member lewat tautan sementara; hanya pemilik paket yang sesuai.</p>
	<Button onclick={() => ((renaming = null), (nameOpen = true))}><PlusIcon /> Grup</Button>
</div>

{#if error}
	<ErrorAlert {error} />
{:else if !groups}
	<Skeleton class="h-48 w-full" />
{:else if groups.length === 0}
	<Empty.Root class="border border-dashed">
		<Empty.Header>
			<Empty.Media variant="icon"><FolderDownIcon /></Empty.Media>
			<Empty.Title>Belum ada unduhan</Empty.Title>
			<Empty.Description>Buat grup dulu (mis. Bahan latihan), lalu tambahkan file.</Empty.Description>
		</Empty.Header>
	</Empty.Root>
{:else}
	{#each groups as g, gi (g.id)}
		<Card.Root class="gap-4">
			<Card.Header>
				<Card.Title>{g.name} <span class="text-muted-foreground font-normal">· {g.downloads.length}</span></Card.Title>
				<Card.Action class="flex">
					<MoveButtons
						index={gi}
						count={groups.length}
						label="grup {g.name}"
						onmove={(by) => reorder(groups!, gi, by, `/admin/products/${ps.id}/download-groups/order`, (l) => (groups = l))}
					/>
					<Button variant="ghost" size="icon-sm" onclick={() => ((renaming = g), (nameOpen = true))} aria-label="Ganti nama {g.name}">
						<PencilIcon />
					</Button>
					<ConfirmDelete icon title="Hapus grup {g.name}" description="Unduhan di grup ini ikut terhapus (file-nya tetap ada di Media)." ondelete={() => removeGroup(g)} />
				</Card.Action>
			</Card.Header>
			<Card.Content class="flex flex-col gap-3">
				{#if g.downloads.length}
					<Table.Root>
						<Table.Body>
							{#each g.downloads as d, di (d.id)}
								<Table.Row>
									<Table.Cell class="w-20">
										<MoveButtons
											index={di}
											count={g.downloads.length}
											label={d.title}
											onmove={(by) => reorder(g.downloads, di, by, `/admin/download-groups/${g.id}/downloads/order`, (l) => (g.downloads = l))}
										/>
									</Table.Cell>
									<Table.Cell class="whitespace-normal">
										<div class="font-medium">{d.title}</div>
										<div class="text-muted-foreground text-xs">
											{d.asset.filename ?? 'file'}{#if d.asset.sizeBytes}&nbsp;· {fileSize(d.asset.sizeBytes)}{/if}
										</div>
									</Table.Cell>
									<Table.Cell>
										<div class="flex flex-wrap gap-1">
											{#if !d.isPublished}<Badge variant="secondary">Draf</Badge>{/if}
											{#if d.minTier > 1}<Badge variant="outline">{tierLabel(ps.product?.plans ?? [], d.minTier)}</Badge>{/if}
										</div>
									</Table.Cell>
									<Table.Cell class="text-right">
										<div class="flex justify-end gap-1">
											<Button size="sm" variant="ghost" onclick={() => ((editing = d), (formFor = g))}>Ubah</Button>
											<ConfirmDelete title="Hapus unduhan {d.title}" description="File-nya tetap ada di Media." ondelete={() => removeDownload(g, d)} />
										</div>
									</Table.Cell>
								</Table.Row>
							{/each}
						</Table.Body>
					</Table.Root>
				{:else}
					<p class="text-muted-foreground text-sm">Belum ada file.</p>
				{/if}
				<div>
					<Button variant="outline" size="sm" onclick={() => ((editing = null), (formFor = g))}><PlusIcon /> File</Button>
				</div>
			</Card.Content>
		</Card.Root>
	{/each}
{/if}

<NameDialog bind:open={nameOpen} title={renaming ? 'Ganti nama grup' : 'Grup baru'} label="Nama grup" value={renaming?.name ?? ''} onsave={saveGroup} />

<Dialog.Root open={!!formFor} onOpenChange={(o) => !o && (formFor = null)}>
	<Dialog.Content class="max-h-[90svh] overflow-y-auto sm:max-w-xl">
		<Dialog.Header>
			<Dialog.Title>{editing ? `Ubah ${editing.title}` : 'Unduhan baru'}</Dialog.Title>
			<Dialog.Description>Grup {formFor?.name}</Dialog.Description>
		</Dialog.Header>
		{#if formFor}
			<DownloadForm groupId={formFor.id} download={editing} formId="download-form" bind:saving onsaved={saved} />
		{/if}
		<Dialog.Footer>
			<Button variant="outline" onclick={() => (formFor = null)}>Batal</Button>
			<Button type="submit" form="download-form" disabled={saving}>{#if saving}<Spinner />{/if} Simpan</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>
