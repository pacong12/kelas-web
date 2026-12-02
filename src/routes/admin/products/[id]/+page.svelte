<script lang="ts">
	import { toast } from 'svelte-sonner';
	import { goto } from '$app/navigation';
	import * as AlertDialog from '$lib/components/ui/alert-dialog/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import { Spinner } from '$lib/components/ui/spinner/index.js';
	import ProductForm from '$lib/components/admin/product-form.svelte';
	import { api, ApiError } from '$lib/api.js';
	import { rupiah } from '$lib/format.js';
	import { classPlan, STUDENT_PLAN_CODE } from '$lib/learn.js';
	import { getProductState } from '$lib/admin/product-context.svelte.js';
	import type { AdminPlan } from '$lib/admin/types.js';

	const ps = getProductState();
	const id = $derived(ps.id);
	// The layout renders this page only once the class is loaded
	const product = $derived(ps.product!);

	let saving = $state(false);
	/** Bumped after a save so the form restarts from the saved values */
	let formVersion = $state(0);

	const regularPlan = $derived(classPlan(product.plans.filter((plan) => plan.isActive)));
	const student = $derived(product.plans.find((plan) => plan.code === STUDENT_PLAN_CODE));
	let savingStudent = $state(false);

	async function saveStudent(event: SubmitEvent) {
		event.preventDefault();
		if (savingStudent || !regularPlan) return;
		const values = new FormData(event.currentTarget as HTMLFormElement);
		const price = Number(values.get('price'));
		if (!Number.isInteger(price) || price <= 0 || price >= regularPlan.price) {
			toast.error('Harga Paket Pelajar harus di bawah harga reguler.');
			return;
		}

		const body = { code: STUDENT_PLAN_CODE, name: 'Pelajar', tier: regularPlan.tier, price, isActive: values.has('active') };
		savingStudent = true;
		try {
			const saved = student
				? await api<AdminPlan>(`/admin/plans/${student.id}`, { method: 'PATCH', body })
				: await api<AdminPlan>(`/admin/products/${id}/plans`, { body });
			product.plans = [...product.plans.filter((plan) => plan.id !== saved.id), saved];
			toast.success('Paket Pelajar disimpan.');
		} catch (err) {
			toast.error(err instanceof Error ? err.message : 'Gagal menyimpan Paket Pelajar.');
		} finally {
			savingStudent = false;
		}
	}

	// Legacy plans can still be purchased through existing direct links.
	const extraPlans = $derived.by(() => {
		const active = (product?.plans ?? []).filter((x) => x.isActive);
		const main = classPlan(active);
		return active.filter((x) => x.id !== main?.id && x.code !== STUDENT_PLAN_CODE);
	});
	let switching = $state('');
	async function switchOff(plan: AdminPlan) {
		switching = plan.id;
		try {
			const saved = await api<AdminPlan>(`/admin/plans/${plan.id}`, { method: 'PATCH', body: { isActive: false } });
			product.plans = product.plans.map((x) => (x.id === saved.id ? saved : x));
			formVersion++;
			toast.success('Paket lama dinonaktifkan.');
		} catch (err) {
			toast.error(err instanceof Error ? err.message : 'Gagal menonaktifkan paket.');
		} finally {
			switching = '';
		}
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
			{#if regularPlan && regularPlan.price > 1}
				<Card.Root>
					<Card.Header>
						<Card.Title>Paket Pelajar</Card.Title>
						<Card.Description>Akses materi sama dengan paket reguler. Harga harus di bawah {rupiah(regularPlan.price)}.</Card.Description>
					</Card.Header>
					<Card.Content>
						<form class="flex flex-col gap-3" onsubmit={saveStudent}>
							<label class="flex flex-col gap-1.5 text-sm font-medium">
								Harga pelajar (Rp)
								<input class="bg-background h-10 rounded-md border px-3" type="number" name="price" required
									min="1" max={regularPlan.price - 1} value={student?.price ?? Math.min(99_000, regularPlan.price - 1)} />
							</label>
							<label class="flex items-center gap-2 text-sm">
								<input type="checkbox" name="active" checked={student?.isActive ?? true} />
								Tampilkan di halaman harga
							</label>
							<Button type="submit" class="w-fit" disabled={savingStudent}>Simpan Paket Pelajar</Button>
						</form>
					</Card.Content>
				</Card.Root>
			{/if}
			{#if extraPlans.length}
				<Card.Root>
					<Card.Header>
						<Card.Title>Paket lama</Card.Title>
						<Card.Description>
							Kelas sekarang satu harga, tapi paket ini masih bisa dibeli lewat tautan lama. Nonaktifkan supaya tidak dijual lagi;
							pembelinya tetap punya akses.
						</Card.Description>
					</Card.Header>
					<Card.Content class="flex flex-col gap-3">
						{#each extraPlans as plan (plan.id)}
							<div class="flex items-center justify-between gap-3 text-sm">
								<span>{plan.name} · <span class="tabular-nums">{rupiah(plan.price)}</span></span>
								<Button size="sm" variant="outline" disabled={switching === plan.id} onclick={() => switchOff(plan)}>
									{#if switching === plan.id}<Spinner />{/if} Nonaktifkan
								</Button>
							</div>
						{/each}
					</Card.Content>
				</Card.Root>
			{/if}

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
