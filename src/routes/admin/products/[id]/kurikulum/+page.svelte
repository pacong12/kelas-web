<script lang="ts">
	import ArrowDownIcon from '@lucide/svelte/icons/arrow-down';
	import ArrowUpIcon from '@lucide/svelte/icons/arrow-up';
	import ListVideoIcon from '@lucide/svelte/icons/list-video';
	import PencilIcon from '@lucide/svelte/icons/pencil';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import Trash2Icon from '@lucide/svelte/icons/trash-2';
	import { toast } from 'svelte-sonner';
	import { goto } from '$app/navigation';
	import * as AlertDialog from '$lib/components/ui/alert-dialog/index.js';
	import { tierLabel } from '$lib/admin/tiers.js';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import * as Dialog from '$lib/components/ui/dialog/index.js';
	import * as Empty from '$lib/components/ui/empty/index.js';
	import { Skeleton } from '$lib/components/ui/skeleton/index.js';
	import { Spinner } from '$lib/components/ui/spinner/index.js';
	import * as Table from '$lib/components/ui/table/index.js';
	import ErrorAlert from '$lib/components/error-alert.svelte';
	import LessonCreateForm from '$lib/components/admin/lesson-create-form.svelte';
	import ModuleForm from '$lib/components/admin/module-form.svelte';
	import { api, ApiError } from '$lib/api.js';
	import { getProductState } from '$lib/admin/product-context.svelte.js';
	import type { AdminModule } from '$lib/admin/types.js';

	/** Modules and their lessons, in member order. Arrows reorder (saved right away). */
	const ps = getProductState();
	const base = $derived(`/admin/products/${ps.id}/kurikulum`);

	let modules = $state<AdminModule[] | null>(null);
	let error = $state<unknown>(null);
	function load() {
		return api<AdminModule[]>(`/admin/products/${ps.id}/modules`).then(
			(m) => ((modules = m), (error = null)),
			(err) => (error = err)
		);
	}
	load();

	let busy = $state(false);
	async function moveModule(i: number, by: -1 | 1) {
		if (!modules) return;
		const before = modules;
		const next = [...modules];
		[next[i], next[i + by]] = [next[i + by], next[i]];
		modules = next;
		busy = true;
		try {
			await api(`/admin/products/${ps.id}/modules/order`, { method: 'PUT', body: { ids: next.map((m) => m.id) } });
		} catch (err) {
			modules = before;
			toast.error(err instanceof Error ? err.message : 'Gagal menyimpan urutan.');
		} finally {
			busy = false;
		}
	}
	async function moveLesson(mod: AdminModule, i: number, by: -1 | 1) {
		const before = mod.lessons;
		const next = [...mod.lessons];
		[next[i], next[i + by]] = [next[i + by], next[i]];
		mod.lessons = next;
		busy = true;
		try {
			await api(`/admin/modules/${mod.id}/lessons/order`, { method: 'PUT', body: { ids: next.map((l) => l.id) } });
		} catch (err) {
			mod.lessons = before;
			toast.error(err instanceof Error ? err.message : 'Gagal menyimpan urutan.');
		} finally {
			busy = false;
		}
	}

	async function removeModule(mod: AdminModule) {
		try {
			await api(`/admin/modules/${mod.id}`, { method: 'DELETE' });
			modules = modules!.filter((m) => m.id !== mod.id);
			toast.success('Modul dihapus.');
		} catch (err) {
			toast.error(
				err instanceof ApiError && err.status === 409
					? 'Modul masih berisi pelajaran. Pindahkan atau hapus pelajarannya dulu.'
					: err instanceof Error
						? err.message
						: 'Gagal menghapus modul.'
			);
		}
	}

	// ── dialogs ──
	let moduleOpen = $state(false);
	let editingModule = $state<AdminModule | null>(null);
	let moduleSaving = $state(false);
	let lessonOpenFor = $state<AdminModule | null>(null);
	let lessonSaving = $state(false);
</script>

<div class="flex flex-wrap items-center justify-between gap-3">
	<p class="text-muted-foreground text-sm">Urutan di sini sama dengan urutan yang dilihat member.</p>
	<Button onclick={() => ((editingModule = null), (moduleOpen = true))}><PlusIcon /> Modul</Button>
</div>

{#if error}
	<ErrorAlert {error} />
{:else if !modules}
	<Skeleton class="h-64 w-full" />
{:else if modules.length === 0}
	<Empty.Root class="border border-dashed">
		<Empty.Header>
			<Empty.Media variant="icon"><ListVideoIcon /></Empty.Media>
			<Empty.Title>Belum ada modul</Empty.Title>
			<Empty.Description>Buat modul dulu, lalu isi dengan pelajaran.</Empty.Description>
		</Empty.Header>
	</Empty.Root>
{:else}
	{#each modules as mod, mi (mod.id)}
		<Card.Root class="gap-4">
			<Card.Header>
				<Card.Title class="flex flex-wrap items-center gap-2">
					<span class="text-muted-foreground tabular-nums">{mi + 1}.</span>
					{mod.title}
					{#if !mod.isPublished}<Badge variant="secondary">Draf</Badge>{/if}
					{#if mod.minTier > 1}<Badge variant="outline">{tierLabel(ps.product?.plans ?? [], mod.minTier)}</Badge>{/if}
				</Card.Title>
				{#if mod.summary}<Card.Description>{mod.summary}</Card.Description>{/if}
				<Card.Action class="flex flex-wrap gap-1">
					<Button variant="ghost" size="icon-sm" disabled={mi === 0 || busy} onclick={() => moveModule(mi, -1)} aria-label="Naikkan modul {mod.title}">
						<ArrowUpIcon />
					</Button>
					<Button
						variant="ghost"
						size="icon-sm"
						disabled={mi === modules.length - 1 || busy}
						onclick={() => moveModule(mi, 1)}
						aria-label="Turunkan modul {mod.title}"
					>
						<ArrowDownIcon />
					</Button>
					<Button variant="ghost" size="icon-sm" onclick={() => ((editingModule = mod), (moduleOpen = true))} aria-label="Ubah modul {mod.title}">
						<PencilIcon />
					</Button>
					<AlertDialog.Root>
						<AlertDialog.Trigger>
							{#snippet child({ props })}
								<Button {...props} variant="ghost" size="icon-sm" aria-label="Hapus modul {mod.title}"><Trash2Icon /></Button>
							{/snippet}
						</AlertDialog.Trigger>
						<AlertDialog.Content>
							<AlertDialog.Header>
								<AlertDialog.Title>Hapus modul {mod.title}?</AlertDialog.Title>
								<AlertDialog.Description>Hanya modul tanpa pelajaran yang bisa dihapus.</AlertDialog.Description>
							</AlertDialog.Header>
							<AlertDialog.Footer>
								<AlertDialog.Cancel>Batal</AlertDialog.Cancel>
								<AlertDialog.Action onclick={() => removeModule(mod)}>Hapus</AlertDialog.Action>
							</AlertDialog.Footer>
						</AlertDialog.Content>
					</AlertDialog.Root>
				</Card.Action>
			</Card.Header>
			<Card.Content class="flex flex-col gap-3">
				{#if mod.lessons.length}
					<Table.Root>
						<Table.Body>
							{#each mod.lessons as lesson, li (lesson.id)}
								<Table.Row>
									<Table.Cell class="w-20">
										<div class="flex">
											<Button
												variant="ghost"
												size="icon-sm"
												disabled={li === 0 || busy}
												onclick={() => moveLesson(mod, li, -1)}
												aria-label="Naikkan {lesson.title}"
											>
												<ArrowUpIcon />
											</Button>
											<Button
												variant="ghost"
												size="icon-sm"
												disabled={li === mod.lessons.length - 1 || busy}
												onclick={() => moveLesson(mod, li, 1)}
												aria-label="Turunkan {lesson.title}"
											>
												<ArrowDownIcon />
											</Button>
										</div>
									</Table.Cell>
									<Table.Cell>
										<a href="{base}/{lesson.id}" class="font-medium hover:underline">{lesson.title}</a>
										<div class="text-muted-foreground text-xs">{lesson.slug}</div>
									</Table.Cell>
									<Table.Cell>
										{#if !lesson.isPublished}<Badge variant="secondary">Draf</Badge>{/if}
									</Table.Cell>
									<Table.Cell class="text-right">
										<Button variant="outline" size="sm" href="{base}/{lesson.id}">Ubah</Button>
									</Table.Cell>
								</Table.Row>
							{/each}
						</Table.Body>
					</Table.Root>
				{:else}
					<p class="text-muted-foreground text-sm">Belum ada pelajaran.</p>
				{/if}
				<div>
					<Button variant="outline" size="sm" onclick={() => (lessonOpenFor = mod)}><PlusIcon /> Pelajaran</Button>
				</div>
			</Card.Content>
		</Card.Root>
	{/each}
{/if}

<Dialog.Root bind:open={moduleOpen}>
	<Dialog.Content class="sm:max-w-lg">
		<Dialog.Header><Dialog.Title>{editingModule ? 'Ubah modul' : 'Modul baru'}</Dialog.Title></Dialog.Header>
		{#if moduleOpen}
			<ModuleForm
				productId={ps.id}
				module={editingModule}
				formId="module-form"
				bind:saving={moduleSaving}
				onsaved={(m) => {
					modules = editingModule ? modules!.map((x) => (x.id === m.id ? m : x)) : [...(modules ?? []), m];
					moduleOpen = false;
					toast.success('Modul disimpan.');
				}}
			/>
		{/if}
		<Dialog.Footer>
			<Dialog.Close>{#snippet child({ props })}<Button variant="outline" {...props}>Batal</Button>{/snippet}</Dialog.Close>
			<Button type="submit" form="module-form" disabled={moduleSaving}>{#if moduleSaving}<Spinner />{/if} Simpan</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>

<Dialog.Root open={!!lessonOpenFor} onOpenChange={(o) => !o && (lessonOpenFor = null)}>
	<Dialog.Content class="sm:max-w-lg">
		<Dialog.Header>
			<Dialog.Title>Pelajaran baru</Dialog.Title>
			<Dialog.Description>Di modul {lessonOpenFor?.title}. Disimpan sebagai draf; lengkapi video dan isinya setelah ini.</Dialog.Description>
		</Dialog.Header>
		{#if lessonOpenFor}
			<LessonCreateForm
				moduleId={lessonOpenFor.id}
				formId="lesson-form"
				bind:saving={lessonSaving}
				onsaved={(l) => {
					lessonOpenFor = null;
					goto(`${base}/${l.id}`);
				}}
			/>
		{/if}
		<Dialog.Footer>
			<Button variant="outline" onclick={() => (lessonOpenFor = null)}>Batal</Button>
			<Button type="submit" form="lesson-form" disabled={lessonSaving}>{#if lessonSaving}<Spinner />{/if} Buat & lanjut</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>
