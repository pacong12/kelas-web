<script lang="ts">
	import HandCoinsIcon from '@lucide/svelte/icons/hand-coins';
	import { toast } from 'svelte-sonner';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Empty from '$lib/components/ui/empty/index.js';
	import * as Field from '$lib/components/ui/field/index.js';
	import { Input } from '$lib/components/ui/input/index.js';
	import * as InputGroup from '$lib/components/ui/input-group/index.js';
	import * as Sheet from '$lib/components/ui/sheet/index.js';
	import { Skeleton } from '$lib/components/ui/skeleton/index.js';
	import { Spinner } from '$lib/components/ui/spinner/index.js';
	import * as Table from '$lib/components/ui/table/index.js';
	import { Textarea } from '$lib/components/ui/textarea/index.js';
	import ErrorAlert from '$lib/components/error-alert.svelte';
	import PageHeader from '$lib/components/page-header.svelte';
	import ConfirmDelete from '$lib/components/admin/confirm-delete.svelte';
	import { api } from '$lib/api.js';
	import { date, rupiah } from '$lib/format.js';
	import type { AdminAffiliate } from '$lib/admin/types.js';
	import type { AffiliatePayout } from '$lib/types.js';

	/**
	 * Affiliates and their commission balance. Commission is frozen per order when it's paid; the admin
	 * records each transfer here (never more than what's still due) and can delete a wrong entry.
	 */
	let list = $state<AdminAffiliate[] | null>(null);
	let error = $state<unknown>(null);
	const load = () =>
		api<AdminAffiliate[]>('/admin/affiliates').then(
			(r) => (list = r),
			(err) => (error = err)
		);
	load();

	const totalDue = $derived(list?.reduce((n, a) => n + Math.max(0, a.due), 0) ?? 0);

	// ── one affiliate: payouts + record a transfer ──
	let open = $state(false);
	let current = $state<AdminAffiliate | null>(null);
	let payouts = $state<AffiliatePayout[] | null>(null);
	let payoutsError = $state<unknown>(null);

	let amount = $state('');
	let paidOn = $state('');
	let note = $state('');
	let submitted = $state(false);
	let saving = $state(false);
	let saveError = $state<unknown>(null);

	/** Today as YYYY-MM-DD in local time (toISOString would give the UTC date, a day behind after midnight WIB) */
	const today = () => {
		const d = new Date();
		return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
	};
	function openAffiliate(a: AdminAffiliate) {
		current = a;
		open = true;
		payouts = null;
		payoutsError = null;
		amount = a.due > 0 ? String(a.due) : '';
		paidOn = today();
		note = '';
		submitted = false;
		saveError = null;
		api<AffiliatePayout[]>(`/admin/affiliates/${a.id}/payouts`).then(
			(r) => (payouts = r),
			(err) => (payoutsError = err)
		);
	}

	const amountNumber = $derived(Number(amount.replace(/\D/g, '')));
	const amountInvalid = $derived(
		!submitted || !current
			? null
			: !amountNumber
				? 'Wajib diisi.'
				: amountNumber > current.due
					? `Maksimal ${rupiah(Math.max(0, current.due))} (sisa yang belum dibayar).`
					: null
	);

	/** Refresh the list and keep the open affiliate's numbers in step */
	async function refresh() {
		await load();
		current = list?.find((a) => a.id === current?.id) ?? current;
	}

	async function record(e: SubmitEvent) {
		e.preventDefault();
		submitted = true;
		if (!current || amountInvalid) return;
		saving = true;
		saveError = null;
		try {
			const saved = await api<AffiliatePayout>(`/admin/affiliates/${current.id}/payouts`, {
				body: {
					amount: amountNumber,
					// Noon local time, so the date doesn't shift a day in UTC
					...(paidOn ? { paidAt: new Date(`${paidOn}T12:00:00`).toISOString() } : {}),
					...(note.trim() ? { note: note.trim() } : {})
				}
			});
			payouts = [saved, ...(payouts ?? [])];
			toast.success(`Pembayaran ${rupiah(saved.amount)} dicatat.`);
			await refresh();
			amount = current.due > 0 ? String(current.due) : '';
			note = '';
			submitted = false;
		} catch (err) {
			saveError = err;
		} finally {
			saving = false;
		}
	}

	async function remove(p: AffiliatePayout) {
		try {
			await api(`/admin/affiliate-payouts/${p.id}`, { method: 'DELETE' });
			payouts = payouts?.filter((x) => x.id !== p.id) ?? null;
			toast.success('Pembayaran dihapus.');
			await refresh();
		} catch (err) {
			toast.error(err instanceof Error ? err.message : 'Gagal menghapus.');
		}
	}
</script>

<div class="flex flex-col gap-6">
	<PageHeader
		title="Afiliasi"
		description="Komisi tiap afiliasi dari kupon mereka. Catat setiap transfer komisi di sini supaya saldonya cocok."
	/>

	<ErrorAlert {error} />

	{#if !list && !error}
		<Skeleton class="h-64 rounded-xl" />
	{:else if list && !list.length}
		<Empty.Root class="border border-dashed">
			<Empty.Header>
				<Empty.Media variant="icon"><HandCoinsIcon /></Empty.Media>
				<Empty.Title>Belum ada afiliasi</Empty.Title>
				<Empty.Description>Ubah peran pengguna menjadi Afiliasi, lalu hubungkan kupon ke akunnya di halaman Kupon.</Empty.Description>
			</Empty.Header>
			<Empty.Content><Button variant="outline" href="/admin/coupons">Ke Kupon</Button></Empty.Content>
		</Empty.Root>
	{:else if list}
		{#if totalDue > 0}
			<p class="text-sm">Total komisi belum dibayar: <span class="font-semibold tabular-nums">{rupiah(totalDue)}</span></p>
		{/if}
		<div class="overflow-hidden rounded-xl border">
			<Table.Root>
				<Table.Header>
					<Table.Row>
						<Table.Head>Afiliasi</Table.Head>
						<Table.Head class="text-right">Order</Table.Head>
						<Table.Head class="text-right">Didapat</Table.Head>
						<Table.Head class="text-right">Dibayar</Table.Head>
						<Table.Head class="text-right">Belum dibayar</Table.Head>
						<Table.Head><span class="sr-only">Aksi</span></Table.Head>
					</Table.Row>
				</Table.Header>
				<Table.Body>
					{#each list as a (a.id)}
						<Table.Row>
							<Table.Cell>
								<a href="/admin/users/{a.id}" class="font-medium hover:underline">{a.name}</a>
								<p class="text-muted-foreground flex flex-wrap items-center gap-1.5 text-xs">
									{a.email}
									{#if a.role !== 'AFFILIATE'}<Badge variant="secondary">Bukan peran Afiliasi</Badge>{/if}
									{#if !a.isActive}<Badge variant="destructive">Diblokir</Badge>{/if}
								</p>
							</Table.Cell>
							<Table.Cell class="text-right tabular-nums">
								{#if a.orderCount}
									<a href="/admin/orders?affiliate={a.id}" class="underline underline-offset-2" aria-label="Lihat {a.orderCount} order {a.name}">{a.orderCount}</a>
								{:else}0{/if}
							</Table.Cell>
							<Table.Cell class="text-right tabular-nums">{rupiah(a.earned)}</Table.Cell>
							<Table.Cell class="text-right tabular-nums">{rupiah(a.paid)}</Table.Cell>
							<Table.Cell class="text-right font-medium tabular-nums {a.due < 0 ? 'text-destructive' : ''}">{rupiah(a.due)}</Table.Cell>
							<Table.Cell class="text-right">
								<Button size="sm" variant={a.due > 0 ? 'default' : 'outline'} onclick={() => openAffiliate(a)}>
									{a.due > 0 ? 'Catat bayar' : 'Riwayat'}
								</Button>
							</Table.Cell>
						</Table.Row>
					{/each}
				</Table.Body>
			</Table.Root>
		</div>
	{/if}
</div>

<Sheet.Root bind:open>
	<Sheet.Content class="flex w-full flex-col gap-0 overflow-y-auto sm:max-w-md">
		{#if current}
			<Sheet.Header>
				<Sheet.Title>{current.name}</Sheet.Title>
				<Sheet.Description>
					Didapat {rupiah(current.earned)} · dibayar {rupiah(current.paid)} · sisa
					<span class="font-medium {current.due < 0 ? 'text-destructive' : 'text-foreground'}">{rupiah(current.due)}</span>
				</Sheet.Description>
			</Sheet.Header>

			<div class="flex flex-col gap-8 px-4 pb-6">
				{#if current.due > 0}
					<form novalidate onsubmit={record}>
						<Field.Set>
							<Field.Legend>Catat pembayaran</Field.Legend>
							<Field.Group>
								<ErrorAlert error={saveError} />
								<Field.Field data-invalid={!!amountInvalid || undefined}>
									<Field.Label for="po-amount">Jumlah ditransfer</Field.Label>
									<InputGroup.Root>
										<InputGroup.Addon><InputGroup.Text>Rp</InputGroup.Text></InputGroup.Addon>
										<InputGroup.Input id="po-amount" inputmode="numeric" bind:value={amount} aria-invalid={!!amountInvalid || undefined} />
									</InputGroup.Root>
									{#if amountInvalid}<Field.Error>{amountInvalid}</Field.Error>{/if}
								</Field.Field>
								<Field.Field>
									<Field.Label for="po-date">Tanggal transfer</Field.Label>
									<Input id="po-date" type="date" bind:value={paidOn} max={today()} class="w-auto" />
								</Field.Field>
								<Field.Field>
									<Field.Label for="po-note">Catatan</Field.Label>
									<Textarea id="po-note" bind:value={note} maxlength={300} rows={2} placeholder="Mis. nomor referensi transfer" />
								</Field.Field>
								<Button type="submit" disabled={saving}>{#if saving}<Spinner />{/if} Catat pembayaran</Button>
							</Field.Group>
						</Field.Set>
					</form>
				{:else if current.due < 0}
					<p class="text-muted-foreground text-sm">
						Saldo minus karena ada refund setelah komisi dibayar. Kelebihannya terpotong otomatis dari komisi berikutnya.
					</p>
				{/if}

				<section class="flex flex-col gap-3">
					<h3 class="text-sm font-medium">Riwayat pembayaran</h3>
					<ErrorAlert error={payoutsError} />
					{#if !payouts && !payoutsError}
						<Skeleton class="h-24 w-full" />
					{:else if payouts && !payouts.length}
						<p class="text-muted-foreground text-sm">Belum ada pembayaran.</p>
					{:else if payouts}
						<ul class="divide-border flex flex-col divide-y rounded-lg border">
							{#each payouts as p (p.id)}
								<li class="flex items-center gap-3 px-3 py-2.5">
									<div class="min-w-0 flex-1">
										<p class="font-medium tabular-nums">{rupiah(p.amount)}</p>
										<p class="text-muted-foreground truncate text-xs">{date(p.paidAt)}{#if p.note}&nbsp;· {p.note}{/if}</p>
									</div>
									<ConfirmDelete
										icon
										title="Hapus pembayaran {rupiah(p.amount)}?"
										description="Hapus hanya bila salah catat. Saldo afiliasi bertambah lagi sebesar jumlah ini."
										ondelete={() => remove(p)}
									/>
								</li>
							{/each}
						</ul>
					{/if}
				</section>
			</div>
		{/if}
	</Sheet.Content>
</Sheet.Root>
