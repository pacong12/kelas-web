<script lang="ts">
	import MessageSquareTextIcon from '@lucide/svelte/icons/message-square-text';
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
	import MoveButtons from '$lib/components/admin/move-buttons.svelte';
	import NameDialog from '$lib/components/admin/name-dialog.svelte';
	import PromptForm from '$lib/components/admin/prompt-form.svelte';
	import { api } from '$lib/api.js';
	import { getProductState } from '$lib/admin/product-context.svelte.js';
	import { reorder } from '$lib/admin/reorder.js';
	import type { AdminPrompt, AdminPromptCategory } from '$lib/admin/types.js';

	/** Prompt library of this class: categories, each with its prompts (arrows reorder, saved right away). */
	const ps = getProductState();
	ps.loadLessons();

	let categories = $state<AdminPromptCategory[] | null>(null);
	let error = $state<unknown>(null);
	api<AdminPromptCategory[]>(`/admin/products/${ps.id}/prompt-categories`).then(
		(c) => (categories = c),
		(err) => (error = err)
	);
	const lessonTitle = (id: string | null) => (id ? ps.lessons?.find((l) => l.id === id)?.title : null);

	// ── categories ──
	let nameOpen = $state(false);
	let renaming = $state<AdminPromptCategory | null>(null);
	async function saveCategory(name: string) {
		if (renaming) {
			await api(`/admin/prompt-categories/${renaming.id}`, { method: 'PATCH', body: { name } });
			renaming.name = name;
		} else {
			const c = await api<AdminPromptCategory>(`/admin/products/${ps.id}/prompt-categories`, { body: { name } });
			categories = [...(categories ?? []), { ...c, prompts: [] }];
		}
		toast.success('Kategori disimpan.');
	}
	async function removeCategory(c: AdminPromptCategory) {
		try {
			await api(`/admin/prompt-categories/${c.id}`, { method: 'DELETE' });
			categories = categories!.filter((x) => x.id !== c.id);
			toast.success('Kategori dihapus.');
		} catch (err) {
			toast.error(err instanceof Error ? err.message : 'Gagal menghapus kategori.');
		}
	}

	// ── prompts ──
	let promptFor = $state<AdminPromptCategory | null>(null);
	let editing = $state<AdminPrompt | null>(null);
	let saving = $state(false);
	function saved(p: AdminPrompt) {
		const c = promptFor!;
		c.prompts = editing ? c.prompts.map((x) => (x.id === p.id ? p : x)) : [...c.prompts, p];
		promptFor = null;
		toast.success('Prompt disimpan.');
	}
	async function removePrompt(c: AdminPromptCategory, p: AdminPrompt) {
		try {
			await api(`/admin/prompts/${p.id}`, { method: 'DELETE' });
			c.prompts = c.prompts.filter((x) => x.id !== p.id);
			toast.success('Prompt dihapus.');
		} catch (err) {
			toast.error(err instanceof Error ? err.message : 'Gagal menghapus prompt.');
		}
	}
</script>

<div class="flex flex-wrap items-center justify-between gap-3">
	<p class="text-muted-foreground text-sm">Urutan di sini sama dengan yang dilihat member.</p>
	<Button onclick={() => ((renaming = null), (nameOpen = true))}><PlusIcon /> Kategori</Button>
</div>

{#if error}
	<ErrorAlert {error} />
{:else if !categories}
	<Skeleton class="h-64 w-full" />
{:else if categories.length === 0}
	<Empty.Root class="border border-dashed">
		<Empty.Header>
			<Empty.Media variant="icon"><MessageSquareTextIcon /></Empty.Media>
			<Empty.Title>Belum ada prompt</Empty.Title>
			<Empty.Description>Buat kategori dulu (mis. Persiapan, Edit, Suara), lalu isi prompt-nya.</Empty.Description>
		</Empty.Header>
	</Empty.Root>
{:else}
	{#each categories as c, ci (c.id)}
		<Card.Root class="gap-4">
			<Card.Header>
				<Card.Title>{c.name} <span class="text-muted-foreground font-normal">· {c.prompts.length}</span></Card.Title>
				<Card.Action class="flex">
					<MoveButtons
						index={ci}
						count={categories.length}
						label="kategori {c.name}"
						onmove={(by) => reorder(categories!, ci, by, `/admin/products/${ps.id}/prompt-categories/order`, (l) => (categories = l))}
					/>
					<Button variant="ghost" size="icon-sm" onclick={() => ((renaming = c), (nameOpen = true))} aria-label="Ganti nama {c.name}">
						<PencilIcon />
					</Button>
					<ConfirmDelete icon title="Hapus kategori {c.name}" description="Semua prompt di kategori ini ikut terhapus." ondelete={() => removeCategory(c)} />
				</Card.Action>
			</Card.Header>
			<Card.Content class="flex flex-col gap-3">
				{#if c.prompts.length}
					<Table.Root>
						<Table.Body>
							{#each c.prompts as p, pi (p.id)}
								<Table.Row>
									<Table.Cell class="w-20">
										<MoveButtons
											index={pi}
											count={c.prompts.length}
											label={p.title}
											onmove={(by) => reorder(c.prompts, pi, by, `/admin/prompt-categories/${c.id}/prompts/order`, (l) => (c.prompts = l))}
										/>
									</Table.Cell>
									<Table.Cell class="whitespace-normal">
										<div class="font-medium">{p.title}</div>
										<div class="text-muted-foreground line-clamp-1 text-xs">{p.content}</div>
									</Table.Cell>
									<Table.Cell>
										<div class="flex flex-wrap gap-1">
											{#if !p.isPublished}<Badge variant="secondary">Draf</Badge>{/if}
											{#if p.minTier > 1}<Badge variant="outline">{tierLabel(ps.product?.plans ?? [], p.minTier)}</Badge>{/if}
											{#if lessonTitle(p.lessonId)}<Badge variant="outline" class="max-w-40 truncate">{lessonTitle(p.lessonId)}</Badge>{/if}
										</div>
									</Table.Cell>
									<Table.Cell class="text-right">
										<div class="flex justify-end gap-1">
											<Button size="sm" variant="ghost" onclick={() => ((editing = p), (promptFor = c))}>Ubah</Button>
											<ConfirmDelete title="Hapus prompt {p.title}" ondelete={() => removePrompt(c, p)} />
										</div>
									</Table.Cell>
								</Table.Row>
							{/each}
						</Table.Body>
					</Table.Root>
				{:else}
					<p class="text-muted-foreground text-sm">Belum ada prompt.</p>
				{/if}
				<div>
					<Button variant="outline" size="sm" onclick={() => ((editing = null), (promptFor = c))}><PlusIcon /> Prompt</Button>
				</div>
			</Card.Content>
		</Card.Root>
	{/each}
{/if}

<NameDialog
	bind:open={nameOpen}
	title={renaming ? 'Ganti nama kategori' : 'Kategori baru'}
	label="Nama kategori"
	value={renaming?.name ?? ''}
	onsave={saveCategory}
/>

<Dialog.Root open={!!promptFor} onOpenChange={(o) => !o && (promptFor = null)}>
	<Dialog.Content class="max-h-[90svh] overflow-y-auto sm:max-w-xl">
		<Dialog.Header>
			<Dialog.Title>{editing ? `Ubah ${editing.title}` : 'Prompt baru'}</Dialog.Title>
			<Dialog.Description>Kategori {promptFor?.name}</Dialog.Description>
		</Dialog.Header>
		{#if promptFor}
			<PromptForm categoryId={promptFor.id} prompt={editing} lessons={ps.lessons ?? []} formId="prompt-form" bind:saving onsaved={saved} />
		{/if}
		<Dialog.Footer>
			<Button variant="outline" onclick={() => (promptFor = null)}>Batal</Button>
			<Button type="submit" form="prompt-form" disabled={saving}>{#if saving}<Spinner />{/if} Simpan</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>
