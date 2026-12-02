<script lang="ts">
	import BookAIcon from '@lucide/svelte/icons/book-a';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import SearchIcon from '@lucide/svelte/icons/search';
	import { toast } from 'svelte-sonner';
	import * as AlertDialog from '$lib/components/ui/alert-dialog/index.js';
	import { tierLabel } from '$lib/admin/tiers.js';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import * as Dialog from '$lib/components/ui/dialog/index.js';
	import * as Empty from '$lib/components/ui/empty/index.js';
	import * as InputGroup from '$lib/components/ui/input-group/index.js';
	import { Skeleton } from '$lib/components/ui/skeleton/index.js';
	import { Spinner } from '$lib/components/ui/spinner/index.js';
	import * as Table from '$lib/components/ui/table/index.js';
	import ErrorAlert from '$lib/components/error-alert.svelte';
	import FilterChips from '$lib/components/filter-chips.svelte';
	import GlossaryForm from '$lib/components/admin/glossary-form.svelte';
	import { api } from '$lib/api.js';
	import { getProductState } from '$lib/admin/product-context.svelte.js';
	import type { AdminGlossaryTerm } from '$lib/admin/types.js';

	/** Glossary ("Kamus editing") of this class. */
	const ps = getProductState();
	ps.loadLessons();

	let terms = $state<AdminGlossaryTerm[] | null>(null);
	let error = $state<unknown>(null);
	api<AdminGlossaryTerm[]>(`/admin/products/${ps.id}/glossary`).then(
		(t) => (terms = t),
		(err) => (error = err)
	);

	let query = $state('');
	let category = $state('');
	const categories = $derived([...new Set((terms ?? []).map((t) => t.category))]);
	const shown = $derived(
		(terms ?? []).filter(
			(t) =>
				(!category || t.category === category) &&
				(!query.trim() || `${t.term} ${t.definition}`.toLowerCase().includes(query.trim().toLowerCase()))
		)
	);

	let formOpen = $state(false);
	let editing = $state<AdminGlossaryTerm | null>(null);
	let saving = $state(false);
	function saved(t: AdminGlossaryTerm) {
		terms = editing ? terms!.map((x) => (x.id === t.id ? t : x)) : [...(terms ?? []), t];
		formOpen = false;
		toast.success('Istilah disimpan.');
	}

	async function remove(t: AdminGlossaryTerm) {
		try {
			await api(`/admin/glossary/${t.id}`, { method: 'DELETE' });
			terms = terms!.filter((x) => x.id !== t.id);
			toast.success('Istilah dihapus.');
		} catch (err) {
			toast.error(err instanceof Error ? err.message : 'Gagal menghapus istilah.');
		}
	}
</script>

<div class="flex flex-wrap items-center justify-between gap-3">
	<InputGroup.Root class="max-w-sm">
		<InputGroup.Input placeholder="Cari istilah" bind:value={query} aria-label="Cari istilah" />
		<InputGroup.Addon><SearchIcon /></InputGroup.Addon>
	</InputGroup.Root>
	<Button onclick={() => ((editing = null), (formOpen = true))}><PlusIcon /> Istilah</Button>
</div>

{#if error}
	<ErrorAlert {error} />
{:else if !terms}
	<Skeleton class="h-64 w-full" />
{:else if terms.length === 0}
	<Empty.Root class="border border-dashed">
		<Empty.Header>
			<Empty.Media variant="icon"><BookAIcon /></Empty.Media>
			<Empty.Title>Belum ada istilah</Empty.Title>
			<Empty.Description>Tab Kamus muncul untuk member setelah ada istilah yang terbit.</Empty.Description>
		</Empty.Header>
	</Empty.Root>
{:else}
	{#if categories.length > 1}
		<FilterChips label="Kategori" options={categories.map((c) => ({ value: c, label: c }))} bind:value={category} />
	{/if}
	<Card.Root class="py-0">
		<Table.Root>
			<Table.Header>
				<Table.Row>
					<Table.Head>Istilah</Table.Head>
					<Table.Head>Kategori</Table.Head>
					<Table.Head>Arti</Table.Head>
					<Table.Head>Status</Table.Head>
					<Table.Head></Table.Head>
				</Table.Row>
			</Table.Header>
			<Table.Body>
				{#each shown as t (t.id)}
					<Table.Row>
						<Table.Cell class="font-medium">{t.term}</Table.Cell>
						<Table.Cell><Badge variant="secondary">{t.category}</Badge></Table.Cell>
						<Table.Cell><div class="text-muted-foreground max-w-96 truncate">{t.definition}</div></Table.Cell>
						<Table.Cell>
							<div class="flex flex-wrap gap-1">
								{#if !t.isPublished}<Badge variant="secondary">Draf</Badge>{/if}
								{#if t.minTier > 1}<Badge variant="outline">{tierLabel(ps.product?.plans ?? [], t.minTier)}</Badge>{/if}
								{#if t.lessonIds.length}<Badge variant="outline">{t.lessonIds.length} pelajaran</Badge>{/if}
							</div>
						</Table.Cell>
						<Table.Cell class="text-right">
							<div class="flex justify-end gap-1">
								<Button size="sm" variant="ghost" onclick={() => ((editing = t), (formOpen = true))}>Ubah</Button>
								<AlertDialog.Root>
									<AlertDialog.Trigger>
										{#snippet child({ props })}<Button {...props} size="sm" variant="ghost">Hapus</Button>{/snippet}
									</AlertDialog.Trigger>
									<AlertDialog.Content>
										<AlertDialog.Header>
											<AlertDialog.Title>Hapus istilah {t.term}?</AlertDialog.Title>
											<AlertDialog.Description>Tidak bisa dibatalkan.</AlertDialog.Description>
										</AlertDialog.Header>
										<AlertDialog.Footer>
											<AlertDialog.Cancel>Batal</AlertDialog.Cancel>
											<AlertDialog.Action onclick={() => remove(t)}>Hapus</AlertDialog.Action>
										</AlertDialog.Footer>
									</AlertDialog.Content>
								</AlertDialog.Root>
							</div>
						</Table.Cell>
					</Table.Row>
				{:else}
					<Table.Row><Table.Cell colspan={5} class="text-muted-foreground text-center">Tidak ada yang cocok.</Table.Cell></Table.Row>
				{/each}
			</Table.Body>
		</Table.Root>
	</Card.Root>
{/if}

<Dialog.Root bind:open={formOpen}>
	<Dialog.Content class="max-h-[90svh] overflow-y-auto sm:max-w-xl">
		<Dialog.Header><Dialog.Title>{editing ? `Ubah ${editing.term}` : 'Istilah baru'}</Dialog.Title></Dialog.Header>
		{#if formOpen}
			<GlossaryForm
				productId={ps.id}
				term={editing}
				{categories}
				lessons={ps.lessons ?? []}
				formId="glossary-form"
				bind:saving
				onsaved={saved}
			/>
		{/if}
		<Dialog.Footer>
			<Dialog.Close>{#snippet child({ props })}<Button variant="outline" {...props}>Batal</Button>{/snippet}</Dialog.Close>
			<Button type="submit" form="glossary-form" disabled={saving}>{#if saving}<Spinner />{/if} Simpan</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>
