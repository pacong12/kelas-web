<script lang="ts">
	import PlusIcon from '@lucide/svelte/icons/plus';
	import { toast } from 'svelte-sonner';
	import { goto } from '$app/navigation';
	import * as AlertDialog from '$lib/components/ui/alert-dialog/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import * as Dialog from '$lib/components/ui/dialog/index.js';
	import { Spinner } from '$lib/components/ui/spinner/index.js';
	import * as Table from '$lib/components/ui/table/index.js';
	import PlanForm from '$lib/components/admin/plan-form.svelte';
	import ProductForm from '$lib/components/admin/product-form.svelte';
	import { api, ApiError } from '$lib/api.js';
	import { rupiah } from '$lib/format.js';
	import { getProductState } from '$lib/admin/product-context.svelte.js';
	import type { AdminPlan } from '$lib/admin/types.js';

	const ps = getProductState();
	const id = $derived(ps.id);
	// The layout renders this page only once the class is loaded
	const product = $derived(ps.product!);

	let saving = $state(false);
	/** Bumped after a save so the form restarts from the saved values */
	let formVersion = $state(0);

	// ── plans ──
	let planOpen = $state(false);
	let editingPlan = $state<AdminPlan | null>(null);
	let planSaving = $state(false);
	const plans = $derived([...(product?.plans ?? [])].sort((a, b) => a.tier - b.tier || a.price - b.price));

	function openPlan(plan: AdminPlan | null) {
		editingPlan = plan;
		planOpen = true;
	}
	function planSaved(saved: AdminPlan) {
		const others = product.plans.filter((p) => p.id !== saved.id);
		product.plans = [...others, saved];
		planOpen = false;
		toast.success(editingPlan ? 'Paket disimpan.' : 'Paket ditambahkan.');
	}

	// ── delete (refused with 409 once someone bought it: unpublish instead) ──
	let deleting = $state(false);
	async function remove() {
		deleting = true;
		try {
			await api(`/admin/products/${id}`, { method: 'DELETE' });
			toast.success('Kelas dihapus.');
			goto('/admin/products');
		} catch (err) {
			toast.error(
				err instanceof ApiError && err.status === 409
					? 'Kelas ini sudah pernah dibeli, jadi tidak bisa dihapus. Matikan "Terbit" untuk menyembunyikannya.'
					: err instanceof Error
						? err.message
						: 'Gagal menghapus kelas.'
			);
		} finally {
			deleting = false;
		}
	}
</script>

<div class="grid items-start gap-6 xl:grid-cols-2">
		<Card.Root>
			<Card.Header><Card.Title>Detail kelas</Card.Title></Card.Header>
			<Card.Content>
				{#key formVersion}
					<ProductForm
						{product}
						formId="edit-product"
						bind:saving
						onsaved={(p) => {
							ps.product = p;
							formVersion++;
							toast.success('Kelas disimpan.');
						}}
					/>
				{/key}
			</Card.Content>
			<Card.Footer>
				<Button type="submit" form="edit-product" disabled={saving}>{#if saving}<Spinner />{/if} Simpan</Button>
			</Card.Footer>
		</Card.Root>

		<div class="flex flex-col gap-6">
			<Card.Root>
				<Card.Header>
					<Card.Title>Paket harga</Card.Title>
					<Card.Description>Tier menentukan materi yang terbuka. Paket tier lebih tinggi bisa dibeli sebagai upgrade.</Card.Description>
					<Card.Action><Button size="sm" variant="outline" onclick={() => openPlan(null)}><PlusIcon /> Paket</Button></Card.Action>
				</Card.Header>
				<Card.Content>
					{#if plans.length === 0}
						<p class="text-muted-foreground text-sm">Belum ada paket. Kelas tanpa paket aktif tidak bisa dibeli.</p>
					{:else}
						<Table.Root>
							<Table.Header>
								<Table.Row>
									<Table.Head>Paket</Table.Head>
									<Table.Head>Tier</Table.Head>
									<Table.Head class="text-right">Harga</Table.Head>
									<Table.Head></Table.Head>
								</Table.Row>
							</Table.Header>
							<Table.Body>
								{#each plans as plan (plan.id)}
									<Table.Row>
										<Table.Cell>
											<div class="font-medium">{plan.name}</div>
											<div class="text-muted-foreground text-xs">{plan.code}{#if !plan.isActive}&nbsp;· nonaktif{/if}</div>
										</Table.Cell>
										<Table.Cell class="tabular-nums">{plan.tier}</Table.Cell>
										<Table.Cell class="text-right tabular-nums">{rupiah(plan.price)}</Table.Cell>
										<Table.Cell class="text-right">
											<Button size="sm" variant="ghost" onclick={() => openPlan(plan)}>Ubah</Button>
										</Table.Cell>
									</Table.Row>
								{/each}
							</Table.Body>
						</Table.Root>
					{/if}
				</Card.Content>
			</Card.Root>



			<Card.Root class="ring-destructive/30">
				<Card.Header>
					<Card.Title>Hapus kelas</Card.Title>
					<Card.Description>
						Hanya untuk kelas yang belum pernah dibeli. Kelas yang sudah dibeli cukup dijadikan draf.
					</Card.Description>
				</Card.Header>
				<Card.Footer>
					<AlertDialog.Root>
						<AlertDialog.Trigger>
							{#snippet child({ props })}
								<Button {...props} variant="destructive" disabled={deleting}>{#if deleting}<Spinner />{/if} Hapus kelas</Button>
							{/snippet}
						</AlertDialog.Trigger>
						<AlertDialog.Content>
							<AlertDialog.Header>
								<AlertDialog.Title>Hapus {product.title}?</AlertDialog.Title>
								<AlertDialog.Description>Kelas, paket, dan seluruh materinya dihapus permanen.</AlertDialog.Description>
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

	<Dialog.Root bind:open={planOpen}>
		<Dialog.Content class="sm:max-w-lg">
			<Dialog.Header>
				<Dialog.Title>{editingPlan ? `Ubah paket ${editingPlan.name}` : 'Paket baru'}</Dialog.Title>
			</Dialog.Header>
			{#if planOpen}
				<PlanForm productId={product.id} plan={editingPlan} formId="plan-form" bind:saving={planSaving} onsaved={planSaved} />
			{/if}
			<Dialog.Footer>
				<Dialog.Close>{#snippet child({ props })}<Button variant="outline" {...props}>Batal</Button>{/snippet}</Dialog.Close>
				<Button type="submit" form="plan-form" disabled={planSaving}>{#if planSaving}<Spinner />{/if} Simpan</Button>
			</Dialog.Footer>
		</Dialog.Content>
	</Dialog.Root>
