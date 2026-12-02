<script lang="ts">
	import ScissorsIcon from '@lucide/svelte/icons/scissors';
	import { toast } from 'svelte-sonner';
	import { Badge, type BadgeVariant } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import * as Empty from '$lib/components/ui/empty/index.js';
	import * as Field from '$lib/components/ui/field/index.js';
	import * as Select from '$lib/components/ui/select/index.js';
	import * as Sheet from '$lib/components/ui/sheet/index.js';
	import { Skeleton } from '$lib/components/ui/skeleton/index.js';
	import { Spinner } from '$lib/components/ui/spinner/index.js';
	import * as Tabs from '$lib/components/ui/tabs/index.js';
	import { Textarea } from '$lib/components/ui/textarea/index.js';
	import CopyButton from '$lib/components/copy-button.svelte';
	import ErrorAlert from '$lib/components/error-alert.svelte';
	import PageHeader from '$lib/components/page-header.svelte';
	import Pager from '$lib/components/admin/pager.svelte';
	import { api } from '$lib/api.js';
	import { dateTime } from '$lib/format.js';
	import type { AdminServiceOrder, Paged, ServiceFulfillment } from '$lib/admin/types.js';

	/**
	 * Paid service orders (Jasa Edit, …): the buyer's brief, and the team's progress. Moving one to
	 * "Selesai" with a note or result link shows that to the buyer on "Produk saya".
	 */
	const FULFILLMENT: Record<ServiceFulfillment, { label: string; variant: BadgeVariant }> = {
		NEW: { label: 'Baru', variant: 'default' },
		IN_PROGRESS: { label: 'Dikerjakan', variant: 'secondary' },
		DONE: { label: 'Selesai', variant: 'outline' }
	};

	let tab = $state<ServiceFulfillment>('NEW');
	let pageNo = $state(1);
	let data = $state<Paged<AdminServiceOrder> | null>(null);
	let error = $state<unknown>(null);
	function load() {
		const qs = new URLSearchParams({ status: tab, page: String(pageNo), pageSize: '20' });
		error = null;
		return api<Paged<AdminServiceOrder>>(`/admin/service-orders?${qs}`).then(
			(r) => (data = r),
			(err) => (error = err)
		);
	}
	$effect(() => {
		void tab;
		void pageNo;
		data = null;
		load();
	});

	// ── one order ──
	let open = $state(false);
	let current = $state<AdminServiceOrder | null>(null);
	let fulfillment = $state<ServiceFulfillment>('NEW');
	let deliveryNote = $state('');
	let saving = $state(false);
	let saveError = $state<unknown>(null);
	function openOrder(o: AdminServiceOrder) {
		current = o;
		fulfillment = o.fulfillment;
		deliveryNote = o.deliveryNote ?? '';
		saveError = null;
		open = true;
	}
	async function save(e: SubmitEvent) {
		e.preventDefault();
		if (!current) return;
		saving = true;
		saveError = null;
		try {
			await api(`/admin/service-orders/${encodeURIComponent(current.orderNo)}`, {
				method: 'PATCH',
				body: { fulfillment, deliveryNote: deliveryNote.trim() || null }
			});
			toast.success(`Pesanan ${current.orderNo}: ${FULFILLMENT[fulfillment].label.toLowerCase()}.`);
			open = false;
			await load();
		} catch (err) {
			saveError = err;
		} finally {
			saving = false;
		}
	}
</script>

<PageHeader title="Pesanan jasa" description="Jasa yang sudah dibayar beserta brief pembeli. Status dan catatan hasil tampil di halaman Produk saya pembeli." />

<Tabs.Root bind:value={() => tab, (v) => ((tab = v as ServiceFulfillment), (pageNo = 1))}>
	<Tabs.List>
		{#each Object.entries(FULFILLMENT) as [value, f] (value)}<Tabs.Trigger {value}>{f.label}</Tabs.Trigger>{/each}
	</Tabs.List>
</Tabs.Root>

<ErrorAlert {error} />

{#if !data && !error}
	<Skeleton class="h-48 w-full" />
{:else if data && !data.items.length}
	<Empty.Root class="border border-dashed">
		<Empty.Header>
			<Empty.Media variant="icon"><ScissorsIcon /></Empty.Media>
			<Empty.Title>Tidak ada pesanan {FULFILLMENT[tab].label.toLowerCase()}</Empty.Title>
			<Empty.Description>Pesanan jasa yang lunas masuk ke tab Baru.</Empty.Description>
		</Empty.Header>
	</Empty.Root>
{:else if data}
	<div class="flex flex-col gap-3">
		{#each data.items as o (o.orderNo)}
			<Card.Root>
				<Card.Header>
					<Card.Title class="flex flex-wrap items-center gap-2">
						{o.product.title}
						<Badge variant={FULFILLMENT[o.fulfillment].variant}>{FULFILLMENT[o.fulfillment].label}</Badge>
					</Card.Title>
					<Card.Description>
						{o.buyerName} · {o.buyerEmail} · <span class="font-mono">{o.orderNo}</span> · lunas {dateTime(o.paidAt)}
					</Card.Description>
					<Card.Action><Button size="sm" onclick={() => openOrder(o)}>Perbarui</Button></Card.Action>
				</Card.Header>
				<Card.Content class="flex flex-col gap-2 text-sm">
					<p class="line-clamp-3 whitespace-pre-line">{o.brief ?? '-'}</p>
					{#if o.deliveryNote}<p class="text-muted-foreground line-clamp-2 text-xs">Catatan: {o.deliveryNote}</p>{/if}
				</Card.Content>
			</Card.Root>
		{/each}
	</div>
	<Pager page={data.page} totalPages={data.totalPages} onPage={(p) => (pageNo = p)} />
{/if}

<Sheet.Root bind:open>
	<Sheet.Content class="flex w-full flex-col gap-0 overflow-y-auto sm:max-w-lg">
		{#if current}
			<Sheet.Header>
				<Sheet.Title>{current.product.title}</Sheet.Title>
				<Sheet.Description>{current.buyerName} · {current.buyerEmail} · {current.orderNo}</Sheet.Description>
			</Sheet.Header>
			<div class="flex flex-col gap-6 px-4 pb-6">
				<section class="flex flex-col gap-2">
					<div class="flex items-center justify-between gap-2">
						<h3 class="text-sm font-medium">Brief pembeli</h3>
						{#if current.brief}<CopyButton value={current.brief} variant="ghost" size="sm" label="Salin" />{/if}
					</div>
					<p class="bg-muted/50 rounded-lg p-3 text-sm whitespace-pre-line">{current.brief ?? '-'}</p>
				</section>
				<form novalidate onsubmit={save}>
					<Field.Group>
						<ErrorAlert error={saveError} />
						<Field.Field>
							<Field.Label for="so-status">Status</Field.Label>
							<Select.Root type="single" bind:value={fulfillment}>
								<Select.Trigger id="so-status" class="w-full">{FULFILLMENT[fulfillment].label}</Select.Trigger>
								<Select.Content>
									{#each Object.entries(FULFILLMENT) as [value, f] (value)}<Select.Item {value} label={f.label} />{/each}
								</Select.Content>
							</Select.Root>
						</Field.Field>
						<Field.Field>
							<Field.Label for="so-note">Catatan untuk pembeli</Field.Label>
							<Textarea id="so-note" bind:value={deliveryNote} rows={4} maxlength={2000} placeholder="Mis. link Google Drive hasil edit, atau jadwal revisi." />
							<Field.Description>Tampil di halaman Produk saya pembeli.</Field.Description>
						</Field.Field>
						<Button type="submit" disabled={saving}>{#if saving}<Spinner />{/if} Simpan</Button>
					</Field.Group>
				</form>
			</div>
		{/if}
	</Sheet.Content>
</Sheet.Root>
