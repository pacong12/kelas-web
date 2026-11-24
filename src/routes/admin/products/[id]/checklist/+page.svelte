<script lang="ts">
	import ListChecksIcon from '@lucide/svelte/icons/list-checks';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import { toast } from 'svelte-sonner';
	import * as AlertDialog from '$lib/components/ui/alert-dialog/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import * as Dialog from '$lib/components/ui/dialog/index.js';
	import * as Empty from '$lib/components/ui/empty/index.js';
	import * as Field from '$lib/components/ui/field/index.js';
	import { Input } from '$lib/components/ui/input/index.js';
	import * as Select from '$lib/components/ui/select/index.js';
	import { Skeleton } from '$lib/components/ui/skeleton/index.js';
	import { Spinner } from '$lib/components/ui/spinner/index.js';
	import * as Table from '$lib/components/ui/table/index.js';
	import ErrorAlert from '$lib/components/error-alert.svelte';
	import { api } from '$lib/api.js';
	import { getProductState } from '$lib/admin/product-context.svelte.js';
	import MoveButtons from '$lib/components/admin/move-buttons.svelte';
	import { reorder } from '$lib/admin/reorder.js';

	type ChecklistItem = { id: string; label: string; lessonId: string | null };

	/**
	 * Practice checklist of this class: items for the whole class, or tied to a lesson (they then also
	 * show on that lesson's page). Arrows reorder (saved right away).
	 */
	const ps = getProductState();
	ps.loadLessons();

	let items = $state<ChecklistItem[] | null>(null);
	let error = $state<unknown>(null);
	api<ChecklistItem[]>(`/admin/products/${ps.id}/checklist`).then(
		(i) => (items = i),
		(err) => (error = err)
	);

	const NONE = 'none';
	const lessonTitle = (id: string | null) => (id ? (ps.lessons?.find((l) => l.id === id)?.title ?? '—') : 'Seluruh kelas');

	let formOpen = $state(false);
	let editing = $state<ChecklistItem | null>(null);
	let label = $state('');
	let lessonId = $state(NONE);
	let submitted = $state(false);
	let saving = $state(false);
	let formError = $state<unknown>(null);
	const labelInvalid = $derived(submitted && !label.trim() ? 'Wajib diisi.' : null);

	function open(item: ChecklistItem | null) {
		editing = item;
		label = item?.label ?? '';
		lessonId = item?.lessonId ?? NONE;
		submitted = false;
		formError = null;
		formOpen = true;
	}

	async function save(e: SubmitEvent) {
		e.preventDefault();
		submitted = true;
		if (labelInvalid) return;
		saving = true;
		formError = null;
		const body = { label: label.trim(), ...(lessonId !== NONE ? { lessonId } : editing?.lessonId ? { lessonId: null } : {}) };
		try {
			const saved = editing
				? await api<ChecklistItem>(`/admin/checklist/${editing.id}`, { method: 'PATCH', body })
				: await api<ChecklistItem>(`/admin/products/${ps.id}/checklist`, { body });
			const row = { id: saved.id, label: saved.label, lessonId: saved.lessonId ?? null };
			items = editing ? items!.map((x) => (x.id === row.id ? row : x)) : [...(items ?? []), row];
			formOpen = false;
			toast.success('Checklist disimpan.');
		} catch (err) {
			formError = err;
		} finally {
			saving = false;
		}
	}

	async function remove(item: ChecklistItem) {
		try {
			await api(`/admin/checklist/${item.id}`, { method: 'DELETE' });
			items = items!.filter((x) => x.id !== item.id);
			toast.success('Item dihapus.');
		} catch (err) {
			toast.error(err instanceof Error ? err.message : 'Gagal menghapus item.');
		}
	}
</script>

<div class="flex flex-wrap items-center justify-between gap-3">
	<p class="text-muted-foreground text-sm">Item yang terhubung ke pelajaran juga tampil di halaman pelajaran itu.</p>
	<Button onclick={() => open(null)}><PlusIcon /> Item</Button>
</div>

{#if error}
	<ErrorAlert {error} />
{:else if !items}
	<Skeleton class="h-48 w-full" />
{:else if items.length === 0}
	<Empty.Root class="border border-dashed">
		<Empty.Header>
			<Empty.Media variant="icon"><ListChecksIcon /></Empty.Media>
			<Empty.Title>Belum ada checklist</Empty.Title>
		</Empty.Header>
	</Empty.Root>
{:else}
	<Card.Root class="py-0">
		<Table.Root>
			<Table.Header>
				<Table.Row>
					<Table.Head class="w-20">Urutan</Table.Head>
					<Table.Head>Item</Table.Head>
					<Table.Head>Pelajaran</Table.Head>
					<Table.Head></Table.Head>
				</Table.Row>
			</Table.Header>
			<Table.Body>
				{#each items as item, i (item.id)}
					<Table.Row>
						<Table.Cell>
							<MoveButtons
								index={i}
								count={items.length}
								label={item.label}
								onmove={(by) => reorder(items!, i, by, `/admin/products/${ps.id}/checklist/order`, (l) => (items = l))}
							/>
						</Table.Cell>
						<Table.Cell class="font-medium whitespace-normal">{item.label}</Table.Cell>
						<Table.Cell class="text-muted-foreground">{lessonTitle(item.lessonId)}</Table.Cell>
						<Table.Cell class="text-right">
							<div class="flex justify-end gap-1">
								<Button size="sm" variant="ghost" onclick={() => open(item)}>Ubah</Button>
								<AlertDialog.Root>
									<AlertDialog.Trigger>
										{#snippet child({ props })}<Button {...props} size="sm" variant="ghost">Hapus</Button>{/snippet}
									</AlertDialog.Trigger>
									<AlertDialog.Content>
										<AlertDialog.Header>
											<AlertDialog.Title>Hapus item ini?</AlertDialog.Title>
											<AlertDialog.Description>Centang member untuk item ini ikut terhapus.</AlertDialog.Description>
										</AlertDialog.Header>
										<AlertDialog.Footer>
											<AlertDialog.Cancel>Batal</AlertDialog.Cancel>
											<AlertDialog.Action onclick={() => remove(item)}>Hapus</AlertDialog.Action>
										</AlertDialog.Footer>
									</AlertDialog.Content>
								</AlertDialog.Root>
							</div>
						</Table.Cell>
					</Table.Row>
				{/each}
			</Table.Body>
		</Table.Root>
	</Card.Root>
{/if}

<Dialog.Root bind:open={formOpen}>
	<Dialog.Content class="sm:max-w-lg">
		<Dialog.Header><Dialog.Title>{editing ? 'Ubah item' : 'Item baru'}</Dialog.Title></Dialog.Header>
		<form id="checklist-form" novalidate onsubmit={save}>
			<Field.Group>
				<ErrorAlert error={formError} />
				<Field.Field data-invalid={!!labelInvalid || undefined}>
					<Field.Label for="cl-label">Item</Field.Label>
					<Input id="cl-label" bind:value={label} aria-invalid={!!labelInvalid || undefined} placeholder="Unggah video pertama" />
					{#if labelInvalid}<Field.Error>{labelInvalid}</Field.Error>{/if}
				</Field.Field>
				<Field.Field>
					<Field.Label for="cl-lesson">Pelajaran</Field.Label>
					<Select.Root type="single" bind:value={lessonId}>
						<Select.Trigger id="cl-lesson" class="w-full">
							<span class="truncate">{lessonId === NONE ? 'Seluruh kelas' : lessonTitle(lessonId)}</span>
						</Select.Trigger>
						<Select.Content>
							<Select.Item value={NONE} label="Seluruh kelas" />
							{#each ps.lessons ?? [] as l (l.id)}<Select.Item value={l.id} label={l.title} />{/each}
						</Select.Content>
					</Select.Root>
				</Field.Field>
			</Field.Group>
		</form>
		<Dialog.Footer>
			<Dialog.Close>{#snippet child({ props })}<Button variant="outline" {...props}>Batal</Button>{/snippet}</Dialog.Close>
			<Button type="submit" form="checklist-form" disabled={saving}>{#if saving}<Spinner />{/if} Simpan</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>
