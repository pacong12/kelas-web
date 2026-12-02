<script lang="ts">
	import { toast } from 'svelte-sonner';
	import { goto } from '$app/navigation';
	import * as AlertDialog from '$lib/components/ui/alert-dialog/index.js';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import * as Dialog from '$lib/components/ui/dialog/index.js';
	import { Spinner } from '$lib/components/ui/spinner/index.js';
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

	// ── plans (Dasar / Pro …): a higher tier opens what lower ones do plus its own modules ──
	const plans = $derived([...product.plans].sort((a, b) => a.tier - b.tier || a.price - b.price));
	let planOpen = $state(false);
	let editingPlan = $state<AdminPlan | null>(null);
	let savingPlan = $state(false);
	function openPlan(plan: AdminPlan | null) {
		editingPlan = plan;
		planOpen = true;
	}
	function planSaved(saved: AdminPlan) {
		product.plans = [...product.plans.filter((x) => x.id !== saved.id), saved];
		planOpen = false;
		formVersion++;
		toast.success(`Paket ${saved.name} disimpan.`);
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
					<Card.Title>Paket</Card.Title>
					<Card.Description>
						Mis. Dasar (tingkat 1) dan Pro (tingkat 2). Atur modul atau pelajaran yang khusus paket tertentu di tab Kurikulum.
					</Card.Description>
					<Card.Action>
						<Button size="sm" variant="outline" onclick={() => openPlan(null)}><PlusIcon /> Paket</Button>
					</Card.Action>
				</Card.Header>
				<Card.Content>
					{#if !plans.length}
						<p class="text-muted-foreground text-sm">Belum ada paket. Isi harga di form kelas, atau tambah paket di sini.</p>
					{:else}
						<ul class="divide-border flex flex-col divide-y rounded-lg border">
							{#each plans as plan (plan.id)}
								<li class="flex items-center gap-3 px-3 py-2.5">
									<div class="min-w-0 flex-1">
										<p class="flex flex-wrap items-center gap-2 font-medium">
											{plan.name}
											<Badge variant="outline" class="font-normal">Tingkat {plan.tier}</Badge>
											{#if !plan.isActive}<Badge variant="secondary">Tidak dijual</Badge>{/if}
										</p>
										<p class="text-muted-foreground text-xs"><span class="font-mono">{plan.code}</span> · <span class="tabular-nums">{rupiah(plan.price)}</span></p>
									</div>
									<Button size="sm" variant="ghost" onclick={() => openPlan(plan)}>Ubah</Button>
								</li>
							{/each}
						</ul>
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
								<AlertDialog.Description>Kelas dan seluruh materinya dihapus permanen.</AlertDialog.Description>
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
	<Dialog.Content class="max-h-[90svh] overflow-y-auto sm:max-w-md">
		<Dialog.Header><Dialog.Title>{editingPlan ? `Ubah paket ${editingPlan.name}` : 'Paket baru'}</Dialog.Title></Dialog.Header>
		{#key editingPlan?.id ?? planOpen}
			<PlanForm productId={id} plan={editingPlan} plans={product.plans} formId="plan-form" bind:saving={savingPlan} onsaved={planSaved} />
		{/key}
		<Dialog.Footer>
			<Dialog.Close>{#snippet child({ props })}<Button variant="outline" {...props}>Batal</Button>{/snippet}</Dialog.Close>
			<Button type="submit" form="plan-form" disabled={savingPlan}>{#if savingPlan}<Spinner />{/if} Simpan</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>
